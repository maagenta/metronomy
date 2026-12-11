/*
 * The C functions over tickwave (ADR-0046): how Swift, JavaScript and Kotlin reach the engine.
 *
 * They take and give numbers and pointers only, never let an exception out, and say who frees
 * what: whatever tw_create makes, tw_destroy frees; whatever tw_sample_* makes, tw_sample_release
 * frees; the bytes of tw_save_prepared, tw_free.
 *
 * A result code is TW_OK (0) when all went well, TW_OUT_OF_RANGE (1) when tickwave refused a value
 * and changed nothing, TW_ERROR (2) when tickwave threw (an invalid sound, a pattern it cannot
 * read).
 *
 * Tempos are micro-BPM (BPM × 1 000 000), as tickwave counts them, passed as double: every tempo
 * tickwave accepts is a whole number far below 2^53, so the double holds it exactly. The same for
 * frames and beats.
 *
 * Threads are tickwave's (Metronome.hpp): tw_render on the audio thread; tw_play and tw_stop never
 * while tw_render runs. On the web the AudioWorklet calls everything from one thread, between two
 * blocks.
 */
#ifndef TICKWAVE_C_H
#define TICKWAVE_C_H

#ifdef __cplusplus
extern "C" {
#endif

enum {
    TW_OK = 0,
    TW_OUT_OF_RANGE = 1,
    TW_ERROR = 2,
};

/* ClickType */
enum { TW_ACCENT = 0, TW_BEAT = 1, TW_SUBDIVISION = 2 };
/* CountInUnit */
enum { TW_COUNT_IN_BARS = 0, TW_COUNT_IN_BEATS = 1 };
/* TimerUnit */
enum { TW_TIMER_BARS = 0, TW_TIMER_TIME = 1 };
/* At */
enum { TW_AT_END_OF_BAR = 0, TW_AT_END_OF_PRESET = 1, TW_AT_NOW = 2 };

typedef struct tw_metronome tw_metronome;
typedef struct tw_sample tw_sample;

/* ---- Memory, for the languages that write into the module's memory (the web) ---- */
void* tw_alloc(int size);
void tw_free(void* p);

/* ---- The metronome ---- */
tw_metronome* tw_create(void);
void tw_destroy(tw_metronome* m);

int tw_set_tempo(tw_metronome* m, double micro_bpm);
int tw_set_tempo_percent(tw_metronome* m, int percent);
/* The pattern in tickwave's notation, "[a, b, b, b]" (PROPERTIES §4.1), UTF-8 and ending in 0. */
int tw_set_pattern(tw_metronome* m, const char* text);
int tw_set_count_in(tw_metronome* m, int enabled, int unit, int n);
int tw_set_timer(tw_metronome* m, int enabled, int unit, int bars, int seconds);
/* Mute bars/beats, whole. seed_set 0: none given, tickwave draws one at play(). */
int tw_set_mute(tw_metronome* m, int enabled,
                int regular_enabled, int play_bars, int mute_bars,
                int random_bars_enabled, int random_bars_percent, int random_bars_increase,
                int random_beats_enabled, int random_beats_percent, int random_beats_increase,
                int seed_set, double seed);
int tw_set_tempo_at(tw_metronome* m, double micro_bpm, double beat);
void tw_cancel_tempo_at(tw_metronome* m);
int tw_set_master_volume(tw_metronome* m, int percent);
int tw_set_mixer_fader(tw_metronome* m, int type, int percent);

/* Another preset (ADR-0020). Mute is left off when mute_enabled is 0, as live mode wants. */
int tw_start_preset(tw_metronome* m, const char* pattern, double micro_bpm,
                    int count_in_enabled, int count_in_unit, int count_in_n,
                    int timer_enabled, int timer_unit, int timer_bars, int timer_seconds,
                    int mute_enabled,
                    int regular_enabled, int play_bars, int mute_bars,
                    int random_bars_enabled, int random_bars_percent, int random_bars_increase,
                    int random_beats_enabled, int random_beats_percent, int random_beats_increase,
                    int at);
void tw_cancel_pending(tw_metronome* m);

void tw_play(tw_metronome* m);
void tw_pause(tw_metronome* m);
void tw_resume(tw_metronome* m);
void tw_stop(tw_metronome* m);
int tw_is_running(const tw_metronome* m);
int tw_is_paused(const tw_metronome* m);
int tw_is_previewing(const tw_metronome* m);
double tw_get_tempo(const tw_metronome* m);
double tw_get_mute_seed(const tw_metronome* m); /* -1 before the first play() */

/* Audio thread: `frames` mono samples into dst. */
void tw_render(tw_metronome* m, float* dst, int frames);

/* ---- Marks (ADR-0021): copied as the bytes of tickwave::Mark, which tickwave_sync reads ---- */
int tw_mark_size(void);
/* Copies the newest marks, oldest first, at most max; returns how many. */
int tw_marks(const tw_metronome* m, void* out, int max);

/* ---- Sounds (ADR-0028, ADR-0031) ---- */
/* A decoded sound from samples the caller has: copied. */
tw_sample* tw_sample_create(const float* samples, int length, int sample_rate);
/* A decoded sound from the bytes of an Ogg Vorbis file (tickwave_ogg's load(), a stereo file
 * mixed down). Null if the bytes are not a sound it can read. */
tw_sample* tw_sample_decode(const unsigned char* data, int size);
void tw_sample_release(tw_sample* s);
int tw_sample_length(const tw_sample* s);
int tw_sample_rate(const tw_sample* s);
const float* tw_sample_data(const tw_sample* s);
/* The pitch a sample was recorded at (Hz, ADR-0061): C4 (261.6256) unless set. It is the sound's
 * own base: a role plays it as recorded at that pitch, and its slider runs three octaves either
 * side of it. A value that is not a positive finite number is ignored. */
void tw_sample_set_base(tw_sample* s, double hz);
double tw_sample_base(const tw_sample* s);
/* Measures the pitch of a sample (ADR-0061, the method of tickwave's detectPitch): *hz is the
 * lowest strong peak, 0 when there is none; *flatness is 0 for a pure tone and near 1 for noise.
 * TW_OK, or TW_ERROR for a sample it cannot measure (empty or with no rate). */
int tw_sample_detect(const tw_sample* s, double* hz, double* flatness);

/* A SoundSet: the output's rate and, for each role, a sample, its pitch (Hz; at the
 * sample's base it plays as recorded), its gain and its length (ms, 0 whole). */
int tw_set_sound(tw_metronome* m, int sample_rate,
                 tw_sample* accent, double accent_hz, double accent_gain, double accent_ms,
                 tw_sample* beat, double beat_hz, double beat_gain, double beat_ms,
                 tw_sample* sub, double sub_hz, double sub_gain, double sub_ms);
/* As tw_set_sound, first trying the bytes savePrepared() gave (ADR-0038): TW_OK if it used them,
 * TW_OUT_OF_RANGE if it prepared again, TW_ERROR if the sound is not valid. */
int tw_set_sound_saved(tw_metronome* m, int sample_rate,
                       tw_sample* accent, double accent_hz, double accent_gain, double accent_ms,
                       tw_sample* beat, double beat_hz, double beat_gain, double beat_ms,
                       tw_sample* sub, double sub_hz, double sub_gain, double sub_ms,
                       const unsigned char* saved, int saved_size);
/* The prepared sound as bytes: *out is made with tw_alloc and freed with tw_free. Returns its
 * size, or -1. */
int tw_save_prepared(const tw_metronome* m, unsigned char** out);
/* Previews, only while stopped (ADR-0023): type is a ClickType; TW_OUT_OF_RANGE while playing. */
int tw_preview(tw_metronome* m, int sample_rate,
               tw_sample* accent, double accent_hz, double accent_gain, double accent_ms,
               tw_sample* beat, double beat_hz, double beat_gain, double beat_ms,
               tw_sample* sub, double sub_hz, double sub_gain, double sub_ms, int type);
int tw_preview_set(tw_metronome* m, int sample_rate,
                   tw_sample* accent, double accent_hz, double accent_gain, double accent_ms,
                   tw_sample* beat, double beat_hz, double beat_gain, double beat_ms,
                   tw_sample* sub, double sub_hz, double sub_gain, double sub_ms);

/* ---- tickwave_sync (ADR-0045): where the music is at a frame ---- */
/* Position fields, written as doubles into out[TW_POS_COUNT]. */
enum {
    TW_POS_STATE = 0, /* 0 Playing, 1 Paused, 2 Ended */
    TW_POS_TICK,
    TW_POS_BAR,
    TW_POS_BEAT,
    TW_POS_CELL,
    TW_POS_BEAT_TICK,
    TW_POS_CELL_TICK,
    TW_POS_SOUNDS,
    TW_POS_MUTED,
    TW_POS_MICRO_BPM,
    TW_POS_PLAYED_FRAMES,
    TW_POS_RUN_PLAYED_FRAMES,
    TW_POS_PRESET,
    TW_POS_COUNT_IN_BAR, /* from the mark: beats between two accents of the count-in */
    TW_POS_MARK_FRAME,   /* the frame of the mark that holds */
    TW_POS_COUNT
};
int tws_mark_size(void);
/* Where the music is at `frame`, from `count` marks (the bytes tw_marks gave), oldest first.
 * Returns 1 and fills out, or 0 if no mark holds for the frame. */
int tws_position(const void* marks, int count, double frame, int sample_rate, double* out);
/* The fields of one mark, as TW_POS_* (state, tick, bar … preset), at its own frame. */
int tws_mark_info(const void* mark, int sample_rate, double* out);

#ifdef __cplusplus
}
#endif

#endif /* TICKWAVE_C_H */
