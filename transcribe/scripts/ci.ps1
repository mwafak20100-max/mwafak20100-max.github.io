param([string]$Stage = 'pipeline')
$ErrorActionPreference = 'Stop'
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$cands = @(Get-ChildItem -Path $dir -Filter 'build-*.ps1' -File)
$ranked = foreach ($c in $cands) {
  $t = 0
  try { $t = [int](git log -1 --format=%ct -- $c.FullName 2>$null) } catch { $t = 0 }
  [pscustomobject]@{ Path = $c.FullName; Name = $c.Name; Time = $t }
}
$pick = $ranked | Sort-Object Time -Descending | Select-Object -First 1
if (-not $pick) { throw 'no build script found' }
Write-Host "ci: using $($pick.Name) (committed $($pick.Time))"
& pwsh -NoProfile -File $pick.Path -Stage $Stage
exit $LASTEXITCODE
