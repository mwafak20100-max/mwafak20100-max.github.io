# Installs the built Transcribe setup silently, checks the installed copy, runs it
# from Program Files (or the per-user programs folder), and screenshots the installed app.
# Expects: dist\TranscribeSetup.exe, media\en.wav

$ErrorActionPreference = 'Stop'
$root = (Get-Location).Path
$res = Join-Path $root 'res'
$shots = Join-Path $root 'shots'
New-Item -ItemType Directory -Force -Path $res, $shots | Out-Null
$log = Join-Path $res 'install.txt'
$fail = @()

$setup = Get-ChildItem (Join-Path $root 'dist') -Filter 'TranscribeSetup.exe' -Recurse | Select-Object -First 1
if (-not $setup) { Write-Error 'no installer in dist\' }

$p = Start-Process -FilePath $setup.FullName -ArgumentList '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART' -Wait -PassThru
"installer exit=$($p.ExitCode)" | Tee-Object -FilePath $log
if ($p.ExitCode -ne 0) { $fail += 'installer exit code' }

$dir = Join-Path $env:LOCALAPPDATA 'Programs\Transcribe'
$checks = @(
    @{ path = (Join-Path $dir 'Transcribe.exe'); name = 'exe' },
    @{ path = (Join-Path $dir 'engine\ffmpeg.exe'); name = 'ffmpeg' },
    @{ path = (Join-Path $dir 'engine\whisper-cli.exe'); name = 'whisper-cli' },
    @{ path = (Join-Path $dir 'unins000.exe'); name = 'uninstaller' },
    @{ path = (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Transcribe.lnk'); name = 'start-menu-shortcut' },
    @{ path = (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Transcribe\Transcribe.lnk'); name = 'start-menu-shortcut-group' }
)
$shortcutOk = $false
foreach ($c in $checks) {
    $ok = Test-Path $c.path
    "$($c.name)=$ok  $($c.path)" | Tee-Object -FilePath $log -Append
    if ($c.name -like 'start-menu-shortcut*') {
        if ($ok) { $shortcutOk = $true }
    } elseif (-not $ok) { $fail += $c.name }
}
if (-not $shortcutOk) { $fail += 'start-menu-shortcut' }
"programs-dir listing:" | Tee-Object -FilePath $log -Append
Get-ChildItem (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs') -Recurse -Filter '*.lnk' -ErrorAction SilentlyContinue | ForEach-Object { "  $($_.FullName)" } | Tee-Object -FilePath $log -Append
"app-dir listing:" | Tee-Object -FilePath $log -Append
if (Test-Path $dir) { Get-ChildItem $dir -Recurse -ErrorAction SilentlyContinue | ForEach-Object { "  $($_.FullName) $($_.Length)" } | Tee-Object -FilePath $log -Append }

if ($fail.Count -eq 0) {
    $q = Start-Process -FilePath (Join-Path $dir 'Transcribe.exe') -ArgumentList '--selftest', 'media\en.wav', 'en', 'res', 'res\report-installed.txt' -Wait -PassThru
    "installed selftest exit=$($q.ExitCode)" | Tee-Object -FilePath $log -Append
    if ($q.ExitCode -ne 0) { $fail += 'installed selftest' }
    Get-Content (Join-Path $res 'report-installed.txt') -ErrorAction SilentlyContinue

    Add-Type -AssemblyName System.Drawing
    Add-Type @"
using System;
using System.Runtime.InteropServices;
public class WI { [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
public struct RECT { public int Left, Top, Right, Bottom; } }
"@
    $proc = Start-Process -FilePath (Join-Path $dir 'Transcribe.exe') -PassThru
    $deadline = (Get-Date).AddSeconds(45)
    while (-not $proc.HasExited -and $proc.MainWindowHandle -eq 0 -and (Get-Date) -lt $deadline) {
        Start-Sleep -Milliseconds 400
        $proc.Refresh()
    }
    if ($proc.HasExited) {
        "installed app exited before showing a window, code $($proc.ExitCode)" | Tee-Object -FilePath $log -Append
        $fail += 'installed app window'
    } else {
        Start-Sleep -Seconds 3
        $proc.Refresh()
        $r = New-Object WI+RECT
        [void][WI]::GetWindowRect($proc.MainWindowHandle, [ref]$r)
        $w = $r.Right - $r.Left
        $h = $r.Bottom - $r.Top
        if ($w -lt 200 -or $h -lt 200) {
            "installed window too small: $w x $h" | Tee-Object -FilePath $log -Append
            $fail += 'installed window size'
        } else {
            $bmp = New-Object System.Drawing.Bitmap $w, $h
            $g = [System.Drawing.Graphics]::FromImage($bmp)
            $g.CopyFromScreen($r.Left, $r.Top, 0, 0, $bmp.Size)
            $bmp.Save((Join-Path $shots 'installed-app.png'), [System.Drawing.Imaging.ImageFormat]::Png)
            $g.Dispose(); $bmp.Dispose()
            "installed window $w x $h saved shots\installed-app.png" | Tee-Object -FilePath $log -Append
        }
        Stop-Process -Id $proc.Id -Force
    }
}

Write-Host "== install summary"
if ($fail.Count -gt 0) { Write-Host ("FAILED: " + ($fail -join ', ')); exit 1 }
Write-Host "INSTALL OK: silent install, files, shortcut, installed selftest and installed window"
exit 0
