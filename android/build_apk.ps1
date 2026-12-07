# Build a debug APK from the WebView project without Gradle/AGP.
# Requires: JDK (11+), Android SDK build-tools + platform (configured via $env:ANDROID_SDK).
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$sdk  = if ($env:ANDROID_SDK) { $env:ANDROID_SDK } else { 'F:\AndroidTools\sdk' }
$bt   = Join-Path $sdk 'build-tools\33.0.2'
$platform = Join-Path $sdk 'platforms\android-33\android.jar'
$javaHome = $env:JAVA_HOME
if (-not $javaHome) { $javaHome = 'C:\Program Files\Java\jdk-11.0.12' }
$env:JAVA_HOME = $javaHome
$env:PATH = "$javaHome\bin;$bt;$env:PATH"

$app = Join-Path $root 'app'
$src = Join-Path $app 'src\main'
$out = Join-Path $root 'build\manual'
if (Test-Path $out) { Remove-Item -Recurse -Force $out }
New-Item -ItemType Directory -Force -Path (Join-Path $out 'compiled'), (Join-Path $out 'gen'), (Join-Path $out 'classes'), (Join-Path $out 'dex'), (Join-Path $out 'signed') | Out-Null

Write-Host '== aapt2 compile =='
& (Join-Path $bt 'aapt2.exe') compile --dir (Join-Path $src 'res') -o (Join-Path $out 'compiled\res.zip')

Write-Host '== aapt2 link =='
& (Join-Path $bt 'aapt2.exe') link -o (Join-Path $out 'app-unsigned.apk') `
    -I $platform `
    --manifest (Join-Path $src 'AndroidManifest.xml') `
    --java (Join-Path $out 'gen') `
    -A (Join-Path $src 'assets') `
    --min-sdk-version 26 --target-sdk-version 33 `
    --version-code 1 --version-name 1.0 `
    (Join-Path $out 'compiled\res.zip')

Write-Host '== javac =='
$classes = @(
    (Join-Path $out 'gen\com\hoshimioku\rwr\R.java'),
    (Join-Path $src 'java\com\hoshimioku\rwr\MainActivity.java')
)
& javac -source 11 -target 11 -encoding UTF-8 -classpath $platform -d (Join-Path $out 'classes') @classes
if ($LASTEXITCODE -ne 0) { throw 'javac failed' }

Write-Host '== d8 =='
$classFiles = Get-ChildItem (Join-Path $out 'classes') -Recurse -Filter *.class | ForEach-Object { $_.FullName }
& java -cp (Join-Path $bt 'lib\d8.jar') com.android.tools.r8.D8 --lib $platform --min-api 26 `
    --output (Join-Path $out 'dex') @classFiles
if ($LASTEXITCODE -ne 0) { throw 'd8 failed' }

Write-Host '== package classes.dex =='
$py = @'
import zipfile, sys, os
apk, dex = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(apk, "a", zipfile.ZIP_DEFLATED) as z:
    z.write(dex, "classes.dex")
print("dex added")
'@
$pyFile = Join-Path $out 'add_dex.py'
Set-Content -Path $pyFile -Value $py -Encoding UTF8
python $pyFile (Join-Path $out 'app-unsigned.apk') (Join-Path $out 'dex\classes.dex')

Write-Host '== zipalign =='
& (Join-Path $bt 'zipalign.exe') -f 4 (Join-Path $out 'app-unsigned.apk') (Join-Path $out 'app-aligned.apk')

Write-Host '== keystore + sign =='
$ks = Join-Path $out 'debug.keystore'
& keytool -genkeypair -keystore $ks -storepass android -alias androiddebugkey -keypass android `
    -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=Android Debug,O=Android,C=US' | Out-Null
& (Join-Path $bt 'apksigner.bat') sign --ks $ks --ks-pass pass:android --key-pass pass:android `
    --out (Join-Path $out 'signed\app-debug.apk') (Join-Path $out 'app-aligned.apk')
if ($LASTEXITCODE -ne 0) { throw 'apksigner failed' }

Write-Host '== verify =='
& (Join-Path $bt 'apksigner.bat') verify --print-certs (Join-Path $out 'signed\app-debug.apk') | Select-Object -First 4
& (Join-Path $bt 'aapt.exe') dump badging (Join-Path $out 'signed\app-debug.apk') | Select-Object -First 3

$final = Join-Path $root '..\dist\RWR-debug.apk'
New-Item -ItemType Directory -Force -Path (Split-Path -Parent $final) | Out-Null
Copy-Item (Join-Path $out 'signed\app-debug.apk') $final -Force
Write-Host "APK: $final ($((Get-Item $final).Length) bytes)"
