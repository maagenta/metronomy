// The C functions over tickwave's engine and tickwave_ogg (ADR-0046). Each is a line or two that
// calls tickwave, catches what it throws and returns a code. The header says the rules.

#include "tickwave_c.h"

#include "tickwave/Metronome.hpp"
#include "tickwave/OggDecoder.hpp"
#include "tickwave/PitchDetect.hpp"

#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <memory>
#include <new>
#include <span>
#include <string>

struct tw_metronome {
    tickwave::Metronome met;
};

struct tw_sample {
    std::shared_ptr<const tickwave::DecodedSound> sound;
    double base = tickwave::kC4Hz;  // the pitch it was recorded at (ADR-0061)
};

namespace {

std::int64_t whole(double v) { return static_cast<std::int64_t>(std::llround(v)); }

int code(bool ok) { return ok ? TW_OK : TW_OUT_OF_RANGE; }

tickwave::ClickType clickType(int type) {
    switch (type) {
        case TW_BEAT: return tickwave::ClickType::Beat;
        case TW_SUBDIVISION: return tickwave::ClickType::Subdivision;
        default: return tickwave::ClickType::Accent;
    }
}

tickwave::MuteSpec muteSpec(int enabled, int regularEnabled, int playBars, int muteBars,
                            int barsEnabled, int barsPercent, int barsIncrease,
                            int beatsEnabled, int beatsPercent, int beatsIncrease) {
    tickwave::MuteSpec mute;
    mute.enabled = enabled != 0;
    mute.regularBars = {.enabled = regularEnabled != 0, .playBars = playBars, .muteBars = muteBars};
    mute.randomBars = {.enabled = barsEnabled != 0, .percent = barsPercent,
                       .increaseOverSeconds = barsIncrease};
    mute.randomBeats = {.enabled = beatsEnabled != 0, .percent = beatsPercent,
                        .increaseOverSeconds = beatsIncrease};
    return mute;
}

// A role of a SoundSet; a null sample is the caller's mistake, and SoundSet refuses it.
tickwave::ClickSound role(tw_sample* s, double hz, double gain, double ms) {
    tickwave::ClickSound c;
    if (s != nullptr) {
        c.sample = s->sound;
        c.base = static_cast<float>(s->base);
    }
    c.hz = static_cast<float>(hz);
    c.gain = static_cast<float>(gain);
    c.lengthMs = static_cast<float>(ms);
    return c;
}

tickwave::SoundSet soundSet(int rate, tw_sample* a, double ah, double ag, double am, tw_sample* b,
                            double bh, double bg, double bm, tw_sample* c, double ch, double cg,
                            double cm) {
    return tickwave::SoundSet{
        .sampleRate = rate,
        .accent = role(a, ah, ag, am),
        .beat = role(b, bh, bg, bm),
        .subdivision = role(c, ch, cg, cm),
    };
}

bool complete(tw_sample* a, tw_sample* b, tw_sample* c) {
    return a != nullptr && b != nullptr && c != nullptr && a->sound && b->sound && c->sound;
}

}  // namespace

extern "C" {

void* tw_alloc(int size) { return size > 0 ? std::malloc(static_cast<std::size_t>(size)) : nullptr; }
void tw_free(void* p) { std::free(p); }

tw_metronome* tw_create(void) {
    try {
        return new tw_metronome();
    } catch (...) {
        return nullptr;
    }
}

void tw_destroy(tw_metronome* m) { delete m; }

int tw_set_tempo(tw_metronome* m, double micro_bpm) { return code(m->met.setTempo(whole(micro_bpm))); }

int tw_set_tempo_percent(tw_metronome* m, int percent) { return code(m->met.setTempoPercent(percent)); }

int tw_set_pattern(tw_metronome* m, const char* text) {
    try {
        m->met.setPattern(tickwave::Pattern::parse(std::string(text)));
        return TW_OK;
    } catch (...) {
        return TW_ERROR;
    }
}

int tw_set_count_in(tw_metronome* m, int enabled, int unit, int n) {
    const auto u = unit == TW_COUNT_IN_BEATS ? tickwave::CountInUnit::Beats : tickwave::CountInUnit::Bars;
    if (!m->met.setCountIn(u, n)) return TW_OUT_OF_RANGE;
    m->met.setCountIn(enabled != 0);
    return TW_OK;
}

int tw_set_timer(tw_metronome* m, int enabled, int unit, int bars, int seconds) {
    tickwave::Timer timer{
        .enabled = enabled != 0,
        .unit = unit == TW_TIMER_TIME ? tickwave::TimerUnit::Time : tickwave::TimerUnit::Bars,
        .bars = bars,
        .seconds = seconds,
    };
    return code(m->met.setTimer(timer));
}

int tw_set_mute(tw_metronome* m, int enabled, int regular_enabled, int play_bars, int mute_bars,
                int random_bars_enabled, int random_bars_percent, int random_bars_increase,
                int random_beats_enabled, int random_beats_percent, int random_beats_increase,
                int seed_set, double seed) {
    tickwave::MuteSpec mute = muteSpec(enabled, regular_enabled, play_bars, mute_bars,
                                       random_bars_enabled, random_bars_percent, random_bars_increase,
                                       random_beats_enabled, random_beats_percent, random_beats_increase);
    if (seed_set != 0) mute.seed = static_cast<std::uint64_t>(seed);
    return code(m->met.setMute(mute));
}

int tw_set_tempo_at(tw_metronome* m, double micro_bpm, double beat) {
    return code(m->met.setTempoAt(whole(micro_bpm), whole(beat)));
}

void tw_cancel_tempo_at(tw_metronome* m) { m->met.cancelTempoAt(); }

int tw_set_master_volume(tw_metronome* m, int percent) { return code(m->met.setMasterVolume(percent)); }

int tw_set_mixer_fader(tw_metronome* m, int type, int percent) {
    return code(m->met.setMixerFader(clickType(type), percent));
}

int tw_start_preset(tw_metronome* m, const char* pattern, double micro_bpm,
                    int count_in_enabled, int count_in_unit, int count_in_n,
                    int timer_enabled, int timer_unit, int timer_bars, int timer_seconds,
                    int mute_enabled,
                    int regular_enabled, int play_bars, int mute_bars,
                    int random_bars_enabled, int random_bars_percent, int random_bars_increase,
                    int random_beats_enabled, int random_beats_percent, int random_beats_increase,
                    int at) {
    try {
        tickwave::Preset preset{
            .pattern = tickwave::Pattern::parse(std::string(pattern)),
            .tempo = whole(micro_bpm),
            .countIn = {.enabled = count_in_enabled != 0,
                        .unit = count_in_unit == TW_COUNT_IN_BEATS ? tickwave::CountInUnit::Beats
                                                                   : tickwave::CountInUnit::Bars,
                        .n = count_in_n},
            .timer = {.enabled = timer_enabled != 0,
                      .unit = timer_unit == TW_TIMER_TIME ? tickwave::TimerUnit::Time
                                                          : tickwave::TimerUnit::Bars,
                      .bars = timer_bars,
                      .seconds = timer_seconds},
            .mute = muteSpec(mute_enabled, regular_enabled, play_bars, mute_bars, random_bars_enabled,
                             random_bars_percent, random_bars_increase, random_beats_enabled,
                             random_beats_percent, random_beats_increase),
        };
        const tickwave::At when = at == TW_AT_NOW           ? tickwave::At::Now
                                  : at == TW_AT_END_OF_PRESET ? tickwave::At::EndOfPreset
                                                              : tickwave::At::EndOfBar;
        return code(m->met.startPreset(preset, when));
    } catch (...) {
        return TW_ERROR;
    }
}

void tw_cancel_pending(tw_metronome* m) { m->met.cancelPending(); }

void tw_play(tw_metronome* m) {
    try {
        m->met.play();
    } catch (...) {
    }
}
void tw_pause(tw_metronome* m) { m->met.pause(); }
void tw_resume(tw_metronome* m) { m->met.resume(); }
void tw_stop(tw_metronome* m) { m->met.stop(); }
int tw_is_running(const tw_metronome* m) { return m->met.isRunning() ? 1 : 0; }
int tw_is_paused(const tw_metronome* m) { return m->met.isPaused() ? 1 : 0; }
int tw_is_previewing(const tw_metronome* m) { return m->met.isPreviewing() ? 1 : 0; }
double tw_get_tempo(const tw_metronome* m) { return static_cast<double>(m->met.getTempo()); }

double tw_get_mute_seed(const tw_metronome* m) {
    const auto seed = m->met.getMuteSeed();
    return seed ? static_cast<double>(*seed) : -1.0;
}

void tw_render(tw_metronome* m, float* dst, int frames) {
    if (frames > 0) m->met.render(dst, static_cast<std::size_t>(frames));
}

int tw_mark_size(void) { return static_cast<int>(sizeof(tickwave::Mark)); }

int tw_marks(const tw_metronome* m, void* out, int max) {
    if (out == nullptr || max <= 0) return 0;
    return static_cast<int>(m->met.marks(static_cast<tickwave::Mark*>(out), static_cast<std::size_t>(max)));
}

tw_sample* tw_sample_create(const float* samples, int length, int sample_rate) {
    if (samples == nullptr || length <= 0 || sample_rate <= 0) return nullptr;
    try {
        auto sound = std::make_shared<tickwave::DecodedSound>();
        sound->sampleRate = sample_rate;
        sound->samples.assign(samples, samples + length);
        return new tw_sample{std::move(sound)};
    } catch (...) {
        return nullptr;
    }
}

tw_sample* tw_sample_decode(const unsigned char* data, int size) {
    if (data == nullptr || size <= 0) return nullptr;
    try {
        return new tw_sample{tickwave::load(data, static_cast<std::size_t>(size))};
    } catch (...) {
        return nullptr;
    }
}

void tw_sample_release(tw_sample* s) { delete s; }
int tw_sample_length(const tw_sample* s) { return static_cast<int>(s->sound->samples.size()); }
int tw_sample_rate(const tw_sample* s) { return s->sound->sampleRate; }
const float* tw_sample_data(const tw_sample* s) { return s->sound->samples.data(); }

void tw_sample_set_base(tw_sample* s, double hz) {
    if (s != nullptr && std::isfinite(hz) && hz > 0.0) s->base = hz;
}

double tw_sample_base(const tw_sample* s) { return s->base; }

int tw_sample_detect(const tw_sample* s, double* hz, double* flatness) {
    if (s == nullptr || hz == nullptr || flatness == nullptr) return TW_ERROR;
    try {
        const tickwave::PitchEstimate e = tickwave::detectPitch(*s->sound);
        *hz = e.hz;
        *flatness = e.flatness;
        return TW_OK;
    } catch (...) {
        return TW_ERROR;
    }
}

int tw_set_sound(tw_metronome* m, int sample_rate,
                 tw_sample* accent, double accent_hz, double accent_gain, double accent_ms,
                 tw_sample* beat, double beat_hz, double beat_gain, double beat_ms,
                 tw_sample* sub, double sub_hz, double sub_gain, double sub_ms) {
    if (!complete(accent, beat, sub)) return TW_ERROR;
    try {
        m->met.setSound(soundSet(sample_rate, accent, accent_hz, accent_gain, accent_ms, beat, beat_hz,
                                 beat_gain, beat_ms, sub, sub_hz, sub_gain, sub_ms));
        return TW_OK;
    } catch (...) {
        return TW_ERROR;
    }
}

int tw_set_sound_saved(tw_metronome* m, int sample_rate,
                       tw_sample* accent, double accent_hz, double accent_gain, double accent_ms,
                       tw_sample* beat, double beat_hz, double beat_gain, double beat_ms,
                       tw_sample* sub, double sub_hz, double sub_gain, double sub_ms,
                       const unsigned char* saved, int saved_size) {
    if (!complete(accent, beat, sub)) return TW_ERROR;
    try {
        const std::span<const std::uint8_t> bytes(saved, saved == nullptr || saved_size < 0
                                                             ? 0
                                                             : static_cast<std::size_t>(saved_size));
        const bool used = m->met.setSound(
            soundSet(sample_rate, accent, accent_hz, accent_gain, accent_ms, beat, beat_hz, beat_gain,
                     beat_ms, sub, sub_hz, sub_gain, sub_ms),
            bytes);
        return used ? TW_OK : TW_OUT_OF_RANGE;
    } catch (...) {
        return TW_ERROR;
    }
}

int tw_save_prepared(const tw_metronome* m, unsigned char** out) {
    if (out == nullptr) return -1;
    *out = nullptr;
    try {
        const std::vector<std::uint8_t> bytes = m->met.savePrepared();
        auto* copy = static_cast<unsigned char*>(std::malloc(bytes.size() > 0 ? bytes.size() : 1));
        if (copy == nullptr) return -1;
        if (!bytes.empty()) std::memcpy(copy, bytes.data(), bytes.size());
        *out = copy;
        return static_cast<int>(bytes.size());
    } catch (...) {
        return -1;
    }
}

int tw_preview(tw_metronome* m, int sample_rate,
               tw_sample* accent, double accent_hz, double accent_gain, double accent_ms,
               tw_sample* beat, double beat_hz, double beat_gain, double beat_ms,
               tw_sample* sub, double sub_hz, double sub_gain, double sub_ms, int type) {
    if (!complete(accent, beat, sub)) return TW_ERROR;
    try {
        return code(m->met.preview(soundSet(sample_rate, accent, accent_hz, accent_gain, accent_ms, beat,
                                            beat_hz, beat_gain, beat_ms, sub, sub_hz, sub_gain, sub_ms),
                                   clickType(type)));
    } catch (...) {
        return TW_ERROR;
    }
}

int tw_preview_set(tw_metronome* m, int sample_rate,
                   tw_sample* accent, double accent_hz, double accent_gain, double accent_ms,
                   tw_sample* beat, double beat_hz, double beat_gain, double beat_ms,
                   tw_sample* sub, double sub_hz, double sub_gain, double sub_ms) {
    if (!complete(accent, beat, sub)) return TW_ERROR;
    try {
        return code(m->met.previewSet(soundSet(sample_rate, accent, accent_hz, accent_gain, accent_ms,
                                               beat, beat_hz, beat_gain, beat_ms, sub, sub_hz, sub_gain,
                                               sub_ms)));
    } catch (...) {
        return TW_ERROR;
    }
}

}  // extern "C"
