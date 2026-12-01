#!/usr/bin/env bash
# "ProgressFlow v2": a second app that installs beside the original, for A/B testing.
# -> ~/Downloads/ProgressFlow/ProgressFlow-v2.apk
# Usage: scripts/build-apk-v2.sh [--install]
#
# The native project is generated per app ID, so the original one (apps/mobile/android) is set
# aside while v2 builds and is always put back, whether or not the build succeeds.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
source "$ROOT/scripts/android-env.sh"
cd "$ROOT" && npm run build:shared >/dev/null && npx patch-package >/dev/null
cd "$ROOT/apps/mobile"
export PF_VARIANT=v2

if [ -e android-v1 ]; then
  echo "apps/mobile/android-v1 exists: an earlier run stopped half way. Rename it back to android first." >&2
  exit 1
fi
restore() {
  cd "$ROOT/apps/mobile"
  if [ -d android-v1 ]; then
    if [ -d android ]; then rm -rf android-v2 && mv android android-v2; fi
    mv android-v1 android
  fi
}
trap restore EXIT
KEYSTORE=""
if [ -d android ]; then mv android android-v1; KEYSTORE="$PWD/android-v1/app/debug.keystore"; fi
if [ -d android-v2 ]; then mv android-v2 android; fi

if [ ! -d android ]; then
  cp package.json "${TMPDIR:-/tmp}/pf-package.json.bak"
  CI=1 EXPO_NO_TELEMETRY=1 npx expo prebuild --platform android --no-install
  cp "${TMPDIR:-/tmp}/pf-package.json.bak" package.json # prebuild rewrites the android/ios scripts
  # Same signing key as the original, so later updates install over v2 without losing its data.
  if [ -n "$KEYSTORE" ]; then cp "$KEYSTORE" android/app/debug.keystore; fi
fi
grep -q "applicationId 'in.ac.iith.des.progressflow.v2'" android/app/build.gradle || {
  echo "This native project is not v2's; refusing to build." >&2
  exit 1
}

# --no-daemon so the build sees PF_VARIANT (the app config is read again while bundling).
(cd android && NODE_ENV=production ./gradlew assembleRelease --no-daemon -PreactNativeArchitectures=arm64-v8a)
OUT="$HOME/Downloads/ProgressFlow"; mkdir -p "$OUT"
cp android/app/build/outputs/apk/release/app-release.apk "$OUT/ProgressFlow-v2.apk"
echo "APK: $OUT/ProgressFlow-v2.apk"
if [ "${1:-}" = "--install" ]; then adb install -r "$OUT/ProgressFlow-v2.apk"; fi
