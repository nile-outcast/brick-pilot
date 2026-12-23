#!/bin/sh
# Builds the release APK with the bundled JS and prints its path and size.
# Release is signed with the debug keystore configured in android/app/build.gradle.
set -eu

ROOT_DIR=$(cd "$(dirname "$0")/.." && pwd)
APK="$ROOT_DIR/android/app/build/outputs/apk/release/app-release.apk"

cd "$ROOT_DIR/android"
./gradlew assembleRelease --console=plain

if [ ! -f "$APK" ]; then
  echo "APK was not produced: $APK" >&2
  exit 1
fi

echo "APK is ready: $APK"
ls -lh "$APK"