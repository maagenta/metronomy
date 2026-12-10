// The Oboe output (ENGINE §6, §7, §10). See output.h.

#include "output.h"

#include <android/log.h>

#include <algorithm>
#include <chrono>
#include <climits>
#include <cstring>
#include <ctime>
#include <thread>

namespace {

constexpr int kMaxMarks = 64;          // tickwave keeps as many (Metronome::kMaxMarks)
constexpr int kMonoFrames = 8192;      // more than any burst; a larger block is rendered in parts
constexpr const char* kTag = "metronomy-audio";

}  // namespace

Output::Output(tw_metronome* m) : m_(m), markSize_(tw_mark_size()) {
    mono_.assign(kMonoFrames, 0.0f);
    scratch_.assign(static_cast<size_t>(kMaxMarks * markSize_), 0);
}

Output::~Output() { close(); }

int Output::open(int bursts, int rate) {
    std::lock_guard<std::mutex> lock(streamLock_);
    wantOpen_.store(true);
    if (stream_) return rate_.load();
    return openLocked(bursts, rate);
}

int Output::openLocked(int bursts, int rate) {
    oboe::AudioStreamBuilder builder;
    builder.setDirection(oboe::Direction::Output)
        ->setPerformanceMode(oboe::PerformanceMode::LowLatency)
        ->setSharingMode(oboe::SharingMode::Exclusive)  // AAudio falls back to shared if refused
        ->setFormat(oboe::AudioFormat::Float)
        ->setChannelCount(oboe::ChannelCount::Stereo)
        ->setUsage(oboe::Usage::Media)
        ->setContentType(oboe::ContentType::Music)
        ->setDataCallback(this)
        ->setErrorCallback(this);
    // No rate: the device's own, the lowest latency. A stream reopened mid-run asks for the run's,
    // and Oboe converts, so tickwave's sounds and positions stay exact (ENGINE §10).
    if (rate > 0) {
        builder.setSampleRate(rate)->setSampleRateConversionQuality(
            oboe::SampleRateConversionQuality::Medium);
    }
    std::shared_ptr<oboe::AudioStream> stream;
    const oboe::Result opened = builder.openStream(stream);
    if (opened != oboe::Result::OK) {
        __android_log_print(ANDROID_LOG_WARN, kTag, "openStream: %s", oboe::convertToText(opened));
        return static_cast<int>(opened);
    }
    bursts_ = bursts;
    const int32_t burst = stream->getFramesPerBurst();
    const auto set = stream->setBufferSizeInFrames(bursts * burst);
    bufferFrames_.store(set ? set.value() : stream->getBufferSizeInFrames());
    written_.store(0);
    // A stream opened mid-run goes on from the frames tickwave has rendered (ENGINE §10).
    offset_.store(runFrames_.load());
    rate_.store(stream->getSampleRate());
    stream_ = stream;
    const oboe::Result started = stream->requestStart();
    if (started != oboe::Result::OK) {
        __android_log_print(ANDROID_LOG_WARN, kTag, "requestStart: %s", oboe::convertToText(started));
        stream->close();
        stream_.reset();
        return static_cast<int>(started);
    }
    return rate_.load();
}

void Output::close() {
    std::lock_guard<std::mutex> lock(streamLock_);
    wantOpen_.store(false);
    if (stream_) {
        stream_->stop();
        stream_->close();
        stream_.reset();
    }
    // A command the callback had no time to run is run here: nothing renders any more.
    runPending();
}

bool Output::isOpen() {
    std::lock_guard<std::mutex> lock(streamLock_);
    return stream_ != nullptr;
}

int Output::rate() { return rate_.load(); }

void Output::play() {
    {
        std::lock_guard<std::mutex> lock(marksLock_);
        // The marks tickwave holds now belong to the run before: the new run's come after them.
        const int n = tw_marks(m_, scratch_.data(), kMaxMarks);
        runMarks_.clear();
        if (n > 0) {
            lastSeen_.assign(scratch_.begin() + (n - 1) * markSize_, scratch_.begin() + n * markSize_);
        } else {
            lastSeen_.clear();
        }
    }
    runRate_.store(rate_.load());
    bool open;
    {
        std::lock_guard<std::mutex> lock(streamLock_);
        open = stream_ != nullptr;
        if (open) pending_.store(1);
    }
    if (open) {
        // The run has begun when this returns: what is set next, a step of the speed trainer, is
        // refused by an engine that is not running yet.
        waitPending();
    } else {
        tw_play(m_);
        runFrames_.store(0);
        offset_.store(0);
        hasRun_.store(true);
    }
}

void Output::stop() {
    bool open;
    {
        std::lock_guard<std::mutex> lock(streamLock_);
        open = stream_ != nullptr;
        if (open) pending_.store(2);
    }
    if (open) {
        waitPending();
    } else {
        tw_stop(m_);
    }
}

void Output::waitPending() {
    using namespace std::chrono;
    const auto until = steady_clock::now() + milliseconds(400);
    while (pending_.load() != 0 && steady_clock::now() < until) {
        std::this_thread::sleep_for(milliseconds(1));
    }
    // The callback has stalled (a stream that died): nothing renders, so it is run here.
    runPending();
    // Or the callback is running it this moment: it is done in a few microseconds.
    while (pending_.load() < 0) std::this_thread::yield();
}

void Output::runPending() {
    // Whoever takes the command marks it as being run, and stores 0 only once it has run: who waits
    // for 0 finds the engine already playing or stopped.
    int p = pending_.load(std::memory_order_acquire);
    if (p <= 0 || !pending_.compare_exchange_strong(p, -p, std::memory_order_acq_rel)) return;
    if (p == 1) {
        tw_play(m_);
        runFrames_.store(0, std::memory_order_relaxed);
        hasRun_.store(true, std::memory_order_relaxed);
    } else {
        tw_stop(m_);
    }
    // A command given meanwhile (a stop while the play ran) stays, for the next callback.
    int running = -p;
    pending_.compare_exchange_strong(running, 0, std::memory_order_acq_rel);
}

void Output::setPan(float left, float right) {
    gainL_.store(left);
    gainR_.store(right);
}

int64_t Output::frameHeard(int64_t nowNanos) {
    if (!hasRun_.load()) return INT64_MIN;
    std::lock_guard<std::mutex> lock(streamLock_);
    if (!stream_) return INT64_MIN;
    const int64_t written = written_.load();
    int64_t presented;
    const auto ts = stream_->getTimestamp(CLOCK_MONOTONIC);
    if (ts) {
        const auto v = ts.value();
        const double rate = static_cast<double>(rate_.load());
        presented = v.position + static_cast<int64_t>(static_cast<double>(nowNanos - v.timestamp) * rate / 1e9);
    } else {
        // No timestamp (early after the start, OpenSL ES): the frames written less the buffer.
        presented = written - bufferFrames_.load();
    }
    presented = std::min(presented, written);
    return presented + offset_.load();
}

void Output::pollMarksLocked() {
    const int n = tw_marks(m_, scratch_.data(), kMaxMarks);
    if (n <= 0) return;
    const size_t size = static_cast<size_t>(markSize_);
    int from = 0;
    if (!lastSeen_.empty()) {
        from = -1;
        for (int i = n - 1; i >= 0; --i) {
            if (std::memcmp(scratch_.data() + i * size, lastSeen_.data(), size) == 0) {
                from = i + 1;
                break;
            }
        }
        if (from < 0) from = 0;
    }
    if (from < n) {
        runMarks_.insert(runMarks_.end(), scratch_.begin() + from * size, scratch_.begin() + n * size);
        const size_t most = kMaxMarks * size;
        if (runMarks_.size() > most) runMarks_.erase(runMarks_.begin(), runMarks_.end() - most);
    }
    lastSeen_.assign(scratch_.begin() + (n - 1) * size, scratch_.begin() + n * size);
}

int Output::position(int64_t frame, double* out) {
    std::lock_guard<std::mutex> lock(marksLock_);
    pollMarksLocked();
    const int count = static_cast<int>(runMarks_.size() / markSize_);
    if (count == 0 || runRate_.load() <= 0) return 0;
    return tws_position(runMarks_.data(), count, static_cast<double>(std::max<int64_t>(0, frame)),
                        runRate_.load(), out);
}

int Output::newest(double* out) {
    std::lock_guard<std::mutex> lock(marksLock_);
    pollMarksLocked();
    const int count = static_cast<int>(runMarks_.size() / markSize_);
    if (count == 0 || runRate_.load() <= 0) return 0;
    return tws_mark_info(runMarks_.data() + (count - 1) * markSize_, runRate_.load(), out);
}

int Output::lastEnded(double* out) {
    std::lock_guard<std::mutex> lock(marksLock_);
    pollMarksLocked();
    const int count = static_cast<int>(runMarks_.size() / markSize_);
    if (runRate_.load() <= 0) return 0;
    for (int i = count - 1; i >= 0; --i) {
        if (tws_mark_info(runMarks_.data() + i * markSize_, runRate_.load(), out) &&
            static_cast<int>(out[TW_POS_STATE]) == 2) {
            return 1;
        }
    }
    return 0;
}

int Output::underruns() {
    std::lock_guard<std::mutex> lock(streamLock_);
    if (!stream_ || !stream_->isXRunCountSupported()) return -1;
    const auto r = stream_->getXRunCount();
    return r ? r.value() : -1;
}

oboe::DataCallbackResult Output::onAudioReady(oboe::AudioStream* stream, void* data, int32_t frames) {
    runPending();
    const int64_t written = written_.load(std::memory_order_relaxed);
    offset_.store(runFrames_.load(std::memory_order_relaxed) - written, std::memory_order_release);

    auto* out = static_cast<float*>(data);
    const int channels = stream->getChannelCount();
    const float gl = gainL_.load(std::memory_order_relaxed);
    const float gr = gainR_.load(std::memory_order_relaxed);
    int32_t done = 0;
    while (done < frames) {
        const int32_t n = std::min<int32_t>(frames - done, kMonoFrames);
        tw_render(m_, mono_.data(), n);  // tickwave, R2: never waits
        if (channels == 2) {
            for (int32_t i = 0; i < n; ++i) {
                out[2 * (done + i)] = mono_[i] * gl;
                out[2 * (done + i) + 1] = mono_[i] * gr;
            }
        } else {
            for (int32_t i = 0; i < n; ++i) {
                for (int c = 0; c < channels; ++c) out[channels * (done + i) + c] = c == 0 ? mono_[i] : 0.0f;
            }
        }
        done += n;
    }
    written_.store(written + frames, std::memory_order_release);
    runFrames_.fetch_add(frames, std::memory_order_relaxed);
    return oboe::DataCallbackResult::Continue;
}

void Output::onErrorAfterClose(oboe::AudioStream* stream, oboe::Result error) {
    __android_log_print(ANDROID_LOG_INFO, kTag, "stream closed: %s", oboe::convertToText(error));
    // A change of device (headphones out, a Bluetooth device in) disconnects the stream: a new one
    // is opened and the run goes on, at the run's rate (ENGINE §10). Stopped, the next start opens
    // at the new device's own rate.
    std::thread([this, stream] {
        std::lock_guard<std::mutex> lock(streamLock_);
        if (stream_.get() != stream) return;
        stream_.reset();
        if (!wantOpen_.load()) return;
        if (tw_is_running(m_)) {
            openLocked(bursts_, runRate_.load());
        }
    }).detach();
}
