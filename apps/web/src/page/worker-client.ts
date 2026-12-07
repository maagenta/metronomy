// Calls into the Web Worker: one promise per call.

import type { WorkerAnswer } from "../shared/messages.js";

export class WorkerClient {
  readonly worker: Worker;
  private next = 1;
  private waiting = new Map<number, { resolve: (v: any) => void; reject: (e: Error) => void }>();

  constructor() {
    this.worker = new Worker("worker.js");
    this.worker.onmessage = e => {
      const a = e.data as WorkerAnswer;
      const w = this.waiting.get(a.id);
      if (!w) return;
      this.waiting.delete(a.id);
      if (a.e !== undefined) w.reject(new Error(a.e));
      else w.resolve(a.r);
    };
  }

  call<T = unknown>(m: string, ...a: unknown[]): Promise<T> {
    const id = this.next++;
    return new Promise<T>((resolve, reject) => {
      this.waiting.set(id, { resolve, reject });
      this.worker.postMessage({ id, m, a });
    });
  }

  givePort(port: MessagePort) {
    this.worker.postMessage({ t: "workletPort", port }, [port]);
  }
}
