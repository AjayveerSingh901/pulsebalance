<#
.SYNOPSIS
  Optimizes raw Codex/ChatGPT exercise images into PulseBalance 640x360 OLED JPGs
  and validates every filename against assets/exercises/CODEX_MANIFEST.json.
#>
param(
  [string]$RawDir = "assets/exercises/raw",
  [string]$OutDir = "assets/exercises",
  [string]$ManifestPath = "assets/exercises/CODEX_MANIFEST.json",
  [switch]$Overwrite
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$repoRoot = Split-Path -Parent $PSScriptRoot
$rawFull = Join-Path $repoRoot $RawDir
$outFull = Join-Path $repoRoot $OutDir
$manifestFull = Join-Path $repoRoot $ManifestPath

if (-not (Test-Path $manifestFull)) {
  throw "Manifest not found: $manifestFull"
}
$manifest = Get-Content $manifestFull -Raw -Encoding UTF8 | ConvertFrom-Json
$validIds = @{}
foreach ($ex in $manifest.exercises) {
  $validIds[$ex.id] = $ex
}

if (-not (Test-Path $rawFull)) {
  New-Item -ItemType Directory -Path $rawFull -Force | Out-Null
  Write-Output "Created empty inbox: $rawFull"
  Write-Output "Drop raw PNG/JPG files named <seed-ex-id>.png or .jpg into $rawFull and re-run."
  exit 0
}
if (-not (Test-Path $outFull)) {
  New-Item -ItemType Directory -Path $outFull -Force | Out-Null
}

$rawFiles = Get-ChildItem $rawFull -File | Where-Object { $_.Extension -match '^\.(png|jpg|jpeg|webp)$' } | Sort-Object Name
$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
$ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]85)
$bg = [System.Drawing.Color]::FromArgb(15, 17, 21)

$converted = 0
$skipped = 0
$unknown = @()

foreach ($f in $rawFiles) {
  $id = [System.IO.Path]::GetFileNameWithoutExtension($f.Name)
  if (-not $validIds.ContainsKey($id)) {
    $unknown += $f.Name
    continue
  }
  $dstPath = Join-Path $outFull "$id.jpg"
  if ((Test-Path $dstPath) -and -not $Overwrite) {
    $skipped++
    continue
  }
  $src = [System.Drawing.Image]::FromFile($f.FullName)
  $dst = New-Object System.Drawing.Bitmap(640, 360)
  $g = [System.Drawing.Graphics]::FromImage($dst)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.Clear($bg)
  $scale = [Math]::Min(640.0 / $src.Width, 360.0 / $src.Height)
  $w = [int][Math]::Round($src.Width * $scale)
  $h = [int][Math]::Round($src.Height * $scale)
  $x = [int]((640 - $w) / 2)
  $y = [int]((360 - $h) / 2)
  $g.DrawImage($src, $x, $y, $w, $h)
  $dst.Save($dstPath, $codec, $ep)
  $g.Dispose(); $dst.Dispose(); $src.Dispose()
  $converted++
}

$allOut = Get-ChildItem $outFull -Filter "seed-ex-*.jpg"
$missing = @()
foreach ($ex in $manifest.exercises) {
  if (-not (Test-Path (Join-Path $outFull "$($ex.id).jpg"))) {
    $missing += $ex.id
  }
}
$totalKB = (($allOut | Measure-Object -Property Length -Sum).Sum / 1KB)

Write-Output ("Converted: {0} | Skipped existing: {1} | Unknown filenames: {2}" -f $converted, $skipped, $unknown.Count)
if ($unknown.Count -gt 0) {
  Write-Output ("  UNKNOWN (rename to exact seed-ex-* ID): " + ($unknown -join ", "))
}
Write-Output ("Total JPGs in {0}: {1} ({2:N1} KB) | Remaining from manifest: {3}" -f $OutDir, $allOut.Count, $totalKB, $missing.Count)
if ($missing.Count -gt 0 -and $missing.Count -le 15) {
  Write-Output ("  MISSING: " + ($missing -join ", "))
}
