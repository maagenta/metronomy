// MIDI control (EX-3, PREFERENCES *MIDI control*), through the browser's Web MIDI, where it has it:
// a Note On or a Control Change triggers its action; a Control Change when its value rises from
// below 64 to 64 or above; a Note On with velocity 0 is a Note Off and is ignored. In live mode a
// Program Change selects that item, from 1. Metronomy neither follows nor sends MIDI clock.

import type { Action, MidiInput } from "../shared/model.js";
import { ACTIONS } from "../shared/model.js";
import { app } from "./app.js";
import { store } from "./store.js";

type Access = { inputs: Map<string, { name?: string; onmidimessage: ((e: { data: Uint8Array }) => void) | null }>; onstatechange: (() => void) | null };

class Midi {
  private access: Access | null = null;
  private cc = new Map<string, number>();
  learning: Action | null = null;

  get supported() { return "requestMIDIAccess" in navigator; }

  devices(): string[] {
    return this.access ? [...this.access.inputs.values()].map(i => i.name ?? "MIDI") : [];
  }

  async enable(on: boolean) {
    app.setPrefs({ midi_control: on });
    if (on) await this.open();
    else this.close();
  }

  async open() {
    if (!this.supported || this.access) return;
    try {
      this.access = await (navigator as unknown as { requestMIDIAccess(): Promise<Access> }).requestMIDIAccess();
      const wire = () => {
        for (const input of this.access!.inputs.values()) input.onmidimessage = e => this.message(e.data);
        store.set({});
      };
      this.access.onstatechange = wire;
      wire();
    } catch {
      app.setPrefs({ midi_control: false });
    }
  }

  close() {
    if (!this.access) return;
    for (const input of this.access.inputs.values()) input.onmidimessage = null;
    this.access.onstatechange = null;
    this.access = null;
  }

  /** Learn waits for the next Note On or CC and assigns it to `action`; null stops waiting. */
  learn(action: Action | null) {
    this.learning = action;
    store.set({});
  }

  private message(data: Uint8Array) {
    const prefs = store.s.prefs;
    if (!prefs.midi_control) return;
    const status = data[0] & 0xf0, channel = (data[0] & 0x0f) + 1;
    if (prefs.midi_channel && channel !== prefs.midi_channel) return;
    let input: MidiInput | null = null;
    if (status === 0x90 && data[2] > 0) input = { type: "NOTE", number: data[1] };
    else if (status === 0xb0) {
      const key = `${channel}:${data[1]}`;
      const before = this.cc.get(key) ?? 0;
      this.cc.set(key, data[2]);
      if (before < 64 && data[2] >= 64) input = { type: "CC", number: data[1] };
    } else if (status === 0xc0 && store.s.ui.live) {
      app.live.go(data[1]);
      return;
    }
    if (!input) return;
    if (this.learning) {
      const map = { ...prefs.midi_mapping };
      for (const a of ACTIONS) map[a] = (map[a] ?? []).filter(m => !(m.type === input!.type && m.number === input!.number));
      map[this.learning] = [...(map[this.learning] ?? []), input];
      app.setPrefs({ midi_mapping: map });
      this.learning = null;
      return;
    }
    const action = ACTIONS.find(a => prefs.midi_mapping[a]?.some(m => m.type === input!.type && m.number === input!.number));
    if (!action) return;
    const live = store.s.ui.live !== null;
    switch (action) {
      case "PLAY_STOP": if (live) { if (app.playing && store.s.transport !== "waiting") app.live.stop(); else app.live.play(); } else app.playStop(); break;
      case "PREVIOUS_ITEM": if (live) app.live.previous(); break;
      case "NEXT_ITEM": if (live) app.live.next(); break;
      case "TEMPO_UP_1": if (!live) app.nudge(1, true); break;
      case "TEMPO_DOWN_1": if (!live) app.nudge(-1, true); break;
      case "TEMPO_UP_5": if (!live) app.nudge(5, true); break;
      case "TEMPO_DOWN_5": if (!live) app.nudge(-5, true); break;
      case "TAP_TEMPO": if (!live) app.tap(); break;
      case "MUTE": app.setMuted(!store.s.state.muted); break;
    }
  }
}

export const midi = new Midi();
