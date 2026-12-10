// The JNI functions of :core:audio. Each only passes Kotlin's values to a tw_ function of
// apps/shared/tickwave-c, or to the output, and back, so every rule of the C functions is written
// once for the three apps (ADR-0046). They are NativeEngine's, in NativeEngine.kt.

#include <jni.h>

#include <climits>
#include <cstdint>
#include <string>
#include <vector>

#include "output.h"
#include "tickwave_c.h"

namespace {

struct Native {
    tw_metronome* m;
    Output* out;
};

Native* N(jlong h) { return reinterpret_cast<Native*>(h); }
tw_metronome* M(jlong h) { return N(h)->m; }
tw_sample* S(jlong s) { return reinterpret_cast<tw_sample*>(s); }

std::string text(JNIEnv* env, jstring s) {
    const char* chars = env->GetStringUTFChars(s, nullptr);
    std::string r(chars != nullptr ? chars : "");
    if (chars != nullptr) env->ReleaseStringUTFChars(s, chars);
    return r;
}

// The three roles of a SoundSet: three sample handles, and their pitch, gain and length.
struct Roles {
    tw_sample* s[3];
    double v[9];
};

Roles roles(JNIEnv* env, jlongArray samples, jdoubleArray values) {
    Roles r{};
    jlong h[3] = {0, 0, 0};
    env->GetLongArrayRegion(samples, 0, 3, h);
    env->GetDoubleArrayRegion(values, 0, 9, r.v);
    for (int i = 0; i < 3; ++i) r.s[i] = S(h[i]);
    return r;
}

jboolean fill(JNIEnv* env, jdoubleArray out, int ok, const double* values) {
    if (!ok) return JNI_FALSE;
    env->SetDoubleArrayRegion(out, 0, TW_POS_COUNT, values);
    return JNI_TRUE;
}

}  // namespace

#define FN(ret, name) extern "C" JNIEXPORT ret JNICALL Java_uk_coko_forge_metronomy_audio_NativeEngine_##name

// ---- The metronome ----

FN(jlong, create)(JNIEnv*, jclass) {
    tw_metronome* m = tw_create();
    if (m == nullptr) return 0;
    return reinterpret_cast<jlong>(new Native{m, new Output(m)});
}

FN(void, destroy)(JNIEnv*, jclass, jlong h) {
    Native* n = N(h);
    delete n->out;
    tw_destroy(n->m);
    delete n;
}

FN(jint, setTempo)(JNIEnv*, jclass, jlong h, jdouble micro) { return tw_set_tempo(M(h), micro); }
FN(jint, setTempoPercent)(JNIEnv*, jclass, jlong h, jint p) { return tw_set_tempo_percent(M(h), p); }

FN(jint, setPattern)(JNIEnv* env, jclass, jlong h, jstring pattern) {
    return tw_set_pattern(M(h), text(env, pattern).c_str());
}

FN(jint, setCountIn)(JNIEnv*, jclass, jlong h, jboolean on, jint unit, jint n) {
    return tw_set_count_in(M(h), on ? 1 : 0, unit, n);
}

FN(jint, setTimer)(JNIEnv*, jclass, jlong h, jboolean on, jint unit, jint bars, jint seconds) {
    return tw_set_timer(M(h), on ? 1 : 0, unit, bars, seconds);
}

// mute: enabled, regular on, play, mute, random bars on, %, over, random beats on, %, over.
FN(jint, setMute)(JNIEnv* env, jclass, jlong h, jintArray mute) {
    jint v[10];
    env->GetIntArrayRegion(mute, 0, 10, v);
    return tw_set_mute(M(h), v[0], v[1], v[2], v[3], v[4], v[5], v[6], v[7], v[8], v[9], 0, 0);
}

FN(jint, setTempoAt)(JNIEnv*, jclass, jlong h, jdouble micro, jdouble beat) {
    return tw_set_tempo_at(M(h), micro, beat);
}
FN(void, cancelTempoAt)(JNIEnv*, jclass, jlong h) { tw_cancel_tempo_at(M(h)); }
FN(jint, setMasterVolume)(JNIEnv*, jclass, jlong h, jint p) { return tw_set_master_volume(M(h), p); }
FN(jint, setMixerFader)(JNIEnv*, jclass, jlong h, jint type, jint p) {
    return tw_set_mixer_fader(M(h), type, p);
}

// preset: count-in on, unit, n, timer on, unit, bars, seconds, then the ten values of setMute.
FN(jint, startPreset)(JNIEnv* env, jclass, jlong h, jstring pattern, jdouble micro, jintArray values,
                      jint at) {
    jint v[17];
    env->GetIntArrayRegion(values, 0, 17, v);
    return tw_start_preset(M(h), text(env, pattern).c_str(), micro, v[0], v[1], v[2], v[3], v[4], v[5],
                           v[6], v[7], v[8], v[9], v[10], v[11], v[12], v[13], v[14], v[15], v[16], at);
}

FN(void, cancelPending)(JNIEnv*, jclass, jlong h) { tw_cancel_pending(M(h)); }

FN(void, pause)(JNIEnv*, jclass, jlong h) { tw_pause(M(h)); }
FN(void, resume)(JNIEnv*, jclass, jlong h) { tw_resume(M(h)); }
FN(jboolean, isRunning)(JNIEnv*, jclass, jlong h) { return tw_is_running(M(h)) ? JNI_TRUE : JNI_FALSE; }
FN(jboolean, isPaused)(JNIEnv*, jclass, jlong h) { return tw_is_paused(M(h)) ? JNI_TRUE : JNI_FALSE; }
FN(jboolean, isPreviewing)(JNIEnv*, jclass, jlong h) {
    return tw_is_previewing(M(h)) ? JNI_TRUE : JNI_FALSE;
}
FN(jdouble, getTempo)(JNIEnv*, jclass, jlong h) { return tw_get_tempo(M(h)); }

// ---- The output ----

FN(jint, openOutput)(JNIEnv*, jclass, jlong h, jint bursts, jint rate) { return N(h)->out->open(bursts, rate); }
FN(void, closeOutput)(JNIEnv*, jclass, jlong h) { N(h)->out->close(); }
FN(jboolean, isOutputOpen)(JNIEnv*, jclass, jlong h) { return N(h)->out->isOpen() ? JNI_TRUE : JNI_FALSE; }
FN(jint, outputRate)(JNIEnv*, jclass, jlong h) { return N(h)->out->rate(); }
FN(void, play)(JNIEnv*, jclass, jlong h) { N(h)->out->play(); }
FN(void, stop)(JNIEnv*, jclass, jlong h) { N(h)->out->stop(); }
FN(void, setPan)(JNIEnv*, jclass, jlong h, jfloat l, jfloat r) { N(h)->out->setPan(l, r); }
FN(jlong, frameHeard)(JNIEnv*, jclass, jlong h, jlong now) { return N(h)->out->frameHeard(now); }
FN(jint, runRate)(JNIEnv*, jclass, jlong h) { return N(h)->out->runRate(); }
FN(jint, underruns)(JNIEnv*, jclass, jlong h) { return N(h)->out->underruns(); }

FN(jboolean, position)(JNIEnv* env, jclass, jlong h, jlong frame, jdoubleArray out) {
    double v[TW_POS_COUNT];
    return fill(env, out, N(h)->out->position(frame, v), v);
}
FN(jboolean, newest)(JNIEnv* env, jclass, jlong h, jdoubleArray out) {
    double v[TW_POS_COUNT];
    return fill(env, out, N(h)->out->newest(v), v);
}
FN(jboolean, lastEnded)(JNIEnv* env, jclass, jlong h, jdoubleArray out) {
    double v[TW_POS_COUNT];
    return fill(env, out, N(h)->out->lastEnded(v), v);
}

// ---- Sounds ----

FN(jlong, sampleDecode)(JNIEnv* env, jclass, jbyteArray bytes) {
    const jsize size = env->GetArrayLength(bytes);
    std::vector<unsigned char> data(static_cast<size_t>(size));
    env->GetByteArrayRegion(bytes, 0, size, reinterpret_cast<jbyte*>(data.data()));
    return reinterpret_cast<jlong>(tw_sample_decode(data.data(), size));
}

FN(void, sampleRelease)(JNIEnv*, jclass, jlong s) { tw_sample_release(S(s)); }
FN(jint, sampleLength)(JNIEnv*, jclass, jlong s) { return tw_sample_length(S(s)); }
FN(jint, sampleRate)(JNIEnv*, jclass, jlong s) { return tw_sample_rate(S(s)); }
FN(void, sampleSetBase)(JNIEnv*, jclass, jlong s, jdouble hz) { tw_sample_set_base(S(s), hz); }

FN(jboolean, sampleDetect)(JNIEnv* env, jclass, jlong s, jdoubleArray out) {
    double v[2] = {0, 1};
    if (tw_sample_detect(S(s), &v[0], &v[1]) != TW_OK) return JNI_FALSE;
    env->SetDoubleArrayRegion(out, 0, 2, v);
    return JNI_TRUE;
}

FN(jint, setSoundSaved)(JNIEnv* env, jclass, jlong h, jint rate, jlongArray samples, jdoubleArray values,
                        jbyteArray saved) {
    const Roles r = roles(env, samples, values);
    std::vector<unsigned char> bytes;
    if (saved != nullptr) {
        const jsize size = env->GetArrayLength(saved);
        bytes.resize(static_cast<size_t>(size));
        env->GetByteArrayRegion(saved, 0, size, reinterpret_cast<jbyte*>(bytes.data()));
    }
    return tw_set_sound_saved(M(h), rate, r.s[0], r.v[0], r.v[1], r.v[2], r.s[1], r.v[3], r.v[4], r.v[5],
                              r.s[2], r.v[6], r.v[7], r.v[8], bytes.empty() ? nullptr : bytes.data(),
                              static_cast<int>(bytes.size()));
}

FN(jbyteArray, savePrepared)(JNIEnv* env, jclass, jlong h) {
    unsigned char* data = nullptr;
    const int size = tw_save_prepared(M(h), &data);
    if (size < 0 || data == nullptr) return nullptr;
    jbyteArray out = env->NewByteArray(size);
    if (out != nullptr) env->SetByteArrayRegion(out, 0, size, reinterpret_cast<const jbyte*>(data));
    tw_free(data);
    return out;
}

FN(jint, preview)(JNIEnv* env, jclass, jlong h, jint rate, jlongArray samples, jdoubleArray values, jint type) {
    const Roles r = roles(env, samples, values);
    return tw_preview(M(h), rate, r.s[0], r.v[0], r.v[1], r.v[2], r.s[1], r.v[3], r.v[4], r.v[5], r.s[2],
                      r.v[6], r.v[7], r.v[8], type);
}

FN(jint, previewSet)(JNIEnv* env, jclass, jlong h, jint rate, jlongArray samples, jdoubleArray values) {
    const Roles r = roles(env, samples, values);
    return tw_preview_set(M(h), rate, r.s[0], r.v[0], r.v[1], r.v[2], r.s[1], r.v[3], r.v[4], r.v[5], r.s[2],
                          r.v[6], r.v[7], r.v[8]);
}
