# Turns logo.webp (light logo on a dark textured background) into transparent PNGs:
#   images/logo.png      full logo, cropped, white on transparent
#   images/logo-mark.png the "R" mark only, square (favicon / small uses)
param([string]$Root = (Split-Path $PSScriptRoot -Parent), [double]$Lo = 120, [double]$Hi = 180)
Add-Type -AssemblyName PresentationCore, WindowsBase

$src = Join-Path $Root 'logo.webp'
$stream = [IO.File]::OpenRead($src)
$dec = [Windows.Media.Imaging.BitmapDecoder]::Create($stream, [Windows.Media.Imaging.BitmapCreateOptions]::PreservePixelFormat, [Windows.Media.Imaging.BitmapCacheOption]::OnLoad)
$frame = $dec.Frames[0]
$bmp = New-Object Windows.Media.Imaging.FormatConvertedBitmap($frame, [Windows.Media.PixelFormats]::Bgra32, $null, 0)
$w = $bmp.PixelWidth; $h = $bmp.PixelHeight
$stride = $w * 4
$px = [byte[]]::new($stride * $h)
$bmp.CopyPixels($px, $stride, 0)
$stream.Close()

# Luminance -> alpha. Background sits around $lo; the logo is near white.
$lo = $Lo
$hi = $Hi
$alpha = [byte[]]::new($w * $h)
$minX = $w; $minY = $h; $maxX = 0; $maxY = 0
for ($y = 0; $y -lt $h; $y++) {
  for ($x = 0; $x -lt $w; $x++) {
    $i = $y * $stride + $x * 4
    $lum = 0.114 * $px[$i] + 0.587 * $px[$i + 1] + 0.299 * $px[$i + 2]
    $a = ($lum - $lo) / ($hi - $lo)
    if ($a -lt 0) { $a = 0 } elseif ($a -gt 1) { $a = 1 }
    $ab = [byte][math]::Round($a * 255)
    $alpha[$y * $w + $x] = $ab
    if ($ab -gt 40) {
      if ($x -lt $minX) { $minX = $x }; if ($x -gt $maxX) { $maxX = $x }
      if ($y -lt $minY) { $minY = $y }; if ($y -gt $maxY) { $maxY = $y }
    }
  }
}

function Save-Crop([int]$x0, [int]$y0, [int]$x1, [int]$y1, [int]$pad, [string]$out, [bool]$square) {
  $x0 = [math]::Max(0, $x0 - $pad); $y0 = [math]::Max(0, $y0 - $pad)
  $x1 = [math]::Min($w - 1, $x1 + $pad); $y1 = [math]::Min($h - 1, $y1 + $pad)
  $cw = $x1 - $x0 + 1; $ch = $y1 - $y0 + 1
  $ow = $cw; $oh = $ch; $ox = 0; $oy = 0
  if ($square) { $ow = [math]::Max($cw, $ch); $oh = $ow; $ox = [int](($ow - $cw) / 2); $oy = [int](($oh - $ch) / 2) }
  $o = [byte[]]::new($ow * $oh * 4)
  for ($y = 0; $y -lt $ch; $y++) {
    for ($x = 0; $x -lt $cw; $x++) {
      $a = $alpha[($y0 + $y) * $w + ($x0 + $x)]
      $j = (($oy + $y) * $ow + ($ox + $x)) * 4
      $o[$j] = 255; $o[$j + 1] = 255; $o[$j + 2] = 255; $o[$j + 3] = $a
    }
  }
  $bs = [Windows.Media.Imaging.BitmapSource]::Create($ow, $oh, 96, 96, [Windows.Media.PixelFormats]::Bgra32, $null, $o, $ow * 4)
  $enc = New-Object Windows.Media.Imaging.PngBitmapEncoder
  $enc.Frames.Add([Windows.Media.Imaging.BitmapFrame]::Create([Windows.Media.Imaging.BitmapSource]$bs))
  $fs = [IO.File]::Create($out); $enc.Save($fs); $fs.Close()
  "$out  ${ow}x${oh}"
}

Save-Crop $minX $minY $maxX $maxY 2 (Join-Path $Root 'images\logo.png') $false

# The R mark: the left block, up to the first empty column gap after it
$colHas = @(for ($x = 0; $x -lt $w; $x++) { $any = $false; for ($y = $minY; $y -le $maxY; $y++) { if ($alpha[$y * $w + $x] -gt 40) { $any = $true; break } }; $any })
$x = $minX; while ($x -lt $maxX -and $colHas[$x]) { $x++ }
$markRight = $x - 1
$mY0 = $h; $mY1 = 0
for ($y = $minY; $y -le $maxY; $y++) { for ($xx = $minX; $xx -le $markRight; $xx++) { if ($alpha[$y * $w + $xx] -gt 40) { if ($y -lt $mY0) { $mY0 = $y }; if ($y -gt $mY1) { $mY1 = $y }; break } } }
Save-Crop $minX $mY0 $markRight $mY1 4 (Join-Path $Root 'images\logo-mark.png') $true
"bbox: $minX,$minY - $maxX,$maxY ; mark right edge: $markRight"


