#!/bin/bash
# Xcode Cloud runs this by itself after it clones this repository; its name and folder are Apple's.
# It brings what git ignores here and the app needs: tickwave, a repository of its own, and the
# Tickwave.xcframework built from it. It takes tickwave's main as it is on GitHub: push it first.
set -euo pipefail

cd "$(dirname "$0")/../../.."

if [ ! -d tickwave ]; then
  git clone --depth 1 https://github.com/maagenta/tickwave.git tickwave
fi
echo "tickwave at $(git -C tickwave rev-parse --short HEAD)"

apps/ios/build-xcframework.sh
