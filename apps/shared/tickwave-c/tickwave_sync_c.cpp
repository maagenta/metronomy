// The C functions over tickwave_sync (ADR-0045): where the music is at a frame, from the marks
// the engine wrote, copied as the bytes of tickwave::Mark. Built alone, with no engine, as the
// web's small WebAssembly module on the page; and with tickwave for iOS and Android.

#include "tickwave_c.h"

#include "tickwave/Sync.hpp"

#include <cstdint>

namespace {

void fill(const tickwave::Position& p, const tickwave::Mark& mark, double* out) {
    out[TW_POS_STATE] = static_cast<double>(static_cast<int>(p.state));
    out[TW_POS_TICK] = static_cast<double>(p.tick);
    out[TW_POS_BAR] = static_cast<double>(p.bar);
    out[TW_POS_BEAT] = p.beat;
    out[TW_POS_CELL] = p.cell;
    out[TW_POS_BEAT_TICK] = static_cast<double>(p.beatTick);
    out[TW_POS_CELL_TICK] = static_cast<double>(p.cellTick);
    out[TW_POS_SOUNDS] = p.sounds;
    out[TW_POS_MUTED] = p.muted ? 1 : 0;
    out[TW_POS_MICRO_BPM] = static_cast<double>(p.microBpm);
    out[TW_POS_PLAYED_FRAMES] = static_cast<double>(p.playedFrames);
    out[TW_POS_RUN_PLAYED_FRAMES] = static_cast<double>(p.runPlayedFrames);
    out[TW_POS_PRESET] = p.preset;
    out[TW_POS_COUNT_IN_BAR] = mark.countInBar;
    out[TW_POS_MARK_FRAME] = static_cast<double>(mark.frame);
}

}  // namespace

extern "C" {

int tws_mark_size(void) { return static_cast<int>(sizeof(tickwave::Mark)); }

int tws_position(const void* marks, int count, double frame, int sample_rate, double* out) {
    if (marks == nullptr || count <= 0 || out == nullptr || sample_rate <= 0) return 0;
    const auto* all = static_cast<const tickwave::Mark*>(marks);
    const auto f = static_cast<std::int64_t>(frame);
    const tickwave::Mark* mark = tickwave::markAt(all, static_cast<std::size_t>(count), f);
    if (mark == nullptr) return 0;
    fill(tickwave::positionAt(*mark, f, sample_rate), *mark, out);
    return 1;
}

int tws_mark_info(const void* mark, int sample_rate, double* out) {
    if (mark == nullptr || out == nullptr || sample_rate <= 0) return 0;
    const auto* m = static_cast<const tickwave::Mark*>(mark);
    fill(tickwave::positionAt(*m, m->frame, sample_rate), *m, out);
    return 1;
}

}  // extern "C"
