#!/usr/bin/env bash
# يبني ملف APK لتطبيق المصحف: صفحات المصحف والتلاوة جوّه التطبيق.
# يشتغل على أي جهاز فيه Android SDK (build-tools + platform)،
# وكمان على GitHub Actions اللي بييجي فيه الـ SDK جاهز.
set -euo pipefail

SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-/tmp/asdk}}"
BT="$(ls -d "$SDK"/build-tools/*/ 2>/dev/null | sort -V | tail -1)"
PLAT="$(ls -d "$SDK"/platforms/android-*/ 2>/dev/null | sort -V | tail -1)"
if [ -z "$BT" ] || [ -z "$PLAT" ]; then
  echo "no Android build-tools or platform under $SDK" >&2
  exit 1
fi
BT="${BT%/}"; PLAT="${PLAT%/}"
JAR="$PLAT/android.jar"
echo "build-tools: $BT"
echo "platform:    $PLAT"

OUT=build
rm -rf "$OUT"
mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex"

"$BT/aapt2" compile --dir res -o "$OUT/res.zip"
"$BT/aapt2" link \
  -o "$OUT/base.apk" \
  -I "$JAR" \
  --manifest AndroidManifest.xml \
  -A assets \
  --java "$OUT/gen" \
  --min-sdk-version 21 \
  --target-sdk-version 34 \
  --version-code "${VERSION_CODE:-2}" --version-name "${VERSION_NAME:-1.1}" \
  "$OUT/res.zip"

javac -encoding UTF-8 -source 8 -target 8 -nowarn -bootclasspath "$JAR" -classpath "$JAR" \
  -d "$OUT/classes" $(find src "$OUT/gen" -name '*.java')

"$BT/d8" --lib "$JAR" --min-api 21 --output "$OUT/dex" $(find "$OUT/classes" -name '*.class')

( cd "$OUT/dex" && zip -q -X ../base.apk classes.dex )

"$BT/zipalign" -f 4 "$OUT/base.apk" "$OUT/aligned.apk"

if [ -n "${KEYSTORE:-}" ] && [ -f "${KEYSTORE}" ]; then
  "$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass "pass:${KS_PASS}" \
    --key-pass "pass:${KS_PASS}" --out quran.apk "$OUT/aligned.apk"
else
  cp "$OUT/aligned.apk" quran.apk
  echo "WARNING: no keystore, APK is unsigned"
fi

"$BT/apksigner" verify --print-certs quran.apk | head -5 || true
ls -l quran.apk
echo "OK"
