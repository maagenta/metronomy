// The AudioWorklet: one tickwave Metronome, in WebAssembly, that renders each block of 128 frames
// in process() (ADR-0040 item 4). Every control arrives as a message and runs between two blocks,
// so play() and stop() never overlap render(). It never prepares a sound while playing: the Worker
// prepares it and sends the decoded sounds and the bytes of savePrepared(), which setSound(set,
// saved) takes, only while stopped (ADR-0057).
//
// It tells the page each new mark as bytes (ADR-0040 item 5), and the context frame where the run's
// frame 0 is, so the page can turn the frame being heard into the run's frame.

import type { EngineCommand, EngineEvent, SoundMessage, WireRole } from "../shared/messages.js";
import { instantiateSync, type TickwaveExports } from "../shared/wasm.js";

declare const currentFrame: number;
declare const currentTime: number;
declare const sampleRate: number;
declare function registerProcessor(name: string, ctor: unknown): void;
declare class AudioWorkletProcessor {
  readonly port: MessagePort;
  constructor(options?: unknown);
}

const MAX_FRAMES = 1024;
const MARKS_PER_CHECK = 8;

class TickwaveProcessor extends AudioWorkletProcessor {
  private tw: TickwaveExports | null = null;
  private m = 0;
  private buffer = 0;
  private marksBuf = 0;
  private markSize = 0;
  private lastMark: Uint8Array | null = null;
  private resetMarks = false;
  private runStarting = false;
  private block = 0;
  private gainL = 1;
  private gainR = 1;
  private samples = new Map<string, number>();
  private pendingSound: SoundMessage | null = null;
  private worker: MessagePort | null = null;

  constructor(options: { processorOptions: { wasm: ArrayBuffer } }) {
    super();
    this.port.onmessage = e => this.onCommand(e.data);
    try {
      const tw = instantiateSync<TickwaveExports>(options.processorOptions.wasm, () => currentTime * 1000);
      this.tw = tw;
      this.m = tw.tw_create();
      this.buffer = tw.tw_alloc(MAX_FRAMES * 4);
      this.markSize = tw.tw_mark_size();
      this.marksBuf = tw.tw_alloc(this.markSize * MARKS_PER_CHECK);
      this.post({ t: "ready", markSize: this.markSize });
    } catch (err) {
      this.post({ t: "error", message: String((err as Error)?.stack ?? err) });
    }
  }

  private post(event: EngineEvent, transfer: Transferable[] = []) {
    this.port.postMessage(event, transfer);
  }

  private text(s: string): number {
    const tw = this.tw!;
    const p = tw.tw_alloc(s.length + 1);
    const view = new Uint8Array(tw.memory.buffer, p, s.length + 1);
    for (let i = 0; i < s.length; i++) view[i] = s.charCodeAt(i) & 0x7f;
    view[s.length] = 0;
    return p;
  }

  private onCommand(msg: EngineCommand | { t: "workerPort"; port: MessagePort }) {
    const tw = this.tw;
    if (!tw) return;
    const m = this.m;
    switch (msg.t) {
      case "workerPort":
        this.worker = msg.port;
        this.worker.onmessage = e => {
          try { this.onSound(e.data as SoundMessage); } catch (err) {
            this.post({ t: "error", message: `sound: ${String((err as Error)?.stack ?? err)}` });
          }
        };
        return;
      case "tempo": tw.tw_set_tempo(m, msg.micro); return;
      case "percent": tw.tw_set_tempo_percent(m, msg.v); return;
      case "pattern": {
        const p = this.text(msg.text);
        tw.tw_set_pattern(m, p);
        tw.tw_free(p);
        return;
      }
      case "countIn": tw.tw_set_count_in(m, msg.enabled ? 1 : 0, msg.unit === "Beats" ? 1 : 0, msg.n); return;
      case "timer":
        tw.tw_set_timer(m, msg.timer.enabled ? 1 : 0, msg.timer.unit === "Time" ? 1 : 0, msg.timer.bars, msg.timer.seconds);
        return;
      case "mute": tw.tw_set_mute(m, ...muteArgs(msg.mute), 0, 0); return;
      case "tempoAt": tw.tw_set_tempo_at(m, msg.micro, msg.beat); return;
      case "cancelTempoAt": tw.tw_cancel_tempo_at(m); return;
      case "volume": tw.tw_set_master_volume(m, msg.v); return;
      case "fader": tw.tw_set_mixer_fader(m, msg.type, msg.v); return;
      case "startPreset": {
        const pr = msg.preset;
        const p = this.text(pr.pattern);
        tw.tw_start_preset(m, p, pr.tempo,
          pr.countIn.enabled ? 1 : 0, pr.countIn.unit === "Beats" ? 1 : 0, pr.countIn.n,
          pr.timer.enabled ? 1 : 0, pr.timer.unit === "Time" ? 1 : 0, pr.timer.bars, pr.timer.seconds,
          ...muteArgs(pr.mute),
          msg.at === "Now" ? 2 : msg.at === "EndOfPreset" ? 1 : 0);
        tw.tw_free(p);
        return;
      }
      case "cancelPending": tw.tw_cancel_pending(m); return;
      case "play":
        if (this.pendingSound) this.applySound(this.pendingSound);
        tw.tw_play(m);
        this.lastMark = null;
        this.resetMarks = true;
        this.runStarting = true;
        return;
      case "pause": tw.tw_pause(m); return;
      case "resume": tw.tw_resume(m); return;
      case "stop":
        tw.tw_stop(m);
        this.checkMarks();
        if (this.pendingSound) this.applySound(this.pendingSound);
        return;
      case "pan":
        this.gainL = msg.pan === "RIGHT" ? 0 : 1;
        this.gainR = msg.pan === "LEFT" ? 0 : 1;
        return;
    }
  }

  // ---- The sound, from the Worker (ADR-0057) ----

  private onSound(msg: SoundMessage) {
    const tw = this.tw;
    if (!tw) return;
    if (msg.kind === "set" && tw.tw_is_running(this.m)) {
      this.pendingSound = msg;   // taken at the next stop or play: never while sounding
      return;
    }
    this.applySound(msg);
  }

  private sample(role: WireRole): number {
    const tw = this.tw!;
    const held = this.samples.get(role.id);
    if (held) return held;
    if (!role.samples) return 0;
    const p = tw.tw_alloc(role.samples.length * 4);
    new Float32Array(tw.memory.buffer, p, role.samples.length).set(role.samples);
    const s = tw.tw_sample_create(p, role.samples.length, role.sampleRate);
    tw.tw_free(p);
    if (s) tw.tw_sample_set_base(s, role.base); // the pitch it was recorded at (ADR-0061)
    if (s) this.samples.set(role.id, s);
    return s;
  }

  private applySound(msg: SoundMessage) {
    const tw = this.tw!;
    if (msg === this.pendingSound) this.pendingSound = null;
    const roles: number[] = [];
    for (const role of msg.roles) {
      const s = this.sample(role);
      if (!s) { this.post({ t: "sound", kind: msg.kind, code: 2 }); return; }
      roles.push(s, role.hz, 1, role.length_ms);
    }
    let code = 2;
    if (msg.kind === "set") {
      let p = 0, size = 0;
      if (msg.saved && msg.saved.byteLength > 0) {
        size = msg.saved.byteLength;
        p = tw.tw_alloc(size);
        new Uint8Array(tw.memory.buffer, p, size).set(new Uint8Array(msg.saved));
      }
      code = tw.tw_set_sound_saved(this.m, msg.rate, ...roles, p, size);
      if (p) tw.tw_free(p);
    } else if (msg.kind === "preview") {
      code = tw.tw_preview(this.m, msg.rate, ...roles, msg.type);
    } else {
      code = tw.tw_preview_set(this.m, msg.rate, ...roles);
    }
    this.post({ t: "sound", kind: msg.kind, code });
    this.worker?.postMessage({ t: "held", ids: [...this.samples.keys()] });
  }

  // ---- Marks ----

  private checkMarks() {
    const tw = this.tw!;
    const n = tw.tw_marks(this.m, this.marksBuf, MARKS_PER_CHECK);
    if (n === 0) return;
    const size = this.markSize;
    const all = new Uint8Array(tw.memory.buffer, this.marksBuf, n * size);
    let from = 0;
    if (this.lastMark) {
      from = -1;
      for (let i = n - 1; i >= 0 && from < 0; i--) {
        if (equal(all, i * size, this.lastMark)) from = i + 1;
      }
      if (from < 0) from = 0;
    }
    if (from >= n) return;
    const fresh = all.slice(from * size, n * size);
    this.lastMark = all.slice((n - 1) * size, n * size);
    this.post({ t: "marks", bytes: fresh.buffer, count: n - from, reset: this.resetMarks }, [fresh.buffer]);
    this.resetMarks = false;
  }

  process(_inputs: Float32Array[][], outputs: Float32Array[][]): boolean {
    const tw = this.tw;
    const out = outputs[0];
    if (!tw || !out || out.length === 0) return true;
    if (this.runStarting) {
      this.runStarting = false;
      this.post({ t: "run", startFrame: currentFrame });
    }
    const frames = Math.min(out[0].length, MAX_FRAMES);
    tw.tw_render(this.m, this.buffer, frames);
    const mono = new Float32Array(tw.memory.buffer, this.buffer, frames);
    if (out.length === 1) out[0].set(mono);
    else {
      const l = out[0], r = out[1];
      for (let i = 0; i < frames; i++) {
        l[i] = mono[i] * this.gainL;
        r[i] = mono[i] * this.gainR;
      }
      for (let c = 2; c < out.length; c++) out[c].fill(0);
    }
    if (++this.block % 2 === 0) this.checkMarks();
    return true;
  }
}

function equal(all: Uint8Array, offset: number, mark: Uint8Array): boolean {
  for (let i = 0; i < mark.length; i++) if (all[offset + i] !== mark[i]) return false;
  return true;
}

/** The fields of tw_set_mute and of the mute in tw_start_preset, from enabled to the last
 *  increase; off when there is none. */
function muteArgs(mute: import("../shared/model.js").MuteSpec | null): number[] {
  if (!mute) return [0, 0, 3, 1, 0, 20, 0, 0, 20, 0];
  return [
    mute.enabled ? 1 : 0,
    mute.regularBars.enabled ? 1 : 0, mute.regularBars.playBars, mute.regularBars.muteBars,
    mute.randomBars.enabled ? 1 : 0, mute.randomBars.percent, mute.randomBars.increaseOverSeconds,
    mute.randomBeats.enabled ? 1 : 0, mute.randomBeats.percent, mute.randomBeats.increaseOverSeconds,
  ];
}

registerProcessor("tickwave-metronome", TickwaveProcessor);
