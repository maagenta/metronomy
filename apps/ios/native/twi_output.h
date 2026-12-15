/*
 * The iOS output of tickwave (ENGINE §6, §7, §10; ADR-0041 item 3): a RemoteIO Audio Unit whose
 * render callback calls tw_render() for every block the device needs, the frame being heard, and
 * the marks of the run, kept for tickwave_sync (ADR-0045).
 *
 * The callback is C++ and calls nothing but tickwave: no Swift and no Objective-C runs in it, as
 * either can allocate or take a lock without saying so. tw_play and tw_stop never run while
 * tw_render does (tickwave_c.h): while the unit is open they are handed to the callback, which
 * runs them between two blocks.
 *
 * The Audio Unit's format is the hardware's own sample rate, stereo, 32-bit float. The engine
 * renders one channel; the callback duplicates it into both channels and applies the pan there.
 */
#ifndef METRONOMY_IOS_OUTPUT_H
#define METRONOMY_IOS_OUTPUT_H

#ifdef __cplusplus
extern "C" {
#endif

#include "tickwave_c.h"

typedef struct twi_output twi_output;

/* The output of a metronome. What twi_create makes, twi_destroy frees. */
twi_output* twi_create(tw_metronome* m);
void twi_destroy(twi_output* o);

/* Opens the Audio Unit at sampleRate (the session's, the hardware's own rate) and starts it.
 * Returns 1, or 0 with *status set to the OSStatus that refused it. An open unit is kept. */
int twi_open(twi_output* o, double sampleRate, int* status);
void twi_close(twi_output* o);
int twi_is_open(twi_output* o);
/* The rate the unit runs at; 0 while closed. */
double twi_rate(twi_output* o);

/* The transport: handed to the callback while the unit is open, run at once otherwise. */
void twi_play(twi_output* o);
void twi_stop(twi_output* o);
/* Pause and resume are control calls like play and stop (tickwave_c.h): handed to the callback. */
void twi_pause(twi_output* o);
void twi_resume(twi_output* o);

/* The pan (SN-6): 1 and 1 is centred, 1 and 0 left, 0 and 1 right. It applies from the next block. */
void twi_set_pan(twi_output* o, double left, double right);

/* What the visuals follow (ENGINE §7, ADR-0041 item 8): the run's frame being heard at nowSeconds,
 * the host clock (CACurrentMediaTime, as CADisplayLink's timestamps are). The latency offset
 * preference is applied by the app on top of this, in frames. -1 before the first play. */
void twi_set_latency(twi_output* o, double outputLatencySeconds, double ioBufferSeconds);
double twi_frame_heard(twi_output* o, double nowSeconds);

/* tickwave_sync over the marks of the run (ADR-0045). Each returns 1 and fills out[TW_POS_COUNT]
 * doubles, or 0. Safe on any thread but the audio one. */
int twi_position(twi_output* o, double frame, double* out);
int twi_newest(twi_output* o, double* out);
int twi_last_ended(twi_output* o, double* out);
double twi_run_rate(twi_output* o);

#ifdef __cplusplus
}
#endif

#endif /* METRONOMY_IOS_OUTPUT_H */
