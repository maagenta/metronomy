# The native part of :core:audio: tickwave and its C functions (apps/shared/tickwave-c, ADR-0046),
# the Oboe output (ENGINE §6, ADR-0024) and the JNI functions that pass Kotlin's values to them.
cmake_minimum_required(VERSION 3.22.1)
project(metronomy_audio LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

# The sound is prepared (pitch, lengths) when it changes, and rendered on the audio thread: both
# must be fast in a debug build too, so tickwave is always optimised.
add_compile_options(-O2)

# tickwave's own CMakeLists: only the libraries linked below are built, never its tests or its CLI.
add_subdirectory(${TICKWAVE_DIR} tickwave EXCLUDE_FROM_ALL)

find_package(oboe REQUIRED CONFIG)

add_library(metronomy_audio SHARED
    output.cpp
    jni.cpp
    ${TICKWAVE_C_DIR}/tickwave_c.cpp
    ${TICKWAVE_C_DIR}/tickwave_sync_c.cpp)
target_include_directories(metronomy_audio PRIVATE ${TICKWAVE_C_DIR})
target_link_libraries(metronomy_audio PRIVATE tickwave tickwave_ogg tickwave_sync oboe::oboe log)
target_compile_options(metronomy_audio PRIVATE -Wall -Wextra)
# 16 KB pages (Android 15 and later).
target_link_options(metronomy_audio PRIVATE "-Wl,-z,max-page-size=16384")
