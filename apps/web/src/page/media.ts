// The web's lock screen and background (ADR-0049, ADR-0064): the Media Session, as the browser
// shows it, with the tempo as its title and the pattern under it, and ⏮ ⏭ as −5 and +5, or the
// previous and next item in live mode (UI-SPEC §7, view 7.8); and the screen kept on while the
// metronome counts in, plays or is paused (ADR-0042 item 3). Where a browser suspends a hidden
// page's Web Audio, the sound would need an <audio> element: to be tested on devices
// (ADR-0049 item 4), so not done here.

import { t } from "../strings.js";
import type { App } from "./app.js";
import { store } from "./store.js";

export class Media {
  private lock: { release(): Promise<void> } | null = null;
  private artwork = [{ src: new URL("icons/app-icon.svg", location.href).href, sizes: "512x512", type: "image/svg+xml" }];

  constructor(private app: App) {}

  init() {
    const ms = navigator.mediaSession;
    if (!ms) return;
    const handle = (action: MediaSessionAction, fn: () => void) => {
      try { ms.setActionHandler(action, fn); } catch { /* not offered by this browser */ }
    };
    handle("play", () => (store.s.transport === "paused" ? this.app.pauseResume() : this.app.play()));
    handle("pause", () => this.app.pauseResume());
    handle("stop", () => this.app.stop());
    handle("previoustrack", () => (store.s.ui.live ? this.app.live.previous() : this.app.nudge(-5)));
    handle("nexttrack", () => (store.s.ui.live ? this.app.live.next() : this.app.nudge(5)));
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && this.app.playing) this.wake();
    });
  }

  private async wake() {
    try {
      this.lock = await (navigator as unknown as { wakeLock?: { request(t: "screen"): Promise<{ release(): Promise<void> }> } }).wakeLock?.request("screen") ?? null;
    } catch { this.lock = null; }
  }

  playing() {
    this.wake();
    this.update();
  }

  paused() { this.update(); }

  stopped() {
    this.lock?.release().catch(() => {});
    this.lock = null;
    const ms = navigator.mediaSession;
    if (!ms) return;
    ms.playbackState = "none";
    ms.metadata = null;
  }

  /** The words of the notification, the same on the three platforms (UI-SPEC §7). */
  update() {
    const ms = navigator.mediaSession;
    if (!ms || !this.app.playing) return;
    const s = store.s;
    const paused = s.transport === "paused";
    let title: string, text: string;
    const bpm = this.app.shownBpm();
    if (s.ui.live) {
      const items = this.app.live.presets();
      const p = this.app.live.current();
      const setlist = this.app.live.setlist();
      title = p?.name ?? "";
      text = t("notification_live", { setlist: setlist?.name ?? "", position: String((s.ui.live.index ?? 0) + 1), count: String(items.length), bpm: String(Math.round((p ? p.tempo / 1e6 : bpm) * s.state.tempoPercent / 100)) });
    } else if (s.prefs.show_bpm_in_notification) {
      title = t("tempo_bpm", { n: bpm });
      text = `${t("beats_per_bar", { n: this.app.pattern().length })} · ${s.state.mode === "Advanced" ? t("tab_pattern") : t("tab_metronome")}`;
    } else {
      title = s.state.mode === "Advanced" ? t("tab_pattern") : t("tab_metronome");
      text = t("notification_playing");
    }
    if (paused) text = `${t("paused")} · ${text}`;
    ms.metadata = new MediaMetadata({ title, artist: text, album: "Metronomy", artwork: this.artwork });
    ms.playbackState = paused ? "paused" : "playing";
  }
}
