#!/usr/bin/env bash
# Manual Capacitor APK build for Ma Motors (same pipeline as OfficeMate).
# Gradle daemon/worker loopback sockets do not work in this sandbox, so only
# :app:processDebugResources runs through Gradle; Java compilation, dexing,
# packaging, aligning and signing are done manually.
#
# Prerequisites:
#   - ~/workspace/android-tools/{jdk,sdk,gradle8}
#   - node_modules/@capacitor/{android,core} present (install --no-save;
#     Capacitor deps must NEVER be added to package.json — Cloudflare build)
#   - android/manual-build/debug.keystore (the app's own signing keystore;
#     reuse it for every release so updates install over the old version)
#   - python3 scripts/generate-icons.py has been run (launcher/splash PNGs)
set -euo pipefail
cd "$(dirname "$0")/.."
export JAVA_HOME="$HOME/workspace/android-tools/jdk"
export ANDROID_HOME="$HOME/workspace/android-tools/sdk"
export PATH="$JAVA_HOME/bin:$PATH"
BT="$ANDROID_HOME/build-tools/35.0.0"
ANDROID_JAR="$ANDROID_HOME/platforms/android-35/android.jar"
MB="android/manual-build"
mkdir -p "$MB"

if [ "${SKIP_GRADLE:-0}" != "1" ]; then
echo "== Gradle: processDebugResources (linked .ap_ + R.jar) =="
(cd android && GRADLE_OPTS="-Xms64m -Xmx1536m" \
  "$HOME/workspace/android-tools/gradle8/bin/gradle" \
  :app:processDebugResources --no-daemon \
  -Dorg.gradle.jvmargs="-Xms64m -Xmx1536m" --console=plain)
fi

AP=$(find android/app/build/intermediates/linked_resources_binary_format -name '*.ap_' | head -1)
RJAR=$(find android/app/build/intermediates/compile_and_runtime_not_namespaced_r_class_jar -name 'R.jar' | head -1)
echo "ap_=$AP"; echo "R.jar=$RJAR"
test -n "$AP" && test -n "$RJAR"

# Dependency jars: Gradle transforms (AAR classes.jar) + modules-2 JAR
# artifacts that d8 must also see (otherwise ~90 classes go missing).
TRANSFORMS=$(find "$HOME/.gradle/caches/8.11.1/transforms" -name 'classes.jar' | sort)
M2="$HOME/.gradle/caches/modules-2/files-2.1"
EXTRAS=$(ls \
  "$M2"/androidx.lifecycle/lifecycle-common/2.6.2/*/lifecycle-common-2.6.2.jar \
  "$M2"/org.jetbrains.kotlin/kotlin-stdlib/1.9.25/*/kotlin-stdlib-1.9.25.jar \
  "$M2"/org.jetbrains.kotlinx/kotlinx-coroutines-android/1.6.4/*/kotlinx-coroutines-android-1.6.4.jar \
  "$M2"/org.jetbrains.kotlinx/kotlinx-coroutines-core-jvm/1.6.4/*/kotlinx-coroutines-core-jvm-1.6.4.jar \
  "$M2"/androidx.collection/collection-jvm/1.4.2/*/collection-jvm-1.4.2.jar \
  "$M2"/androidx.annotation/annotation-jvm/1.8.1/*/annotation-jvm-1.8.1.jar \
  "$M2"/androidx.arch.core/core-common/2.2.0/*/core-common-2.2.0.jar \
  "$M2"/androidx.concurrent/concurrent-futures/1.1.0/*/concurrent-futures-1.1.0.jar \
  "$M2"/com.google.guava/listenablefuture/1.0/*/listenablefuture-1.0.jar \
  "$M2"/org.jetbrains/annotations/23.0.0/*/annotations-23.0.0.jar)
CP=$(echo "$ANDROID_JAR" "$RJAR" $TRANSFORMS $EXTRAS | tr ' ' ':')

echo "== javac: Capacitor sources =="
find node_modules/@capacitor/android/capacitor/src/main/java -name '*.java' > "$MB/cap-sources.txt"
rm -rf "$MB/classes-cap" "$MB/classes-app"; mkdir -p "$MB/classes-cap" "$MB/classes-app"
javac -encoding UTF-8 -source 17 -target 17 -cp "$CP" -d "$MB/classes-cap" @"$MB/cap-sources.txt"
(cd "$MB/classes-cap" && jar cf ../cap.jar .)

echo "== javac: app sources =="
javac -encoding UTF-8 -source 17 -target 17 -cp "$CP:$MB/cap.jar" -d "$MB/classes-app" \
  android/app/src/main/java/baf/mamotors/app/MainActivity.java \
  android/app/src/main/java/baf/mamotors/app/UpdateReceiver.java
(cd "$MB/classes-app" && jar cf ../app.jar .)

echo "== d8 =="
rm -rf "$MB/dex"; mkdir -p "$MB/dex"
# shellcheck disable=SC2086
"$BT/d8" --min-api 23 --lib "$ANDROID_JAR" --output "$MB/dex" \
  "$MB/app.jar" "$MB/cap.jar" "$RJAR" $TRANSFORMS $EXTRAS

echo "== stage + package FROM the linked .ap_ (resources.arsc stays Stored) =="
rm -rf "$MB/stage"; mkdir -p "$MB/stage"
cp "$AP" "$MB/base.apk"
cp "$MB/dex/classes.dex" "$MB/stage/classes.dex"
mkdir -p "$MB/stage/assets/public"
cp android/app/src/main/assets/capacitor.config.json "$MB/stage/assets/"
cp android/app/src/main/assets/capacitor.plugins.json "$MB/stage/assets/"
cp node_modules/@capacitor/android/capacitor/src/main/assets/native-bridge.js "$MB/stage/assets/"
cp android/app/src/main/assets/public/index.html "$MB/stage/assets/public/"
cp "$MB/base.apk" "$MB/unsigned.apk"
(cd "$MB/stage" && zip -q -r ../unsigned.apk classes.dex assets)

echo "== zipalign + sign (own keystore, reuse for every release) =="
"$BT/zipalign" -f 4 "$MB/unsigned.apk" "$MB/aligned.apk"
"$BT/apksigner" sign --ks "$MB/debug.keystore" --ks-pass pass:android \
  --key-pass pass:android --out "$MB/MaMotors.apk" "$MB/aligned.apk"
"$BT/apksigner" verify --verbose "$MB/MaMotors.apk" | head -5
"$BT/aapt2" dump badging "$MB/MaMotors.apk" | head -8
python3 - "$MB/MaMotors.apk" <<'PY'
import zipfile, sys
z = zipfile.ZipFile(sys.argv[1])
arsc = [i for i in z.infolist() if i.filename == 'resources.arsc'][0]
print('resources.arsc compress_type:', arsc.compress_type, '(0=Stored OK)')
assert arsc.compress_type == 0
print('entries:', len(z.infolist()))
PY
md5sum "$MB/MaMotors.apk"; ls -l "$MB/MaMotors.apk"
echo "APK OK: $MB/MaMotors.apk"
