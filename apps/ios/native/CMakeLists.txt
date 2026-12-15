# The native part of the iOS app (ADR-0041 item 10): tickwave, tickwave_ogg, tickwave_sync and the C
# functions over them (apps/shared/tickwave-c, ADR-0046), with the RemoteIO output of
# apps/ios/native/output.cpp, in one static library. apps/ios/build-xcframework.sh builds it for
# the device and the simulator and packs it as Tickwave.xcframework.
#
#   cmake -S apps/ios/native -B build -DTICKWAVE_DIR=<repo>/tickwave \
#         -DTICKWAVE_C_DIR=<repo>/apps/shared/tickwave-c -DCMAKE_SYSTEM_NAME=iOS ...
cmake_minimum_required(VERSION 3.20)
project(metronomy_tickwave LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

# The sound is prepared (pitch, lengths) when it changes and rendered on the audio thread: both
# must be fast in a debug build too, so tickwave is always optimised.
add_compile_options(-O2)

set(TICKWAVE_DIR "${CMAKE_CURRENT_SOURCE_DIR}/../../../tickwave" CACHE PATH "The tickwave repository")
set(TICKWAVE_C_DIR "${CMAKE_CURRENT_SOURCE_DIR}/../../shared/tickwave-c" CACHE PATH "The C functions over tickwave")

# tickwave's own CMakeLists: only the libraries linked below are built, never its tests or its CLI.
add_subdirectory("${TICKWAVE_DIR}" tickwave EXCLUDE_FROM_ALL)

add_library(metronomy_tickwave STATIC
    output.cpp
    "${TICKWAVE_C_DIR}/tickwave_c.cpp"
    "${TICKWAVE_C_DIR}/tickwave_sync_c.cpp")
target_include_directories(metronomy_tickwave PRIVATE "${TICKWAVE_C_DIR}" "${CMAKE_CURRENT_SOURCE_DIR}")
target_link_libraries(metronomy_tickwave PRIVATE tickwave tickwave_ogg tickwave_sync)
target_compile_options(metronomy_tickwave PRIVATE -Wall -Wextra)
target_link_libraries(metronomy_tickwave PUBLIC
    "-framework AudioToolbox" "-framework CoreFoundation")
