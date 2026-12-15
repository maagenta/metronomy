#!/bin/bash
# Builds Tickwave.xcframework for iOS (ADR-0041 item 10): tickwave, tickwave_ogg, tickwave_sync, the
# C functions over them and the RemoteIO output, as one static library for the device (arm64) and
# one for the simulator (arm64 and x86_64).
#
#   apps/ios/build-xcframework.sh
#
# It writes apps/ios/Tickwave.xcframework, which the Xcode project links and which is not
# committed: run this once after a fresh checkout, and again when tickwave changes.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TW="$ROOT/tickwave"
BRIDGE="$ROOT/apps/shared/tickwave-c"
NATIVE="$ROOT/apps/ios/native"
WORK="$ROOT/apps/ios/.build-xcframework"
OUT="$ROOT/apps/ios/Tickwave.xcframework"
DEPLOYMENT=17.0

rm -rf "$WORK" "$OUT"
mkdir -p "$WORK/headers"

# The public headers: what Swift imports.
cp "$BRIDGE/tickwave_c.h" "$NATIVE/twi_output.h" "$WORK/headers/"
cat > "$WORK/headers/module.modulemap" <<'MODULE'
module Tickwave {
    header "tickwave_c.h"
    header "twi_output.h"
    export *
}
MODULE

SOURCES=(
  "$TW/src/ClickLibrary.cpp" "$TW/src/FitLength.cpp" "$TW/src/Metronome.cpp" "$TW/src/Pattern.cpp"
  "$TW/src/PitchDetect.cpp" "$TW/src/PitchShift.cpp" "$TW/src/Resample.cpp" "$TW/src/SoundSet.cpp"
  "$TW/src/OggDecoder.cpp" "$TW/src/Sync.cpp"
  "$BRIDGE/tickwave_c.cpp" "$BRIDGE/tickwave_sync_c.cpp"
  "$NATIVE/output.cpp"
)
INCLUDES=(-I"$TW/include" -I"$TW/src" -I"$BRIDGE" -I"$NATIVE"
          -isystem "$TW/third_party/signalsmith" -isystem "$TW/third_party/stb_vorbis")
VORBIS_DEFS=(-DSTB_VORBIS_NO_STDIO -DSTB_VORBIS_NO_PUSHDATA_API -DSTB_VORBIS_NO_INTEGER_CONVERSION)

# slice <dir> <sdk> <target>...
slice() {
  local dir="$1" sdk="$2"; shift 2
  mkdir -p "$dir"
  for target in "$@"; do
    local tag="${target%%-*}"
    for src in "${SOURCES[@]}"; do
      xcrun --sdk "$sdk" clang++ -std=c++20 -O2 -fvisibility=hidden -c "$src" \
        -o "$dir/$(basename "$src").$tag.o" -target "$target" \
        "${INCLUDES[@]}" "${VORBIS_DEFS[@]}"
    done
    # stb_vorbis: one translation unit, as C (tickwave's OggDecoder.cpp includes its declarations).
    xcrun --sdk "$sdk" clang -O2 -w -fvisibility=hidden -c "$TW/third_party/stb_vorbis/stb_vorbis.c" \
      -o "$dir/stb_vorbis.$tag.o" -target "$target" "${VORBIS_DEFS[@]}"
  done
  libtool -static -o "$dir/libmetronomy_tickwave.a" "$dir"/*.o 2>/dev/null
}

echo "tickwave: device arm64"
slice "$WORK/device" iphoneos "arm64-apple-ios$DEPLOYMENT"
echo "tickwave: simulator arm64, x86_64"
slice "$WORK/simulator" iphonesimulator \
  "arm64-apple-ios$DEPLOYMENT-simulator" "x86_64-apple-ios$DEPLOYMENT-simulator"

xcodebuild -create-xcframework \
  -library "$WORK/device/libmetronomy_tickwave.a" -headers "$WORK/headers" \
  -library "$WORK/simulator/libmetronomy_tickwave.a" -headers "$WORK/headers" \
  -output "$OUT" >/dev/null

rm -rf "$WORK"
echo "wrote $OUT"
