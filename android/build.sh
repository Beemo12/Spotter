#!/usr/bin/env bash
# Builds android/build/Spotter.apk from the app in app/ (bundled by tools/build.py), without Gradle.
#
# Needs: Java 17 (javac), python3, and the Android build tools.
#   - With an Android SDK: set ANDROID_HOME (GitHub's Ubuntu runners already have it).
#   - On Ubuntu without an SDK: sudo apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23
#
# Signing (needed so updates install over the app on your phone):
#   SPOTTER_KEYSTORE=/path/to/spotter-signing-key.jks
#   SPOTTER_KEYSTORE_PASSWORD=your-password
#   SPOTTER_KEY_ALIAS=spotter            (optional, this is the default)
# Without a keystore the APK is signed with a throwaway debug key. It installs fine,
# but can't update an app that was signed with your real key.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=android/build
rm -rf "$OUT" && mkdir -p "$OUT/obj" "$OUT/assets"

SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
if [ -n "$SDK" ] && [ -d "$SDK/build-tools" ]; then
  BT=$(ls -d "$SDK"/build-tools/* | sort -V | tail -1)
  PLAT="$SDK/platforms/android-34"; [ -d "$PLAT" ] || PLAT=$(ls -d "$SDK"/platforms/android-[0-9]* | sort -V | tail -1)
  JAR="$PLAT/android.jar"
  AAPT="$BT/aapt"; ZIPALIGN="$BT/zipalign"; APKSIGNER="$BT/apksigner"; D8="$BT/d8"
else
  JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
  AAPT=aapt; ZIPALIGN=zipalign; APKSIGNER=apksigner; D8=""
fi
echo "Using android.jar: $JAR"

echo "1/5 Web app"
python3 tools/build.py
python3 tools/platform_patch.py android "$OUT/assets/index.html"
cp android/assets/zxing.min.js "$OUT/assets/"
cp -r app/img "$OUT/assets/img"

echo "2/5 Java"
rm -rf "$OUT/obj"; mkdir -p "$OUT/obj"
# stop on a compile error instead of packing old classes
if ! javac -nowarn --release 8 -Xlint:none -classpath "$JAR" -d "$OUT/obj" android/src/app/spotter/gym/*.java 2> "$OUT/javac.log"; then grep -v "^warning\|^Picked up" "$OUT/javac.log"; echo "Java compile failed"; exit 1; fi
ls "$OUT"/obj/app/spotter/gym/MainActivity.class >/dev/null

echo "3/5 Dex"
if [ -n "$D8" ] && [ -x "$D8" ]; then
  "$D8" --min-api 24 --lib "$JAR" --output "$OUT" $(find "$OUT/obj" -name '*.class')
else
  dalvik-exchange --dex --output="$OUT/classes.dex" "$OUT/obj"
fi

echo "4/5 Package"
"$AAPT" package -f -M android/AndroidManifest.xml -S android/res -A "$OUT/assets" -I "$JAR" -F "$OUT/unsigned.apk"
(cd "$OUT" && "$AAPT" add unsigned.apk classes.dex >/dev/null)
"$ZIPALIGN" -f 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"

echo "5/5 Sign"
KS="${SPOTTER_KEYSTORE:-}"; PASS="${SPOTTER_KEYSTORE_PASSWORD:-}"; ALIAS="${SPOTTER_KEY_ALIAS:-spotter}"
if [ -z "$KS" ] || [ ! -f "$KS" ]; then
  echo "   No SPOTTER_KEYSTORE set: signing with a throwaway debug key."
  KS="$OUT/debug.jks"; PASS=android; ALIAS=debug
  keytool -genkeypair -keystore "$KS" -alias "$ALIAS" -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$PASS" -keypass "$PASS" -dname "CN=Spotter Debug" >/dev/null 2>&1
fi
"$APKSIGNER" sign --ks "$KS" --ks-pass "pass:$PASS" --ks-key-alias "$ALIAS" --out "$OUT/Spotter.apk" "$OUT/aligned.apk"
rm -f "$OUT/Spotter.apk.idsig"
"$APKSIGNER" verify "$OUT/Spotter.apk"
echo "Done: $OUT/Spotter.apk ($(du -k "$OUT/Spotter.apk" | cut -f1) KB)"
