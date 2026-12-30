param([Parameter(Mandatory=$true)][string]$Stage)
$ErrorActionPreference = 'Stop'
$root = (Get-Location).Path
function Log($m) { Write-Host "== $m" }
New-Item -ItemType Directory -Force -Path res | Out-Null

try {
switch ($Stage) {

  'toolchain' {
    Log 'toolchain'
    if (Test-Path 'C:\msys64\mingw64\bin\gcc.exe') {
      $gccDir = 'C:\msys64\mingw64\bin'
    } else {
      choco install mingw -y --no-progress
      $gccDir = 'C:\ProgramData\chocolatey\lib\mingw\tools\install\mingw64\bin'
    }
    $env:PATH = "$gccDir;$env:PATH"
    Add-Content -Path $env:GITHUB_PATH -Value $gccDir
    gcc --version
  }

  'key' {
    Log 'test license key'
    $rsa = [System.Security.Cryptography.RSA]::Create(2048)
    $p = $rsa.ExportParameters($false)
    $nhex = -join ($p.Modulus | ForEach-Object { $_.ToString('x2') })
    $hdr = "#pragma once`n#define PUBKEY_MODULUS_HEX `"$nhex`"`n#define PUBKEY_BITS 2048`n"
    Set-Content -Path transcribe\src\pubkey.h -Value $hdr -Encoding ascii
    New-Item -ItemType Directory -Force -Path res | Out-Null
    $payload = 'Test User|test@example.com|2026-12-30'
    $sig = $rsa.SignData([Text.Encoding]::UTF8.GetBytes($payload), [System.Security.Cryptography.HashAlgorithmName]::SHA256, [System.Security.Cryptography.RSASignaturePadding]::Pkcs1)
    $lic = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($payload)) + '.' + [Convert]::ToBase64String($sig)
    Set-Content -Path res\license-good.txt -Value $lic -NoNewline -Encoding ascii
    $bad = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes('Test User|test@example.com|2099-01-01')) + '.' + [Convert]::ToBase64String($sig)
    Set-Content -Path res\license-bad.txt -Value $bad -NoNewline -Encoding ascii
    "test key written, license chars=$($lic.Length)"
  }

  'ffmpeg' {
    Log 'ffmpeg minimal build (audio decode only)'
    $ver = '7.1.1'
    $tb = "ffbuild\ffmpeg-$ver.tar.xz"
    New-Item -ItemType Directory -Force -Path ffbuild | Out-Null
    if (-not (Test-Path $tb)) {
      Invoke-WebRequest -UseBasicParsing -Uri "https://ffmpeg.org/releases/ffmpeg-$ver.tar.xz" -OutFile $tb
    }
    "tarball bytes: $((Get-Item $tb).Length)"
    if (Test-Path ffbuild\src) { Remove-Item -Recurse -Force ffbuild\src }
    New-Item -ItemType Directory -Force -Path ffbuild\src | Out-Null
    tar -xf $tb -C ffbuild\src --strip-components=1
    if ($LASTEXITCODE -ne 0) { throw 'tar extract failed' }
    $bash = 'C:\msys64\usr\bin\bash.exe'
    if (-not (Test-Path $bash)) { throw 'msys2 bash not found' }
    $gccCmd = Get-Command gcc -ErrorAction SilentlyContinue
    if (-not $gccCmd) { throw 'gcc is not on PATH' }
    $env:GCC_DIR = (Split-Path -Parent $gccCmd.Source)
    "gcc dir: $env:GCC_DIR"
    $env:REPO_ROOT = $root
    $sh = @'
set -e
export PATH="$(cygpath -u "$GCC_DIR"):/usr/bin:/bin:/mingw64/bin:$PATH"
echo "gcc: $(which gcc)"; gcc --version | head -1
ROOT=$(cygpath -u "$REPO_ROOT")
cd "$ROOT/ffbuild/src"
./configure --arch=x86_64 --target-os=mingw32 \
  --disable-everything --disable-doc --disable-network --disable-autodetect \
  --disable-debug --disable-iconv --enable-small --disable-x86asm \
  --enable-ffmpeg --disable-ffplay --disable-ffprobe \
  --enable-protocol=file,pipe \
  --enable-demuxer=wav,w64,mp3,mov,matroska,avi,flac,ogg,aac,asf,aiff,caf,amr \
  --enable-decoder=pcm_s16le,pcm_s24le,pcm_s32le,pcm_u8,pcm_f32le,mp3,mp3float,aac,aac_latm,flac,vorbis,opus,wmav1,wmav2,alac,ac3,eac3,amr_nb,amr_wb,mp2 \
  --enable-parser=aac,aac_latm,flac,mpegaudio,opus,vorbis \
  --enable-encoder=pcm_s16le,aac \
  --enable-muxer=wav,ipod \
  --enable-filter=aresample,anull,aformat,atrim,volume \
  --extra-cflags="-Os" --extra-ldflags="-s"
make -j$(nproc)
'@
    Set-Content -Path ffbuild\build.sh -Value $sh -Encoding ascii -NoNewline
    $shPath = ($root -replace '\\','/') + '/ffbuild/build.sh'
    & $bash -lc "bash '$shPath'"

    if ($LASTEXITCODE -ne 0) { throw "ffmpeg build failed with exit $LASTEXITCODE" }
    $exe = 'ffbuild\src\ffmpeg.exe'
    if (-not (Test-Path $exe)) { throw 'ffmpeg.exe not produced' }
    New-Item -ItemType Directory -Force -Path out\engine | Out-Null
    Copy-Item $exe out\engine\ffmpeg.exe -Force
    $e = Get-Item out\engine\ffmpeg.exe
    "minimal ffmpeg bytes=$($e.Length)"
    & out\engine\ffmpeg.exe -hide_banner -version | Select-Object -First 3
    & out\engine\ffmpeg.exe -hide_banner -decoders 2>&1 | Select-String -Pattern 'mp3|aac|flac|vorbis|opus' | Select-Object -First 12
  }

  'exe' {
    Log 'build exe'
    New-Item -ItemType Directory -Force -Path out | Out-Null
    gcc -O2 -municode -mwindows -o out\Transcribe.exe `
      transcribe\src\main.c transcribe\src\ui.c transcribe\src\job.c transcribe\src\lic.c `
      transcribe\src\rsa.c transcribe\src\sha256.c `
      -lcomctl32 -lcomdlg32 -lshell32 -lole32 -luuid -ladvapi32 -lurlmon -static-libgcc
    if ($LASTEXITCODE -ne 0) { throw 'gcc failed' }
    $e = Get-Item out\Transcribe.exe
    "built Transcribe.exe bytes=$($e.Length)"
    (Get-FileHash out\Transcribe.exe -Algorithm SHA256).Hash
  }

  'engine' {
    Log 'engine'
    New-Item -ItemType Directory -Force -Path out\engine | Out-Null
    if (-not (Test-Path out\engine\ffmpeg.exe)) {
      Log 'building the minimal ffmpeg first'
      & pwsh -NoProfile -File $PSCommandPath -Stage ffmpeg
      if ($LASTEXITCODE -ne 0) { throw 'ffmpeg stage failed' }
    }
    if (-not (Test-Path out\engine\ffmpeg.exe)) { throw 'out\engine\ffmpeg.exe missing' }
    Invoke-WebRequest -UseBasicParsing -Uri 'https://github.com/ggml-org/whisper.cpp/releases/download/b5907/whisper-bin-x64.zip' -OutFile wh.zip
    Expand-Archive wh.zip -DestinationPath whx -Force
    $wc = Get-ChildItem whx -Recurse -Filter whisper-cli.exe | Select-Object -First 1
    Copy-Item $wc.FullName out\engine\
    Get-ChildItem $wc.DirectoryName -Filter *.dll | Copy-Item -Destination out\engine\
    New-Item -ItemType Directory -Force -Path media | Out-Null
    Invoke-WebRequest -UseBasicParsing -Uri 'https://raw.githubusercontent.com/ggml-org/whisper.cpp/master/samples/jfk.wav' -OutFile media\en.wav
    Invoke-WebRequest -UseBasicParsing -Uri 'https://upload.wikimedia.org/wikipedia/commons/3/34/2021_FIFA_Arab_Cup-ar.ogg' -OutFile media\ar.ogg
    & out\engine\ffmpeg.exe -y -v error -i media\ar.ogg -ar 16000 -ac 1 media\ar.wav
    if ($LASTEXITCODE -ne 0) { throw 'minimal ffmpeg could not decode the ogg test file' }
    Get-ChildItem media | Select-Object Name, Length
    $total = (Get-ChildItem out\engine -Recurse | Measure-Object Length -Sum).Sum
    "engine total bytes=$total"
  }

  'tests' {
    Log 'tests'
    & pwsh -NoProfile -File transcribe\scripts\run-tests.ps1
    if ($LASTEXITCODE -ne 0) { throw "run-tests failed with exit $LASTEXITCODE" }

    Log 'format coverage: m4a and mp3 with real files'
    New-Item -ItemType Directory -Force -Path res | Out-Null
    $lines = @()
    Set-Content -Path res\format.txt -Value 'format tests started' -Encoding utf8

    & out\engine\ffmpeg.exe -y -v error -i media\en.wav -c:a aac -b:a 64k media\en.m4a
    if ($LASTEXITCODE -ne 0) { throw 'could not build the m4a test file' }
    & out\engine\ffmpeg.exe -y -v error -i media\en.m4a -ar 16000 -ac 1 media\en-m4a.wav
    if ($LASTEXITCODE -ne 0) { throw 'm4a decode failed' }
    $lines += "format_m4a: m4a_bytes=$((Get-Item media\en.m4a).Length) decoded_wav_bytes=$((Get-Item media\en-m4a.wav).Length)"
    Add-Content -Path res\format.txt -Value $lines[-1]

    $mp3urls = @(
      'https://raw.githubusercontent.com/anars/blank-audio/master/5-seconds-of-silence.mp3',
      'https://raw.githubusercontent.com/anars/blank-audio/main/5-seconds-of-silence.mp3'
    )
    $got = $null
    foreach ($u in $mp3urls) {
      try {
        Invoke-WebRequest -UseBasicParsing -Uri $u -OutFile media\sample.mp3 -TimeoutSec 90
        if ((Get-Item media\sample.mp3).Length -gt 5000) { $got = $u; break }
      } catch { Write-Host "mp3 sample not reachable: $u" }
    }
    if ($got) {
      & out\engine\ffmpeg.exe -y -v error -i media\sample.mp3 -ar 16000 -ac 1 media\sample-mp3.wav
      if ($LASTEXITCODE -ne 0) { throw 'mp3 decode failed' }
      $lines += "format_mp3: url=$got mp3_bytes=$((Get-Item media\sample.mp3).Length) decoded_wav_bytes=$((Get-Item media\sample-mp3.wav).Length)"
      Add-Content -Path res\format.txt -Value $lines[-1]
    } else {
      $lines += 'format_mp3: skipped, sample not reachable'
      Add-Content -Path res\format.txt -Value $lines[-1]
    }

    $p = Start-Process -FilePath out\Transcribe.exe -ArgumentList '--selftest', 'media\en-m4a.wav', 'en', 'res', 'res\report-m4a.txt' -Wait -PassThru
    $lines += "selftest_m4a: exit=$($p.ExitCode)"
    Add-Content -Path res\format.txt -Value $lines[-1]
    if (Test-Path res\report-m4a.txt) { $lines += ((Get-Content res\report-m4a.txt) -join ' | ') }
    Set-Content -Path res\format.txt -Value $lines -Encoding utf8
    $lines | ForEach-Object { Write-Host $_ }
    if ($p.ExitCode -ne 0) { throw 'the file decoded from m4a could not be transcribed' }
  }

  'installer' {
    Log 'installer'
    Copy-Item transcribe\README.txt out\README.txt -Force
    New-Item -ItemType Directory -Force -Path dist | Out-Null
    $iscc = 'C:\Program Files (x86)\Inno Setup 6\ISCC.exe'
    if (-not (Test-Path $iscc)) { choco install innosetup -y --no-progress }
    if (-not (Test-Path $iscc)) {
      $found = Get-ChildItem 'C:\Program Files*' -Recurse -Filter ISCC.exe -ErrorAction SilentlyContinue | Select-Object -First 1
      if ($found) { $iscc = $found.FullName }
    }
    if (-not (Test-Path $iscc)) { throw 'ISCC.exe not found' }
    "ISCC version: $((Get-Item $iscc).VersionInfo.FileVersion)" | Tee-Object -FilePath dist\iscc.log
    & $iscc transcribe\installer\transcribe.iss 2>&1 | Tee-Object -FilePath dist\iscc.log -Append
    $code = $LASTEXITCODE
    Get-Content dist\iscc.log -Tail 40
    if ($code -ne 0) { throw "ISCC failed with exit $code" }
    Get-ChildItem dist | Select-Object Name, Length
  }

  'install' {
    Log 'install and verify'
    & pwsh -NoProfile -File transcribe\scripts\verify-install.ps1
    if ($LASTEXITCODE -ne 0) { throw "verify-install failed with exit $LASTEXITCODE" }
  }

  'publish' {
    Log 'publish to main'
    New-Item -ItemType Directory -Force -Path res | Out-Null
    $setup = Get-ChildItem dist -Filter 'TranscribeSetup.exe' -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $setup) { throw 'no installer to publish' }
    $sha = (Get-FileHash $setup.FullName -Algorithm SHA256).Hash.ToLower()
    $mb = [math]::Round($setup.Length / 1MB, 2)
    "installer $($setup.Length) bytes = $mb MB, sha256 $sha"
    if ($setup.Length -gt 25MB) { throw "installer is $mb MB, over the 25 MB limit - not publishing" }
    if (-not (Test-Path res\install.txt)) { throw 'no install check output - not publishing' }
    $ok = (Get-Content res\install.txt -Raw)
    if ($ok -notmatch 'installed window') { throw 'the install check did not pass - not publishing' }

    $en = (Get-Content transcribe\site-en.html -Raw).Replace('__SIZE_MB__', "$mb").Replace('__SHA__', $sha)
    $ar = (Get-Content transcribe\site-ar.html -Raw).Replace('__SIZE_MB__', "$mb").Replace('__SHA__', $sha)

    git fetch origin main
    if (Test-Path ..\mainwt) { git worktree remove --force ..\mainwt 2>$null }
    git worktree add --force ..\mainwt origin/main
    $dst = '..\mainwt\transcribe'
    New-Item -ItemType Directory -Force -Path $dst | Out-Null
    New-Item -ItemType Directory -Force -Path "$dst\ar" | Out-Null
    Set-Content -Path "$dst\index.html" -Value $en -Encoding utf8 -NoNewline
    Set-Content -Path "$dst\ar\index.html" -Value $ar -Encoding utf8 -NoNewline
    Copy-Item $setup.FullName "$dst\TranscribeSetup.exe" -Force
    if (Test-Path shots\ui-english.png) { Copy-Item shots\ui-english.png "$dst\ui-english.png" -Force }
    if (Test-Path shots\ui-arabic.png) { Copy-Item shots\ui-arabic.png "$dst\ui-arabic.png" -Force }
    Push-Location ..\mainwt
    git config user.name 'build bot'
    git config user.email 'actions@users.noreply.github.com'
    git add -A transcribe
    git diff --cached --stat
    if (git diff --cached --quiet) {
      Write-Host 'nothing new to publish'
      Pop-Location
      Set-Content -Path res\publish.txt -Value "publish: nothing new ($mb MB, sha256 $sha)" -Encoding utf8
      return
    }
    git commit -m "publish Transcribe installer ($mb MB)"
    git push origin HEAD:main
    $code = $LASTEXITCODE
    Pop-Location
    if ($code -ne 0) { throw "push to main failed with exit $code" }
    $line = "publish: main updated | transcribe/TranscribeSetup.exe | bytes=$($setup.Length) | mb=$mb | sha256=$sha"
    Write-Host $line
    Set-Content -Path res\publish.txt -Value $line -Encoding utf8
  }

  'report' {
    Log 'report'
    New-Item -ItemType Directory -Force -Path transcribe | Out-Null
    $l = @()
    $l += 'Transcribe build report'
    $l += "run: $env:GITHUB_SERVER_URL/$env:GITHUB_REPOSITORY/actions/runs/$env:GITHUB_RUN_ID"
    $l += "commit: $env:GITHUB_SHA"
    $l += "date_utc: $((Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ'))"
    if (Test-Path out\engine\ffmpeg.exe) { $l += "ffmpeg_bytes: $((Get-Item out\engine\ffmpeg.exe).Length)" }
    if (Test-Path out\engine) { $l += "engine_total_bytes: $(((Get-ChildItem out\engine -Recurse | Measure-Object Length -Sum).Sum))" }
    $setup = Get-ChildItem dist -Filter 'TranscribeSetup.exe' -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($setup) {
      $l += "installer: $($setup.Name)"
      $l += "installer_bytes: $($setup.Length)"
      $l += "installer_sha256: $((Get-FileHash $setup.FullName -Algorithm SHA256).Hash.ToLower())"
    } else { $l += 'installer: MISSING' }
    if (Test-Path out\Transcribe.exe) { $l += "exe_sha256: $((Get-FileHash out\Transcribe.exe -Algorithm SHA256).Hash.ToLower())" }
    if (Test-Path dist\iscc.log) { $l += 'iscc_tail:'; $l += (Get-Content dist\iscc.log -Tail 12) }
    Get-ChildItem res -Filter 'error-*.txt' -ErrorAction SilentlyContinue | ForEach-Object {
      $l += "stage_error_file: $($_.Name)"
      $l += (Get-Content $_.FullName)
    }
    if (Test-Path res\format.txt) { $l += (Get-Content res\format.txt) }
    if (Test-Path res\pipeline-failed.txt) {
      $l += (Get-Content res\pipeline-failed.txt)
      $fs = ((Get-Content res\pipeline-failed.txt) -join ' ') -replace '^pipeline_failed: ', '' -replace ' \(exit.*$', ''
      $lg = "res\stage-$fs.log"
      if (Test-Path $lg) { $l += "stage_log_tail ($fs):"; $l += (Get-Content $lg -Tail 40) }
    }
    if (Test-Path res\publish.txt) { $l += ((Get-Content res\publish.txt) -join ' ') }
    if (Test-Path res\install.txt) { $l += 'install_check: ' + ((Get-Content res\install.txt) -join ' | ') }
    if (Test-Path res\report-en.txt) { $l += 'selftest_en: ' + ((Get-Content res\report-en.txt) -join ' | ') }
    if (Test-Path res\report-ar.txt) { $l += 'selftest_ar: ' + ((Get-Content res\report-ar.txt) -join ' | ') }
    Set-Content -Path transcribe\build-report.txt -Value $l -Encoding utf8
    Get-Content transcribe\build-report.txt
    if (Test-Path shots\ui-english.png) { Copy-Item shots\ui-english.png transcribe\ui-english.png -Force }
    if (Test-Path shots\ui-arabic.png) { Copy-Item shots\ui-arabic.png transcribe\ui-arabic.png -Force }
    git config user.name 'build bot'
    git config user.email 'actions@users.noreply.github.com'
    $add = @('transcribe/build-report.txt')
    if (Test-Path transcribe\ui-english.png) { $add += 'transcribe/ui-english.png' }
    if (Test-Path transcribe\ui-arabic.png) { $add += 'transcribe/ui-arabic.png' }
    git add -f @add
    git diff --cached --stat
    if (-not (git diff --cached --quiet)) {
      git commit -m 'Transcribe build report and screenshots'
      $pushed = $false
      for ($i = 1; $i -le 4; $i++) {
        git pull --rebase --autostash
        git push
        if ($LASTEXITCODE -eq 0) { $pushed = $true; break }
        "push attempt $i failed, retrying" | Write-Host
        Start-Sleep -Seconds (5 * $i)
      }
      if (-not $pushed) {
        Write-Host 'REPORT PUSH FAILED'
        Get-Content transcribe\build-report.txt
        exit 1
      }
      git log --oneline -2
    } else {
      Write-Host 'report unchanged, nothing to commit'
    }
  }

  'pipeline' {
    Log 'pipeline: all stages'
    New-Item -ItemType Directory -Force -Path res | Out-Null
    $order = @('toolchain','key','ffmpeg','exe','engine','tests','installer','install','publish')
    $failed = $null
    $failedCode = 0
    foreach ($s in $order) {
      Write-Host "########## STAGE $s"
      $logFile = "res\stage-$s.log"
      if ($s -eq 'toolchain') {
        & pwsh -NoProfile -File $PSCommandPath -Stage toolchain *>&1 | Tee-Object -FilePath $logFile
        $gccDir = 'C:\msys64\mingw64\bin'
        if (-not (Test-Path "$gccDir\gcc.exe")) { $gccDir = 'C:\ProgramData\chocolatey\lib\mingw\tools\install\mingw64\bin' }
        $env:PATH = "$gccDir;$env:PATH"
      } elseif ($s -eq 'tests') {
        & pwsh -NoProfile -File transcribe\scripts\run-tests.ps1 *>&1 | Tee-Object -FilePath $logFile
      } elseif ($s -eq 'install') {
        & pwsh -NoProfile -File transcribe\scripts\verify-install.ps1 *>&1 | Tee-Object -FilePath $logFile
      } else {
        & pwsh -NoProfile -File $PSCommandPath -Stage $s *>&1 | Tee-Object -FilePath $logFile
      }
      if ($LASTEXITCODE -ne 0) {
        $failed = $s
        $failedCode = $LASTEXITCODE
        Write-Host "STAGE FAILED: $s (exit $failedCode)"
        break
      }
    }
    if ($failed) {
      $msg = "pipeline_failed: $failed (exit $failedCode)"
      Write-Host $msg
      Set-Content -Path res\pipeline-failed.txt -Value $msg -Encoding utf8
    }
    Write-Host '########## STAGE report'
    & pwsh -NoProfile -File $PSCommandPath -Stage report
    if ($failed) { exit 1 }
    Write-Host 'ALL STAGES OK'
  }

  default { throw "unknown stage $Stage" }
}
} catch {
  $msg = "STAGE $Stage FAILED: $($_.Exception.Message)"
  Write-Host $msg
  $lines = @($msg)
  if ($Stage -eq 'ffmpeg' -and (Test-Path 'ffbuild\src\ffbuild\config.log')) { $lines += 'config.log tail:'; $lines += (Get-Content 'ffbuild\src\ffbuild\config.log' -Tail 25) }
  Set-Content -Path "res\error-$Stage.txt" -Value $lines -Encoding utf8
  exit 1
}
