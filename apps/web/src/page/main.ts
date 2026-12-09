// The page: the screens, in Lit, and the beat display drawn with requestAnimationFrame (ADR-0040
// item 4). index.html checks the browser and the screen before this loads.

import { app } from "./app.js";
import { installKeys } from "./keys.js";
import { store } from "./store.js";
import { addStyles } from "./ui/styles.js";
import "./ui/app-root.js";

declare global {
  interface Window {
    __mtStopped?: boolean;
    /** The loader of index.html (view 7.6.1): step(done, nextEnd) as the start goes, then done(). */
    __mtLoader?: { step(from: number, to: number): void; done(): void; hide(): void };
  }
}

async function start() {
  if (window.__mtStopped) return;
  window.__mtLoader?.step(20, 55); // the code is here; the Worker and its database next
  addStyles();
  installKeys();
  // Nothing is dragged out of the page: a link, an icon, a picture or selected text (views.md §15).
  document.addEventListener("dragstart", e => e.preventDefault());
  if ("serviceWorker" in navigator && location.protocol !== "file:" && !/[?&]nosw/.test(location.search)) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  // One tab at a time (ADR-0040 item 6): the database opens from one tab only. A second tab says
  // so and offers to use Metronomy there; the first then lets it go.
  const channel = "BroadcastChannel" in window ? new BroadcastChannel("metronomy") : null;
  const locks = navigator.locks;
  if (locks) {
    let release: () => void = () => {};
    const held = new Promise<void>(r => { release = r; });
    const got = await new Promise<boolean>(resolve => {
      locks.request("metronomy-app", { ifAvailable: true }, async lock => {
        resolve(!!lock);
        if (lock) await held;
      });
    });
    if (!got) {
      window.__mtLoader?.hide();
      store.ui({ locked: true });
      document.addEventListener("mt-take-over", () => {
        channel?.postMessage("take-over");
        locks.request("metronomy-app", async () => {
          store.ui({ locked: false });
          await app.boot();
          await new Promise(() => {}); // held while this tab lives
        });
      }, { once: true });
      return;
    }
    channel?.addEventListener("message", async e => {
      if (e.data !== "take-over") return;
      if (app.playing) app.stop();
      await app.worker.call("close").catch(() => {});
      store.ui({ locked: true, window: null });
      release();
      document.addEventListener("mt-take-over", () => location.reload(), { once: true });
    });
  }
  await app.boot();
  // A .metronomy file opened with the installed app (DP-2): Menu > General shows the import.
  const launch = (window as unknown as { launchQueue?: { setConsumer(fn: (p: { files: FileSystemFileHandle[] }) => void): void } }).launchQueue;
  launch?.setConsumer(async params => {
    const handle = params.files[0];
    if (!handle) return;
    const file = await handle.getFile();
    app.openWindow({ kind: "menu", tab: "general", screen: null });
    document.dispatchEvent(new CustomEvent("mt-import-file", { detail: file }));
  });
}

start();
