#!/usr/bin/env bash
# Updates the iPhone app with the current web app: builds it, patches it for iOS and copies the photos.
#   bash tools/ios_sync.sh
set -euo pipefail
cd "$(dirname "$0")/.."
python3 tools/build.py
python3 tools/platform_patch.py ios ios/Spotter/web/index.html
rm -rf ios/Spotter/web/img && cp -r app/img ios/Spotter/web/img && rm -f ios/Spotter/web/img/CREDITS.md
echo "iOS app files are up to date. Open ios/Spotter.xcodeproj in Xcode and press Run."
