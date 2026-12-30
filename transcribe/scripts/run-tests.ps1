# Transcribe test on a real Windows machine.
# Expects: out\Transcribe.exe, out\engine\ffmpeg.exe, media\en.wav, media\ar.wav
# Writes:  res\report-en.txt, res\report-ar.txt, res\exit.txt, shots\ui-english.png, shots\ui-arabic.png
# Exits 0 only if both headless runs succeed and both screenshots exist.

$ErrorActionPreference = 'Stop'
$root = (Get-Location).Path
$exe = Join-Path $root 'out\Transcribe.exe'
$res = Join-Path $root 'res'
$shots = Join-Path $root 'shots'
New-Item -ItemType Directory -Force -Path $res, $shots | Out-Null
$fail = @()

if (-not (Test-Path $exe)) { Write-Error "missing $exe" }

Write-Host "== headless self test (English)"
$p = Start-Process -FilePath $exe -ArgumentList '--selftest', 'media\en.wav', 'en', 'res', 'res\report-en.txt' -Wait -PassThru
"en exit=$($p.ExitCode)" | Tee-Object -FilePath (Join-Path $res 'exit.txt')
if ($p.ExitCode -ne 0) { $fail += 'english selftest' }

Write-Host "== headless self test (Arabic)"
$q = Start-Process -FilePath $exe -ArgumentList '--selftest', 'media\ar.wav', 'ar', 'res', 'res\report-ar.txt' -Wait -PassThru
"ar exit=$($q.ExitCode)" | Tee-Object -FilePath (Join-Path $res 'exit.txt') -Append
if ($q.ExitCode -ne 0) { $fail += 'arabic selftest' }

Get-Content (Join-Path $res 'report-en.txt') -ErrorAction SilentlyContinue
Get-Content (Join-Path $res 'report-ar.txt') -ErrorAction SilentlyContinue

Write-Host "== license checks (key generated in the workflow)"
$l1 = Start-Process -FilePath $exe -ArgumentList '--checklicense', 'res\license-good.txt' -Wait -PassThru
"license-good exit=$($l1.ExitCode)" | Tee-Object -FilePath (Join-Path $res 'exit.txt') -Append
if ($l1.ExitCode -ne 0) { $fail += 'valid license rejected' }
$l2 = Start-Process -FilePath $exe -ArgumentList '--checklicense', 'res\license-bad.txt' -Wait -PassThru
"license-bad exit=$($l2.ExitCode)" | Tee-Object -FilePath (Join-Path $res 'exit.txt') -Append
if ($l2.ExitCode -eq 0) { $fail += 'tampered license accepted' }

Write-Host "== GUI screenshots"
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class W { [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
public struct RECT { public int Left, Top, Right, Bottom; } }
"@

function Shot([string[]]$exeArgs, [string]$outFile) {
    $proc = Start-Process -FilePath $exe -ArgumentList $exeArgs -PassThru
    $deadline = (Get-Date).AddSeconds(45)
    while (-not $proc.HasExited -and $proc.MainWindowHandle -eq 0 -and (Get-Date) -lt $deadline) {
        Start-Sleep -Milliseconds 400
        $proc.Refresh()
    }
    if ($proc.HasExited) {
        Write-Host "exited before showing a window, code $($proc.ExitCode)"
        return $false
    }
    Start-Sleep -Seconds 3
    $proc.Refresh()
    $r = New-Object W+RECT
    [void][W]::GetWindowRect($proc.MainWindowHandle, [ref]$r)
    $w = $r.Right - $r.Left
    $h = $r.Bottom - $r.Top
    if ($w -lt 200 -or $h -lt 200) {
        Write-Host "window too small: $w x $h"
        Stop-Process -Id $proc.Id -Force
        return $false
    }
    $bmp = New-Object System.Drawing.Bitmap $w, $h
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.CopyFromScreen($r.Left, $r.Top, 0, 0, $bmp.Size)
    $bmp.Save((Join-Path $root $outFile), [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose()
    $bmp.Dispose()
    Write-Host "window $w x $h saved $outFile"
    Stop-Process -Id $proc.Id -Force
    Start-Sleep -Seconds 1
    return $true
}

if (-not (Shot @() 'shots\ui-english.png')) { $fail += 'english screenshot' }
if (-not (Shot @('--lang', 'ar') 'shots\ui-arabic.png')) { $fail += 'arabic screenshot' }

Write-Host "== summary"
if ($fail.Count -gt 0) {
    Write-Host ("FAILED: " + ($fail -join ', '))
    exit 1
}
Write-Host "ALL PASSED: both selftests and both screenshots"
exit 0
