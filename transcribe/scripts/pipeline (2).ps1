param([Parameter(Mandatory=$true)][string]$Stage)
$ErrorActionPreference = 'Stop'
$root = (Get-Location).Path
function Log($m) { Write-Host "== $m" }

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
    Invoke-WebRequest -UseBasicParsing -Uri 'https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/ffmpeg-master-latest-win64-lgpl.zip' -OutFile ff.zip
    Expand-Archive ff.zip -DestinationPath ffx -Force
    $ff = Get-ChildItem ffx -Recurse -Filter ffmpeg.exe | Select-Object -First 1
    Copy-Item $ff.FullName out\engine\ffmpeg.exe
    Invoke-WebRequest -UseBasicParsing -Uri 'https://github.com/ggml-org/whisper.cpp/releases/download/b5907/whisper-bin-x64.zip' -OutFile wh.zip
    Expand-Archive wh.zip -DestinationPath whx -Force
    $wc = Get-ChildItem whx -Recurse -Filter whisper-cli.exe | Select-Object -First 1
    Copy-Item $wc.FullName out\engine\
    Get-ChildItem $wc.DirectoryName -Filter *.dll | Copy-Item -Destination out\engine\
    Get-ChildItem out\engine | Select-Object Name, Length
    New-Item -ItemType Directory -Force -Path media | Out-Null
    Invoke-WebRequest -UseBasicParsing -Uri 'https://raw.githubusercontent.com/ggml-org/whisper.cpp/master/samples/jfk.wav' -OutFile media\en.wav
    Invoke-WebRequest -UseBasicParsing -Uri 'https://upload.wikimedia.org/wikipedia/commons/3/34/2021_FIFA_Arab_Cup-ar.ogg' -OutFile media\ar.ogg
    & out\engine\ffmpeg.exe -y -v error -i media\ar.ogg -ar 16000 -ac 1 media\ar.wav
    Get-ChildItem media | Select-Object Name, Length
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

  'report' {
    Log 'report'
    New-Item -ItemType Directory -Force -Path transcribe | Out-Null
    $l = @()
    $l += 'Transcribe build report'
    $l += "run: $env:GITHUB_SERVER_URL/$env:GITHUB_REPOSITORY/actions/runs/$env:GITHUB_RUN_ID"
    $l += "commit: $env:GITHUB_SHA"
    $l += "date_utc: $((Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ'))"
    $setup = Get-ChildItem dist -Filter 'TranscribeSetup.exe' -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($setup) {
      $l += "installer: $($setup.Name)"
      $l += "installer_bytes: $($setup.Length)"
      $l += "installer_sha256: $((Get-FileHash $setup.FullName -Algorithm SHA256).Hash.ToLower())"
    } else { $l += 'installer: MISSING' }
    if (Test-Path out\Transcribe.exe) { $l += "exe_sha256: $((Get-FileHash out\Transcribe.exe -Algorithm SHA256).Hash.ToLower())" }
    if (Test-Path dist\iscc.log) { $l += 'iscc_tail:'; $l += (Get-Content dist\iscc.log -Tail 30) }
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

  default { throw "unknown stage $Stage" }
}
