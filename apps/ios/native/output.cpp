// The iOS output (ENGINE §6, §7, §10). See twi_output.h.

#include "twi_output.h"

#include <AudioToolbox/AudioToolbox.h>
#include <mach/mach_time.h>

#include <algorithm>
#include <atomic>
#include <chrono>
#include <cstdint>
#include <cstring>
#include <mutex>
#include <thread>
#include <vector>

#include "tickwave_c.h"

namespace {

constexpr int kMaxMarks = 64;      // tickwave keeps as many (Metronome::kMaxMarks)
constexpr int kMonoFrames = 8192;  // more than any block; a larger one is rendered in parts
constexpr UInt32 kMaxFramesPerSlice = 4096;

double hostToSeconds(uint64_t hostTime) {
    static mach_timebase_info_data_t info = [] {
        mach_timebase_info_data_t i;
        mach_timebase_info(&i);
        return i;
    }();
    return static_cast<double>(hostTime) * static_cast<double>(info.numer) /
           static_cast<double>(info.denom) / 1e9;
}

double hostNowSeconds() { return hostToSeconds(mach_absolute_time()); }

}  // namespace

struct twi_output {
    tw_metronome* m = nullptr;

    std::mutex unitLock;
    AudioUnit unit = nullptr;
    std::atomic<double> rate{0.0};
    std::atomic<double> runRate{0.0};

    std::vector<float> mono;

    std::atomic<int> pending{0};          // 1 play, 2 stop, 3 pause, 4 resume: the callback runs it; negative while it runs
    std::atomic<int64_t> written{0};      // frames written to the current unit
    std::atomic<int64_t> runFrames{0};    // frames rendered since play(), paused ones too
    std::atomic<int64_t> offset{0};       // run frame = stream frame + offset
    std::atomic<bool> hasRun{false};
    std::atomic<double> lastHost{0.0};    // the host time of the last block, seconds
    std::atomic<double> latency{0.0};     // outputLatency + ioBufferDuration, seconds
    std::atomic<double> lastHeard{-1.0};  // the last frame heard while open, kept for after a stop
    std::atomic<float> gainL{1.0f};
    std::atomic<float> gainR{1.0f};

    std::mutex marksLock;
    int markSize = 0;
    std::vector<uint8_t> scratch;
    std::vector<uint8_t> runMarks;        // the marks of the run, oldest first
    std::vector<uint8_t> lastSeen;        // the newest mark tickwave gave at the last look

    void runPending();
    void command(int c);
    void pollMarksLocked();
    OSStatus render(const AudioTimeStamp* ts, UInt32 frames, AudioBufferList* ioData);
};

namespace {

OSStatus renderCallback(void* inRefCon, AudioUnitRenderActionFlags* /*ioActionFlags*/,
                        const AudioTimeStamp* inTimeStamp, UInt32 /*inBusNumber*/,
                        UInt32 inNumberFrames, AudioBufferList* ioData) {
    auto* o = static_cast<twi_output*>(inRefCon);
    if (o == nullptr || ioData == nullptr || inNumberFrames == 0) return noErr;
    return o->render(inTimeStamp, inNumberFrames, ioData);
}

}  // namespace

void twi_output::runPending() {
    // Whoever takes the command marks it as being run, and stores 0 only once it has run: who
    // waits for 0 finds the engine already playing or stopped.
    int p = pending.load(std::memory_order_acquire);
    if (p <= 0 || !pending.compare_exchange_strong(p, -p, std::memory_order_acq_rel)) return;
    if (p == 1) {
        tw_play(m);
        runFrames.store(0, std::memory_order_relaxed);
        hasRun.store(true, std::memory_order_relaxed);
    } else if (p == 2) {
        tw_stop(m);
    } else if (p == 3) {
        tw_pause(m);
    } else {
        tw_resume(m);
    }
    // A command given meanwhile (a stop while the play ran) stays, for the next block.
    int running = -p;
    pending.compare_exchange_strong(running, 0, std::memory_order_acq_rel);
}

OSStatus twi_output::render(const AudioTimeStamp* ts, UInt32 frames, AudioBufferList* ioData) {
    runPending();
    const int64_t now = written.load(std::memory_order_relaxed);
    offset.store(runFrames.load(std::memory_order_relaxed) - now, std::memory_order_release);
    if (ts != nullptr && (ts->mFlags & kAudioTimeStampHostTimeValid) != 0) {
        lastHost.store(hostToSeconds(ts->mHostTime), std::memory_order_relaxed);
    } else {
        lastHost.store(hostNowSeconds(), std::memory_order_relaxed);
    }

    const float gl = gainL.load(std::memory_order_relaxed);
    const float gr = gainR.load(std::memory_order_relaxed);
    const bool interleaved = ioData->mNumberBuffers == 1 && ioData->mBuffers[0].mNumberChannels == 2;
    float* left = nullptr;
    float* right = nullptr;
    if (interleaved) {
        left = right = static_cast<float*>(ioData->mBuffers[0].mData);
    } else if (ioData->mNumberBuffers >= 2) {
        left = static_cast<float*>(ioData->mBuffers[0].mData);
        right = static_cast<float*>(ioData->mBuffers[1].mData);
    } else {
        left = right = static_cast<float*>(ioData->mBuffers[0].mData);
    }

    UInt32 done = 0;
    while (done < frames) {
        const UInt32 n = std::min<UInt32>(frames - done, static_cast<UInt32>(kMonoFrames));
        tw_render(m, mono.data(), static_cast<int>(n));  // tickwave, R2: never waits
        if (interleaved) {
            for (UInt32 i = 0; i < n; ++i) {
                left[2 * (done + i)] = mono[i] * gl;
                left[2 * (done + i) + 1] = mono[i] * gr;
            }
        } else {
            for (UInt32 i = 0; i < n; ++i) {
                left[done + i] = mono[i] * gl;
                right[done + i] = mono[i] * gr;
            }
        }
        done += n;
    }
    written.store(now + static_cast<int64_t>(frames), std::memory_order_release);
    runFrames.fetch_add(static_cast<int64_t>(frames), std::memory_order_relaxed);
    return noErr;
}

void twi_output::pollMarksLocked() {
    const int n = tw_marks(m, scratch.data(), kMaxMarks);
    if (n <= 0) return;
    const size_t size = static_cast<size_t>(markSize);
    int from = 0;
    if (!lastSeen.empty()) {
        from = -1;
        for (int i = n - 1; i >= 0; --i) {
            if (std::memcmp(scratch.data() + i * size, lastSeen.data(), size) == 0) {
                from = i + 1;
                break;
            }
        }
        if (from < 0) from = 0;
    }
    if (from < n) {
        runMarks.insert(runMarks.end(), scratch.begin() + from * size, scratch.begin() + n * size);
        const size_t most = static_cast<size_t>(kMaxMarks) * size;
        if (runMarks.size() > most) runMarks.erase(runMarks.begin(), runMarks.end() - most);
    }
    lastSeen.assign(scratch.begin() + (n - 1) * size, scratch.begin() + n * size);
}

twi_output* twi_create(tw_metronome* m) {
    auto* o = new twi_output();
    o->m = m;
    o->markSize = tw_mark_size();
    o->mono.assign(kMonoFrames, 0.0f);
    o->scratch.assign(static_cast<size_t>(kMaxMarks) * o->markSize, 0);
    return o;
}

void twi_destroy(twi_output* o) {
    if (o == nullptr) return;
    twi_close(o);
    delete o;
}

int twi_open(twi_output* o, double sampleRate, int* status) {
    if (o == nullptr) return 0;
    std::lock_guard<std::mutex> lock(o->unitLock);
    if (o->unit != nullptr) return 1;

    AudioComponentDescription desc{};
    desc.componentType = kAudioUnitType_Output;
    desc.componentSubType = kAudioUnitSubType_RemoteIO;
    desc.componentManufacturer = kAudioUnitManufacturer_Apple;
    AudioComponent component = AudioComponentFindNext(nullptr, &desc);
    if (component == nullptr) {
        if (status != nullptr) *status = -1;
        return 0;
    }
    AudioUnit unit = nullptr;
    OSStatus err = AudioComponentInstanceNew(component, &unit);
    if (err != noErr || unit == nullptr) {
        if (status != nullptr) *status = static_cast<int>(err);
        return 0;
    }

    // Stereo, 32-bit float, not interleaved, at the hardware's own rate.
    AudioStreamBasicDescription asbd{};
    asbd.mSampleRate = sampleRate;
    asbd.mFormatID = kAudioFormatLinearPCM;
    asbd.mFormatFlags = static_cast<UInt32>(kAudioFormatFlagsNativeFloatPacked) |
                         static_cast<UInt32>(kAudioFormatFlagIsNonInterleaved);
    asbd.mBytesPerPacket = sizeof(float);
    asbd.mFramesPerPacket = 1;
    asbd.mBytesPerFrame = sizeof(float);
    asbd.mChannelsPerFrame = 2;
    asbd.mBitsPerChannel = 32;
    err = AudioUnitSetProperty(unit, kAudioUnitProperty_StreamFormat, kAudioUnitScope_Input, 0,
                               &asbd, sizeof(asbd));
    if (err == noErr) {
        UInt32 maxFrames = kMaxFramesPerSlice;
        err = AudioUnitSetProperty(unit, kAudioUnitProperty_MaximumFramesPerSlice,
                                   kAudioUnitScope_Global, 0, &maxFrames, sizeof(maxFrames));
    }
    if (err == noErr) {
        AURenderCallbackStruct callback{};
        callback.inputProc = renderCallback;
        callback.inputProcRefCon = o;
        err = AudioUnitSetProperty(unit, kAudioUnitProperty_SetRenderCallback, kAudioUnitScope_Input,
                                   0, &callback, sizeof(callback));
    }
    if (err == noErr) err = AudioUnitInitialize(unit);
    if (err == noErr) err = AudioOutputUnitStart(unit);
    if (err != noErr) {
        AudioComponentInstanceDispose(unit);
        if (status != nullptr) *status = static_cast<int>(err);
        return 0;
    }

    o->unit = unit;
    o->written.store(0, std::memory_order_relaxed);
    // A unit opened mid-run goes on from the frames tickwave has rendered (ENGINE §10).
    o->offset.store(o->runFrames.load(std::memory_order_relaxed), std::memory_order_relaxed);
    o->rate.store(sampleRate, std::memory_order_relaxed);
    if (status != nullptr) *status = 0;
    return 1;
}

void twi_close(twi_output* o) {
    if (o == nullptr) return;
    std::lock_guard<std::mutex> lock(o->unitLock);
    if (o->unit != nullptr) {
        // What was heard last, kept for what the screen shows after a stop.
        const double written = static_cast<double>(o->written.load());
        const double latency = o->latency.load();
        const double presented = std::max(0.0, written - latency * o->rate.load());
        o->lastHeard.store(presented + static_cast<double>(o->offset.load()), std::memory_order_relaxed);
        AudioOutputUnitStop(o->unit);
        AudioUnitUninitialize(o->unit);
        AudioComponentInstanceDispose(o->unit);
        o->unit = nullptr;
    }
    // A command the callback had no time to run is run here: nothing renders any more.
    o->runPending();
}

int twi_is_open(twi_output* o) {
    if (o == nullptr) return 0;
    std::lock_guard<std::mutex> lock(o->unitLock);
    return o->unit != nullptr ? 1 : 0;
}

double twi_rate(twi_output* o) { return o == nullptr ? 0.0 : o->rate.load(); }

void twi_play(twi_output* o) {
    if (o == nullptr) return;
    {
        std::lock_guard<std::mutex> lock(o->marksLock);
        // The marks tickwave holds now belong to the run before: the new run's come after them.
        const int n = tw_marks(o->m, o->scratch.data(), kMaxMarks);
        o->runMarks.clear();
        if (n > 0) {
            o->lastSeen.assign(o->scratch.begin() + (n - 1) * o->markSize,
                               o->scratch.begin() + n * o->markSize);
        } else {
            o->lastSeen.clear();
        }
    }
    o->runRate.store(o->rate.load(), std::memory_order_relaxed);
    o->lastHeard.store(-1.0, std::memory_order_relaxed);
    bool open = false;
    {
        std::lock_guard<std::mutex> lock(o->unitLock);
        open = o->unit != nullptr;
        if (open) o->pending.store(1, std::memory_order_release);
    }
    if (open) {
        // The run has begun when this returns: what is set next, a step of the speed trainer, is
        // refused by an engine that is not running yet.
        using namespace std::chrono;
        const auto until = steady_clock::now() + milliseconds(400);
        while (o->pending.load() != 0 && steady_clock::now() < until) {
            std::this_thread::sleep_for(milliseconds(1));
        }
        // The callback has stalled (a unit that died): nothing renders, so it is run here.
        o->runPending();
        while (o->pending.load() < 0) std::this_thread::yield();
    } else {
        tw_play(o->m);
        o->runFrames.store(0, std::memory_order_relaxed);
        o->offset.store(0, std::memory_order_relaxed);
        o->hasRun.store(true, std::memory_order_relaxed);
    }
}

void twi_stop(twi_output* o) {
    if (o == nullptr) return;
    bool open = false;
    {
        std::lock_guard<std::mutex> lock(o->unitLock);
        open = o->unit != nullptr;
        if (open) o->pending.store(2, std::memory_order_release);
    }
    if (open) {
        using namespace std::chrono;
        const auto until = steady_clock::now() + milliseconds(400);
        while (o->pending.load() != 0 && steady_clock::now() < until) {
            std::this_thread::sleep_for(milliseconds(1));
        }
        o->runPending();
        while (o->pending.load() < 0) std::this_thread::yield();
    } else {
        tw_stop(o->m);
    }
}

// Pause and resume: a command the callback runs between two blocks, as play and stop are.
void twi_output::command(int c) {
    bool open = false;
    {
        std::lock_guard<std::mutex> lock(unitLock);
        open = unit != nullptr;
        if (open) pending.store(c, std::memory_order_release);
    }
    if (open) {
        using namespace std::chrono;
        const auto until = steady_clock::now() + milliseconds(400);
        while (pending.load() != 0 && steady_clock::now() < until) {
            std::this_thread::sleep_for(milliseconds(1));
        }
        runPending();
        while (pending.load() < 0) std::this_thread::yield();
    } else if (c == 3) {
        tw_pause(m);
    } else if (c == 4) {
        tw_resume(m);
    }
}

void twi_pause(twi_output* o) {
    if (o != nullptr) o->command(3);
}

void twi_resume(twi_output* o) {
    if (o != nullptr) o->command(4);
}

void twi_set_pan(twi_output* o, double left, double right) {
    if (o == nullptr) return;
    o->gainL.store(static_cast<float>(left), std::memory_order_relaxed);
    o->gainR.store(static_cast<float>(right), std::memory_order_relaxed);
}

void twi_set_latency(twi_output* o, double outputLatencySeconds, double ioBufferSeconds) {
    if (o == nullptr) return;
    const double sum = outputLatencySeconds + ioBufferSeconds;
    o->latency.store(sum > 0.0 ? sum : 0.0, std::memory_order_relaxed);
}

double twi_frame_heard(twi_output* o, double nowSeconds) {
    if (o == nullptr || !o->hasRun.load()) return -1.0;
    std::lock_guard<std::mutex> lock(o->unitLock);
    if (o->unit == nullptr) return o->lastHeard.load();
    const double written = static_cast<double>(o->written.load());
    const double now = nowSeconds > 0.0 ? nowSeconds : hostNowSeconds();
    const double elapsed = std::max(0.0, now - o->lastHost.load());
    const double rate = o->rate.load();
    // The frames of the last block are heard after the output's latency and its buffer
    // (ADR-0041 item 8); what has not been rendered yet is never heard.
    double presented = std::min(written + elapsed * rate - o->latency.load() * rate, written);
    presented = std::max(presented, 0.0);
    const double heard = presented + static_cast<double>(o->offset.load());
    o->lastHeard.store(heard, std::memory_order_relaxed);
    return heard;
}

int twi_position(twi_output* o, double frame, double* out) {
    if (o == nullptr) return 0;
    std::lock_guard<std::mutex> lock(o->marksLock);
    o->pollMarksLocked();
    const int count = static_cast<int>(o->runMarks.size() / o->markSize);
    if (count == 0 || o->runRate.load() <= 0.0) return 0;
    return tws_position(o->runMarks.data(), count, std::max(0.0, frame),
                        static_cast<int>(o->runRate.load()), out);
}

int twi_newest(twi_output* o, double* out) {
    if (o == nullptr) return 0;
    std::lock_guard<std::mutex> lock(o->marksLock);
    o->pollMarksLocked();
    const int count = static_cast<int>(o->runMarks.size() / o->markSize);
    if (count == 0 || o->runRate.load() <= 0.0) return 0;
    return tws_mark_info(o->runMarks.data() + (count - 1) * o->markSize,
                         static_cast<int>(o->runRate.load()), out);
}

int twi_last_ended(twi_output* o, double* out) {
    if (o == nullptr) return 0;
    std::lock_guard<std::mutex> lock(o->marksLock);
    o->pollMarksLocked();
    const int count = static_cast<int>(o->runMarks.size() / o->markSize);
    if (o->runRate.load() <= 0.0) return 0;
    for (int i = count - 1; i >= 0; --i) {
        if (tws_mark_info(o->runMarks.data() + i * o->markSize, static_cast<int>(o->runRate.load()),
                          out) && static_cast<int>(out[TW_POS_STATE]) == 2) {
            return 1;
        }
    }
    return 0;
}

double twi_run_rate(twi_output* o) { return o == nullptr ? 0.0 : o->runRate.load(); }
