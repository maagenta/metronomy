// The Android output of tickwave (ENGINE §6, ADR-0024): an Oboe stream whose callback calls
// tw_render() for every block the device needs, the frame being heard (ENGINE §7), and the marks of
// the run, kept for tickwave_sync (ADR-0045).
//
// Threads. The control threads (the app's main thread and its loader) open and close the stream,
// ask for the frame heard and read the marks. Oboe's callback thread renders. play() and stop() must
// not run while render() does (Metronome.hpp): while the stream is open they are handed to the
// callback, which runs them between two blocks.
#ifndef METRONOMY_OUTPUT_H
#define METRONOMY_OUTPUT_H

#include <oboe/Oboe.h>

#include <atomic>
#include <cstdint>
#include <memory>
#include <mutex>
#include <vector>

#include "tickwave_c.h"

class Output : public oboe::AudioStreamDataCallback, public oboe::AudioStreamErrorCallback {
public:
    explicit Output(tw_metronome* m);
    ~Output() override;

    // Opens the stream at the device's own rate, or at `rate` when it is above 0 (a stream reopened
    // mid-run asks for the run's rate, ENGINE §10), with the buffer of the Audio buffer preference:
    // `bursts` bursts (2, 4, 8 or 16). Returns the rate it opened at, or a negative Oboe error.
    // A stream already open is kept.
    int open(int bursts, int rate);
    void close();
    bool isOpen();
    int rate();

    // The transport: handed to the callback while the stream is open, run at once otherwise.
    void play();
    void stop();

    void setPan(float left, float right);

    // The run's frame being heard at `nowNanos` (CLOCK_MONOTONIC, as Compose's frame times), from the
    // stream's timestamp, or from the frames written less the buffer where there is none. INT64_MIN
    // before the first play.
    int64_t frameHeard(int64_t nowNanos);

    // tickwave_sync over the marks of the run (ADR-0045). Each returns 1 and fills `out`
    // (TW_POS_COUNT doubles), or 0.
    int position(int64_t frame, double* out);
    int newest(double* out);
    int lastEnded(double* out);
    int runRate() const { return runRate_.load(); }

    int underruns();

    // oboe callbacks
    oboe::DataCallbackResult onAudioReady(oboe::AudioStream* stream, void* data, int32_t frames) override;
    void onErrorAfterClose(oboe::AudioStream* stream, oboe::Result error) override;

private:
    int openLocked(int bursts, int rate);
    void pollMarksLocked();
    void waitPending();
    void runPending();

    tw_metronome* m_;
    std::mutex streamLock_;
    std::shared_ptr<oboe::AudioStream> stream_;
    std::vector<float> mono_;
    int bursts_ = 8;
    std::atomic<int> rate_{0};
    std::atomic<int> runRate_{0};
    std::atomic<bool> wantOpen_{false};

    std::atomic<int> pending_{0};        // 1 play, 2 stop: the callback runs it; -1, -2 while it runs
    std::atomic<int64_t> written_{0};    // frames written to the current stream
    std::atomic<int64_t> runFrames_{0};  // frames rendered since play(), paused ones too
    std::atomic<int64_t> offset_{0};     // run frame = stream frame + offset
    std::atomic<bool> hasRun_{false};
    std::atomic<int32_t> bufferFrames_{0};
    std::atomic<float> gainL_{1.0f};
    std::atomic<float> gainR_{1.0f};

    std::mutex marksLock_;
    int markSize_;
    std::vector<uint8_t> scratch_;
    std::vector<uint8_t> runMarks_;      // the marks of the run, oldest first
    std::vector<uint8_t> lastSeen_;      // the newest mark tickwave gave at the last look
};

#endif
