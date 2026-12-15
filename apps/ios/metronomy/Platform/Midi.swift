// MIDI control (EX-3, PREFERENCES *MIDI control*): while Use MIDI is on, every device the system
// knows is listened to, in the background too while the app plays. A Note On, or a Control Change
// rising past 64, triggers the action it is mapped to; in live mode a Program Change selects that
// item. Neither follows nor sends MIDI clock. The Android Midi.kt, the web's midi.ts.

import Combine
import CoreMIDI
import Foundation
import MetronomyCore

/// A message as it came off the wire.
private struct MidiMessage {
    let type: Int
    let channel: Int
    let d1: Int
    let d2: Int
}

/// What a device sent, on CoreMIDI's own thread: the packets are read here and each message goes
/// to the main thread, where the app lives.
private let midiReadProc: MIDIReadProc = { packetList, refCon, _ in
    guard let refCon else { return }
    let midi = Unmanaged<Midi>.fromOpaque(refCon).takeUnretainedValue()
    // The packets are walked where CoreMIDI put them: a packet is as long as its data, so the next
    // one is only found from the real one, never from a copy (which also cuts its data at 256 bytes).
    for packet in packetList.unsafeSequence() {
        let length = Int(packet.pointee.length)
        guard length > 0 else { continue }
        let data = UnsafeRawPointer(packet) + MemoryLayout<MIDIPacket>.offset(of: \MIDIPacket.data)!
        let raw = UnsafeRawBufferPointer(start: data, count: length)
        var i = 0
        while i < length {
            let status = Int(raw[i])
            // A byte under 0x80 is the data of a message whose status was left out.
            guard status >= 0x80 else { i += 1; continue }
            let type = status & 0xF0
            let channel = status & 0x0F
            let size = (type == 0xC0 || type == 0xD0) ? 2 : (type == 0xF0 ? 1 : 3)
            guard i + size <= length else { break }
            let d1 = size > 1 ? Int(raw[i + 1]) & 0x7F : 0
            let d2 = size > 2 ? Int(raw[i + 2]) & 0x7F : 0
            let message = MidiMessage(type: type, channel: channel, d1: d1, d2: d2)
            Task { @MainActor in midi.handle(message) }
            i += size
        }
    }
}

/// The MIDI system changed: the devices are looked at again.
private let midiNotifyProc: MIDINotifyProc = { notification, refCon in
    guard let refCon else { return }
    let midi = Unmanaged<Midi>.fromOpaque(refCon).takeUnretainedValue()
    let id = notification.pointee.messageID
    guard id == .msgSetupChanged || id == .msgObjectAdded || id == .msgObjectRemoved
        || id == .msgPropertyChanged else { return }
    Task { @MainActor in midi.refresh() }
}

/// The app's MIDI input. The port is opened and closed on the main thread; messages arrive on
/// CoreMIDI's own thread and are handled on the main one, where the controller lives.
final class Midi: ObservableObject {
    static let shared = Midi()

    /// The names of the devices connected now, for the MIDI screen.
    @Published private(set) var devices: [String] = []
    /// Learn: the next Note On or Control Change goes here.
    var learn: (@MainActor (MidiInput) -> Void)?

    weak var app: AppController?

    private var client: MIDIClientRef = 0
    private var port: MIDIPortRef = 0
    private var connected: [MIDIEndpointRef] = []
    /// The last value of each Control Change, to see it rise past 64.
    private var ccValues: [Int: Int] = [:]
    private var isOpen = false

    private init() {}

    /// Use MIDI was turned on or off: the port is opened, or closed so that no device is read.
    func setEnabled(_ on: Bool) {
        if on { open() } else { close() }
    }

    private func open() {
        guard !isOpen else { refresh(); return }
        let refCon = Unmanaged.passUnretained(self).toOpaque()
        guard MIDIClientCreate("Metronomy" as CFString, midiNotifyProc, refCon, &client) == noErr else {
            return
        }
        guard MIDIInputPortCreate(client, "Metronomy" as CFString, midiReadProc, refCon, &port) == noErr else {
            MIDIClientDispose(client)
            client = 0
            return
        }
        isOpen = true
        refresh()
    }

    private func close() {
        guard isOpen else { return }
        disconnect()
        MIDIPortDispose(port)
        MIDIClientDispose(client)
        port = 0
        client = 0
        isOpen = false
        devices = []
        ccValues.removeAll()
    }

    /// Every source the system has is connected to the port, and the names are published.
    func refresh() {
        guard isOpen else { return }
        disconnect()
        var names: [String] = []
        for i in 0 ..< MIDIGetNumberOfSources() {
            let source = MIDIGetSource(i)
            guard source != 0, MIDIPortConnectSource(port, source, nil) == noErr else { continue }
            connected.append(source)
            // A device with no name is not listed, as on Android.
            let name = Self.name(of: source)
            if !name.isEmpty { names.append(name) }
        }
        devices = names
    }

    private func disconnect() {
        for source in connected { MIDIPortDisconnectSource(port, source) }
        connected.removeAll()
    }

    private static func name(of endpoint: MIDIEndpointRef) -> String {
        var value: Unmanaged<CFString>?
        guard MIDIObjectGetStringProperty(endpoint, kMIDIPropertyName, &value) == noErr,
              let value else { return "" }
        return value.takeRetainedValue() as String
    }

    /// A message arrived: Learn takes it, or the action it is mapped to runs.
    @MainActor
    fileprivate func handle(_ message: MidiMessage) {
        guard let app, app.s.prefs.midiControl else { return }
        let prefs = app.s.prefs
        // The channel is 1 to 16 as the devices show it; 0 listens to all of them.
        if prefs.midiChannel != 0 && prefs.midiChannel - 1 != message.channel { return }
        let input: MidiInput?
        switch message.type {
        case 0x90:
            // A Note On with velocity 0 is a Note Off, and is ignored.
            input = message.d2 > 0 ? MidiInput(type: .note, number: message.d1) : nil
        case 0xB0:
            // A Control Change triggers when it rises from below 64 to 64 or above.
            let before = ccValues[message.d1] ?? 0
            ccValues[message.d1] = message.d2
            input = (before < 64 && message.d2 >= 64)
                ? MidiInput(type: .controlChange, number: message.d1) : nil
        case 0xC0:
            // In live mode a Program Change selects the item at that position, from 1.
            if app.isLive { app.live.go(message.d1) }
            input = nil
        default:
            input = nil
        }
        guard let input else { return }
        if let learn {
            self.learn = nil
            learn(input)
            return
        }
        guard let action = prefs.midiMapping.first(where: { $0.value.contains(input) })?.key else { return }
        runControlAction(action, app: app)
    }
}
