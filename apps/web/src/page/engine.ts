// The output of the web (ENGINE §6's counterpart): an AudioContext with the AudioWorklet that runs
// tickwave, and the frame being heard (ENGINE §7), from AudioContext.getOutputTimestamp(). The
// marks arrive from the worklet as bytes; tickwave_sync, a WebAssembly module of its own on the
// page, says where the music is at a frame (ADR-0040 item 5, ADR-0045).

import type { EngineCommand, EngineEvent } from "../shared/messages.js";
import type { Prefs } from "../shared/model.js";
import { instantiate, POS, type SyncExports } from "../shared/wasm.js";

const MAX_MARKS = 64;

export interface Position {
  state: 0 | 1 | 2; // Playing, Paused, Ended
  tick: number;
  bar: number;
  beat: number;
  cell: number;
  beatTick: number;
  cellTick: number;
  sounds: number;
  muted: boolean;
  microBpm: number;
  playedFrames: number;
  runPlayedFrames: number;
  preset: number;
  countInBar: number;
  markFrame: number;
}

const LATENCY: Record<Prefs["audio_buffer_profile"], AudioContextLatencyCategory | number> = {
  MINIMUM: 0,
  LOW_LATENCY: "interactive",
  BALANCED: "balanced",
  STABLE: "playback",
};

export class Engine {
  ctx!: AudioContext;
  node!: AudioWorkletNode;
  sampleRate = 48000;
  private sync!: SyncExports;
  private markSize = 0;
  private marksPtr = 0;
  private outPtr = 0;
  private marks: Uint8Array[] = [];
  private dirty = true;
  /** The context frame where the run's frame 0 is: null before the first play. */
  private runStart: number | null = null;
  private wasm: ArrayBuffer | null = null;
  private profile: Prefs["audio_buffer_profile"] = "BALANCED";
  get bufferProfile() { return this.profile; }
  /** Everything that reacts to a new mark, without waiting for it to be heard (ENGINE §7). */
  onMarks: () => void = () => {};
  onSound: (kind: string, code: number) => void = () => {};
  latencyOffsetMs = 0;

  async init(profile: Prefs["audio_buffer_profile"], workerPort: MessagePort) {
    this.profile = profile;
    const [wasm, sync] = await Promise.all([
      fetch("tickwave.wasm").then(r => r.arrayBuffer()),
      fetch("tickwave_sync.wasm").then(r => r.arrayBuffer()).then(b => instantiate<SyncExports>(b)),
    ]);
    this.wasm = wasm;
    this.sync = sync;
    this.outPtr = sync.malloc(POS.COUNT * 8);
    await this.open(workerPort);
  }

  private async open(workerPort: MessagePort) {
    this.ctx = new AudioContext({ latencyHint: LATENCY[this.profile] });
    this.sampleRate = this.ctx.sampleRate;
    await this.ctx.audioWorklet.addModule("worklet.js");
    this.node = new AudioWorkletNode(this.ctx, "tickwave-metronome", {
      numberOfInputs: 0,
      numberOfOutputs: 1,
      outputChannelCount: [2],
      processorOptions: { wasm: this.wasm!.slice(0) },
    });
    this.node.connect(this.ctx.destination);
    await new Promise<void>((resolve, reject) => {
      this.node.port.onmessage = e => {
        const ev = e.data as EngineEvent;
        if (ev.t === "ready") {
          this.markSize = ev.markSize;
          if (this.sync.tws_mark_size() !== ev.markSize) reject(new Error("tickwave and tickwave_sync disagree on a mark"));
          this.marksPtr = this.sync.malloc(MAX_MARKS * this.markSize);
          resolve();
        } else if (ev.t === "error") reject(new Error(ev.message));
      };
    });
    this.node.port.onmessage = e => this.onEvent(e.data as EngineEvent);
    this.node.port.postMessage({ t: "workerPort", port: workerPort }, [workerPort]);
  }

  /** A new Audio buffer applies at the next start: the context is made again while stopped. */
  async reopen(profile: Prefs["audio_buffer_profile"], workerPort: MessagePort) {
    if (profile === this.profile) return false;
    this.profile = profile;
    this.node.disconnect();
    await this.ctx.close();
    this.marks = [];
    this.runStart = null;
    await this.open(workerPort);
    return true;
  }

  private onEvent(ev: EngineEvent) {
    switch (ev.t) {
      case "marks": {
        if (ev.reset) this.marks = [];
        const bytes = new Uint8Array(ev.bytes);
        for (let i = 0; i < ev.count; i++) this.marks.push(bytes.slice(i * this.markSize, (i + 1) * this.markSize));
        if (this.marks.length > MAX_MARKS) this.marks.splice(0, this.marks.length - MAX_MARKS);
        this.dirty = true;
        this.onMarks();
        return;
      }
      case "run":
        this.runStart = ev.startFrame;
        return;
      case "sound":
        this.onSound(ev.kind, ev.code);
        return;
      case "error":
        console.error("[tickwave]", ev.message);
    }
  }

  send(cmd: EngineCommand) {
    this.node?.port.postMessage(cmd);
  }

  /** The context has to start inside a click or a key press, the browser's rule. */
  async start() {
    if (this.ctx.state !== "running") await this.ctx.resume();
  }

  get running() { return this.ctx?.state === "running"; }

  /** The run's frame being heard now (ENGINE §7), the latency offset taken off (EN-5); null
   *  before the first play. */
  frameHeard(): number | null {
    if (this.runStart === null) return null;
    const ctx = this.ctx;
    let heard: number;
    const ts = ctx.getOutputTimestamp?.();
    if (ts && ts.contextTime && ts.performanceTime) heard = ts.contextTime + (performance.now() - ts.performanceTime) / 1000;
    else heard = ctx.currentTime - (ctx.outputLatency || 0) - (ctx.baseLatency || 0);
    return Math.floor(heard * this.sampleRate) - this.runStart - Math.round((this.latencyOffsetMs / 1000) * this.sampleRate);
  }

  private upload() {
    if (!this.dirty) return;
    const view = new Uint8Array(this.sync.memory.buffer, this.marksPtr, MAX_MARKS * this.markSize);
    this.marks.forEach((m, i) => view.set(m, i * this.markSize));
    this.dirty = false;
  }

  private read(): Position {
    const o = new Float64Array(this.sync.memory.buffer, this.outPtr, POS.COUNT);
    return {
      state: o[POS.STATE] as 0 | 1 | 2,
      tick: o[POS.TICK],
      bar: o[POS.BAR],
      beat: o[POS.BEAT],
      cell: o[POS.CELL],
      beatTick: o[POS.BEAT_TICK],
      cellTick: o[POS.CELL_TICK],
      sounds: o[POS.SOUNDS],
      muted: o[POS.MUTED] !== 0,
      microBpm: o[POS.MICRO_BPM],
      playedFrames: o[POS.PLAYED_FRAMES],
      runPlayedFrames: o[POS.RUN_PLAYED_FRAMES],
      preset: o[POS.PRESET],
      countInBar: o[POS.COUNT_IN_BAR],
      markFrame: o[POS.MARK_FRAME],
    };
  }

  /** Where the music is at a frame of the run, from the marks. */
  positionAt(frame: number): Position | null {
    if (this.marks.length === 0) return null;
    this.upload();
    if (!this.sync.tws_position(this.marksPtr, this.marks.length, frame, this.sampleRate, this.outPtr)) return null;
    return this.read();
  }

  /** The newest mark, at its own frame: for what reacts to a change (live mode, the trainer, the
   *  timer's end), without waiting for it to be heard. */
  newest(): Position | null {
    if (this.marks.length === 0) return null;
    this.upload();
    const at = this.marksPtr + (this.marks.length - 1) * this.markSize;
    if (!this.sync.tws_mark_info(at, this.sampleRate, this.outPtr)) return null;
    return this.read();
  }

  /** Every mark of the run, at its own frame, oldest first. */
  all(): Position[] {
    this.upload();
    const out: Position[] = [];
    for (let i = 0; i < this.marks.length; i++) {
      if (this.sync.tws_mark_info(this.marksPtr + i * this.markSize, this.sampleRate, this.outPtr)) out.push(this.read());
    }
    return out;
  }

  clearMarks() {
    this.marks = [];
    this.dirty = true;
  }
}
