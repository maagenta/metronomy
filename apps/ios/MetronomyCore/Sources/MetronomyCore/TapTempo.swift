// Tap tempo (TP-6, UI-SPEC.md §2.2): the average of the last 5 taps, 4 intervals. A tap 2 s after the
// last starts over. From the third tap, an interval 25 % away from the average is set aside; the
// next, if also 25 % away and within 25 % of the one set aside, starts the count over from those two.

import Foundation

public struct Tap: Equatable, Sendable {
    public let bpm: Int
    /// The first tempo of a count: what starts the metronome (TP-7).
    public let first: Bool

    public init(bpm: Int, first: Bool) {
        self.bpm = bpm
        self.first = first
    }
}

public struct TapTempo: Sendable {
    /// A tap more than 2 s after the last one starts a new count.
    public static let resetMillis: Double = 2000
    /// From the third tap, an interval more than 25 % away from the average is set aside.
    public static let outlier: Double = 0.25

    private var intervals: [Double] = []
    private var setAside: Double?
    private var lastTap: Double?

    public init() {}

    public mutating func reset() {
        intervals.removeAll()
        setAside = nil
        lastTap = nil
    }

    /// A tap at "millis" (a monotonic clock); nil when it makes no tempo.
    public mutating func tap(at millis: Double, maxBpm: Int) -> Tap? {
        guard let last = lastTap, millis - last <= TapTempo.resetMillis else {
            intervals.removeAll()
            setAside = nil
            lastTap = millis
            return nil
        }
        let interval = millis - last
        lastTap = millis
        if !intervals.isEmpty {
            let average = intervals.reduce(0, +) / Double(intervals.count)
            if abs(interval - average) > average * TapTempo.outlier {
                if let aside = setAside, abs(interval - aside) <= aside * TapTempo.outlier {
                    // Two in a row that agree with each other: the tempo was changed on purpose.
                    intervals = [aside, interval]
                    setAside = nil
                } else {
                    setAside = interval
                    return nil
                }
            } else {
                setAside = nil
                intervals.append(interval)
            }
        } else {
            intervals.append(interval)
        }
        while intervals.count > 4 { intervals.removeFirst() }
        let mean = intervals.reduce(0, +) / Double(intervals.count)
        let bpm = (60_000.0 / mean).rounded()
        return Tap(bpm: Metronomy.clamp(Int(bpm), 1, maxBpm), first: intervals.count == 1)
    }
}
