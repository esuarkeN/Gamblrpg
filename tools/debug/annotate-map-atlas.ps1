$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.Drawing

$sourcePath = Join-Path $PSScriptRoot "..\..\frontend\public\assets\map-tile-atlas.png"
$outputPath = Join-Path $PSScriptRoot "map-atlas-annotated.png"
$tileSize = 64

$sourcePath = [System.IO.Path]::GetFullPath($sourcePath)
$outputPath = [System.IO.Path]::GetFullPath($outputPath)

$bitmap = [System.Drawing.Bitmap]::FromFile($sourcePath)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

$font = New-Object System.Drawing.Font("Consolas", 12, [System.Drawing.FontStyle]::Bold)
$shadowBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(180, 0, 0, 0))
$textBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(240, 255, 245, 160))
$pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(110, 255, 255, 255), 1)

$columns = [int]($bitmap.Width / $tileSize)
$rows = [int]($bitmap.Height / $tileSize)

for ($y = 0; $y -lt $rows; $y++) {
  for ($x = 0; $x -lt $columns; $x++) {
    $left = $x * $tileSize
    $top = $y * $tileSize
    $graphics.DrawRectangle($pen, $left, $top, $tileSize - 1, $tileSize - 1)

    $label = "$x,$y"
    $graphics.FillRectangle($shadowBrush, $left + 4, $top + 4, 44, 18)
    $graphics.DrawString($label, $font, $textBrush, $left + 6, $top + 3)
  }
}

$bitmap.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)

$font.Dispose()
$shadowBrush.Dispose()
$textBrush.Dispose()
$pen.Dispose()
$graphics.Dispose()
$bitmap.Dispose()

Write-Output $outputPath
