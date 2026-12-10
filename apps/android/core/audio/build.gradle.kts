// :core:audio: the output (Oboe, ADR-0024), the frame being heard, audio focus, the playback
// service, and the JNI bridge to tickwave over the C functions of apps/shared/tickwave-c
// (ENGINE §2, §6, §10; ADR-0046).
plugins {
    alias(libs.plugins.android.library)
}

// tickwave is its own repository, beside apps/ (ADR-0046).
val tickwaveDir = rootDir.resolve("../../tickwave").canonicalFile
val tickwaveCDir = rootDir.resolve("../shared/tickwave-c").canonicalFile

android {
    namespace = "uk.coko.forge.metronomy.audio"
    compileSdk {
        version = release(36) {
            minorApiLevel = 1
        }
    }
    ndkVersion = "28.2.13676358"
    defaultConfig {
        minSdk = 26
        externalNativeBuild {
            cmake {
                arguments += listOf(
                    "-DTICKWAVE_DIR=${tickwaveDir.path}",
                    "-DTICKWAVE_C_DIR=${tickwaveCDir.path}",
                    "-DANDROID_STL=c++_shared",
                )
                cppFlags += listOf("-std=c++20")
                // Only the app's library: never tickwave's tests or its CLI.
                targets += listOf("metronomy_audio")
            }
        }
        ndk {
            abiFilters += listOf("arm64-v8a", "armeabi-v7a", "x86_64")
        }
        consumerProguardFiles("consumer-rules.pro")
    }
    externalNativeBuild {
        cmake {
            path = file("src/main/cpp/CMakeLists.txt")
            version = "3.22.1"
        }
    }
    buildFeatures {
        prefab = true
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    api(project(":core:model"))
    implementation(libs.androidx.core.ktx)
    implementation(libs.oboe)
    implementation(libs.kotlinx.coroutines.android)
}
