// Loads tickwave's WebAssembly modules, built by Emscripten as standalone modules (build.mjs): they
// import a few WASI calls, the clock and random_get (the Mute seed's std::random_device), and
// nothing else that matters. Unknown imports return 0.

export interface TickwaveExports {
  memory: WebAssembly.Memory;
  _initialize?: () => void;
  tw_alloc(size: number): number;
  tw_free(p: number): void;
  tw_create(): number;
  tw_destroy(m: number): void;
  tw_set_tempo(m: number, micro: number): number;
  tw_set_tempo_percent(m: number, percent: number): number;
  tw_set_pattern(m: number, text: number): number;
  tw_set_count_in(m: number, enabled: number, unit: number, n: number): number;
  tw_set_timer(m: number, enabled: number, unit: number, bars: number, seconds: number): number;
  tw_set_mute(m: number, ...args: number[]): number;
  tw_set_tempo_at(m: number, micro: number, beat: number): number;
  tw_cancel_tempo_at(m: number): void;
  tw_set_master_volume(m: number, percent: number): number;
  tw_set_mixer_fader(m: number, type: number, percent: number): number;
  tw_start_preset(m: number, pattern: number, ...args: number[]): number;
  tw_cancel_pending(m: number): void;
  tw_play(m: number): void;
  tw_pause(m: number): void;
  tw_resume(m: number): void;
  tw_stop(m: number): void;
  tw_is_running(m: number): number;
  tw_is_paused(m: number): number;
  tw_is_previewing(m: number): number;
  tw_get_tempo(m: number): number;
  tw_get_mute_seed(m: number): number;
  tw_render(m: number, dst: number, frames: number): void;
  tw_mark_size(): number;
  tw_marks(m: number, out: number, max: number): number;
  tw_sample_create(samples: number, length: number, rate: number): number;
  tw_sample_decode(data: number, size: number): number;
  tw_sample_release(s: number): void;
  tw_sample_length(s: number): number;
  tw_sample_rate(s: number): number;
  tw_sample_data(s: number): number;
  tw_sample_set_base(s: number, hz: number): void;
  tw_sample_base(s: number): number;
  tw_sample_detect(s: number, hz: number, flatness: number): number;
  tw_set_sound(m: number, rate: number, ...roles: number[]): number;
  tw_set_sound_saved(m: number, rate: number, ...rest: number[]): number;
  tw_save_prepared(m: number, out: number): number;
  tw_preview(m: number, rate: number, ...rest: number[]): number;
  tw_preview_set(m: number, rate: number, ...rest: number[]): number;
}

export interface SyncExports {
  memory: WebAssembly.Memory;
  _initialize?: () => void;
  malloc(size: number): number;
  free(p: number): void;
  tws_mark_size(): number;
  tws_position(marks: number, count: number, frame: number, rate: number, out: number): number;
  tws_mark_info(mark: number, rate: number, out: number): number;
}

function imports(module: WebAssembly.Module, memory: () => WebAssembly.Memory, now: () => number): WebAssembly.Imports {
  const known: Record<string, (...args: number[]) => number> = {
    clock_time_get: (_id, _precision, out) => {
      new DataView(memory().buffer).setBigUint64(out, BigInt(Math.round(now() * 1e6)), true);
      return 0;
    },
    random_get: (ptr, len) => {
      // An AudioWorklet's scope may have no crypto: the Mute seed needs no more than this.
      const view = new Uint8Array(memory().buffer, ptr, len);
      if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(view);
      else for (let i = 0; i < len; i++) view[i] = (Math.random() * 256) | 0;
      return 0;
    },
    environ_sizes_get: (count, size) => {
      const dv = new DataView(memory().buffer);
      dv.setUint32(count, 0, true);
      dv.setUint32(size, 0, true);
      return 0;
    },
    fd_write: (_fd, _iov, _n, written) => {
      new DataView(memory().buffer).setUint32(written, 0, true);
      return 0;
    },
    proc_exit: code => { throw new Error(`tickwave exited (${code})`); },
  };
  const out: Record<string, Record<string, (...args: number[]) => number>> = {};
  for (const imp of WebAssembly.Module.imports(module)) {
    if (imp.kind !== "function") continue;
    (out[imp.module] ??= {})[imp.name] = known[imp.name] ?? (() => 0);
  }
  return out as WebAssembly.Imports;
}

function finish<T>(instance: WebAssembly.Instance, set: (m: WebAssembly.Memory) => void): T {
  const exports = instance.exports as unknown as { memory: WebAssembly.Memory; _initialize?: () => void };
  set(exports.memory);
  exports._initialize?.();
  return exports as unknown as T;
}

/** Synchronous, for the AudioWorklet, which gets the bytes in its options. */
export function instantiateSync<T>(bytes: BufferSource, now: () => number): T {
  const module = new WebAssembly.Module(bytes);
  let mem!: WebAssembly.Memory;
  const instance = new WebAssembly.Instance(module, imports(module, () => mem, now));
  return finish<T>(instance, m => (mem = m));
}

export async function instantiate<T>(bytes: BufferSource, now: () => number = () => Date.now()): Promise<T> {
  const module = await WebAssembly.compile(bytes);
  let mem!: WebAssembly.Memory;
  const instance = await WebAssembly.instantiate(module, imports(module, () => mem, now));
  return finish<T>(instance, m => (mem = m));
}

/** A string into the module's memory, ending in 0; the caller frees it with tw_free. */
export function cString(tw: Pick<TickwaveExports, "memory" | "tw_alloc">, text: string): number {
  const bytes = new TextEncoder().encode(text);
  const p = tw.tw_alloc(bytes.length + 1);
  const view = new Uint8Array(tw.memory.buffer, p, bytes.length + 1);
  view.set(bytes);
  view[bytes.length] = 0;
  return p;
}

// The fields tickwave_sync writes for a position (tickwave_c.h, TW_POS_*).
export const POS = {
  STATE: 0, TICK: 1, BAR: 2, BEAT: 3, CELL: 4, BEAT_TICK: 5, CELL_TICK: 6, SOUNDS: 7, MUTED: 8,
  MICRO_BPM: 9, PLAYED_FRAMES: 10, RUN_PLAYED_FRAMES: 11, PRESET: 12, COUNT_IN_BAR: 13, MARK_FRAME: 14,
  COUNT: 15,
} as const;

export const TICKS_PER_BEAT = 720720;
