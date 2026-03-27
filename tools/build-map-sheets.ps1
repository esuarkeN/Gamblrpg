$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.Drawing

$tileSize = 64
$terrainOrder = @("forest", "path", "city", "dungeon", "water")
$groundVariants = [ordered]@{
  forest = @(@(1, 0), @(2, 0), @(3, 0), @(4, 0), @(5, 0), @(1, 1), @(2, 1), @(3, 1))
  path = @(@(8, 0), @(9, 0), @(10, 0), @(11, 0), @(12, 0), @(8, 1), @(9, 1), @(10, 1))
  city = @(@(0, 2), @(1, 2), @(2, 2), @(3, 2), @(4, 2), @(0, 3), @(1, 3), @(2, 3))
  dungeon = @(@(8, 4), @(9, 4), @(10, 4), @(11, 4), @(12, 4), @(8, 5), @(9, 5), @(10, 5))
  water = @(@(0, 6), @(1, 6), @(2, 6), @(3, 6), @(4, 6), @(0, 7), @(1, 7), @(2, 7))
}

$propCells = @(
  @{ id = 1; name = "bush"; x = 3; y = 16 }
  @{ id = 2; name = "grass"; x = 5; y = 16 }
  @{ id = 3; name = "rocks"; x = 7; y = 16 }
  @{ id = 4; name = "skull"; x = 6; y = 17 }
  @{ id = 5; name = "bones"; x = 10; y = 17 }
  @{ id = 6; name = "torch"; x = 14; y = 16 }
  @{ id = 7; name = "barrel"; x = 0; y = 19 }
  @{ id = 8; name = "crate"; x = 3; y = 19 }
  @{ id = 9; name = "campfire"; x = 8; y = 19 }
  @{ id = 10; name = "lantern"; x = 11; y = 19 }
  @{ id = 11; name = "blood"; x = 13; y = 19 }
)

$sourcePath = Join-Path $PSScriptRoot "..\frontend\public\assets\map-tile-atlas.png"
$groundOutPath = Join-Path $PSScriptRoot "..\frontend\public\assets\map-ground-sheet.png"
$transitionOutPath = Join-Path $PSScriptRoot "..\frontend\public\assets\map-transition-sheet.png"
$propOutPath = Join-Path $PSScriptRoot "..\frontend\public\assets\map-prop-sheet.png"

$sourcePath = [System.IO.Path]::GetFullPath($sourcePath)
$groundOutPath = [System.IO.Path]::GetFullPath($groundOutPath)
$transitionOutPath = [System.IO.Path]::GetFullPath($transitionOutPath)
$propOutPath = [System.IO.Path]::GetFullPath($propOutPath)

function New-Canvas {
  param(
    [int]$width,
    [int]$height
  )

  $canvas = New-Object System.Drawing.Bitmap($width, $height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $graphics = [System.Drawing.Graphics]::FromImage($canvas)
  $graphics.Clear([System.Drawing.Color]::Transparent)
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
  $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  return @{ Bitmap = $canvas; Graphics = $graphics }
}

function Get-Rect {
  param(
    [int]$x,
    [int]$y
  )

  $left = [int]$x * [int]$tileSize
  $top = [int]$y * [int]$tileSize
  return [System.Drawing.Rectangle]::new($left, $top, [int]$tileSize, [int]$tileSize)
}

function Copy-Tile {
  param(
    $graphics,
    $bitmap,
    [object[]]$sourceCell,
    [int]$destX,
    [int]$destY
  )

  $sourceRect = Get-Rect -x $sourceCell[0] -y $sourceCell[1]
  $destRect = New-Object System.Drawing.Rectangle($destX, $destY, $tileSize, $tileSize)
  $graphics.DrawImage($bitmap, $destRect, $sourceRect, [System.Drawing.GraphicsUnit]::Pixel)
}

function New-TextureTile {
  param(
    $bitmap,
    [object[]]$sourceCell
  )

  $canvas = New-Object System.Drawing.Bitmap($tileSize, $tileSize, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $graphics = [System.Drawing.Graphics]::FromImage($canvas)
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
  $graphics.DrawImage(
    $bitmap,
    (New-Object System.Drawing.Rectangle(0, 0, $tileSize, $tileSize)),
    (Get-Rect -x $sourceCell[0] -y $sourceCell[1]),
    [System.Drawing.GraphicsUnit]::Pixel
  )
  $graphics.Dispose()
  return $canvas
}

function Add-CornerJoin {
  param(
    $path,
    [int]$mask,
    [int]$bitA,
    [int]$bitB,
    [int]$x,
    [int]$y
  )

  if (($mask -band $bitA) -and ($mask -band $bitB)) {
    $path.AddEllipse($x, $y, 42, 42)
  }
}

function New-TransitionMaskPath {
  param(
    [int]$mask
  )

  $path = New-Object System.Drawing.Drawing2D.GraphicsPath

  if ($mask -eq 0) {
    return $path
  }

  if ($mask -eq 15) {
    $path.AddRectangle((New-Object System.Drawing.Rectangle(0, 0, $tileSize, $tileSize)))
    return $path
  }

  if ($mask -band 1) {
    $path.AddRectangle((New-Object System.Drawing.Rectangle(0, 0, $tileSize, 36)))
    $path.AddEllipse(-8, -18, 80, 56)
  }
  if ($mask -band 2) {
    $path.AddRectangle((New-Object System.Drawing.Rectangle(28, 0, 36, $tileSize)))
    $path.AddEllipse(24, -8, 48, 80)
  }
  if ($mask -band 4) {
    $path.AddRectangle((New-Object System.Drawing.Rectangle(0, 28, $tileSize, 36)))
    $path.AddEllipse(-8, 24, 80, 48)
  }
  if ($mask -band 8) {
    $path.AddRectangle((New-Object System.Drawing.Rectangle(0, 0, 36, $tileSize)))
    $path.AddEllipse(-18, -8, 56, 80)
  }

  Add-CornerJoin $path $mask 1 2 22 -10
  Add-CornerJoin $path $mask 2 4 22 22
  Add-CornerJoin $path $mask 4 8 -10 22
  Add-CornerJoin $path $mask 8 1 -10 -10

  return $path
}

function Write-GroundSheet {
  param(
    $bitmap
  )

  $variantCount = [int]$groundVariants[$terrainOrder[0]].Count
  $sheet = New-Canvas ([int]$variantCount * [int]$tileSize) ([int]$terrainOrder.Count * [int]$tileSize)
  foreach ($rowIndex in 0..([int]$terrainOrder.Count - 1)) {
    $terrain = $terrainOrder[$rowIndex]
    $variants = $groundVariants[$terrain]
    foreach ($columnIndex in 0..([int]$variants.Count - 1)) {
      $destX = [int]$columnIndex * [int]$tileSize
      $destY = [int]$rowIndex * [int]$tileSize
      Copy-Tile -graphics $sheet.Graphics -bitmap $bitmap -sourceCell $variants[$columnIndex] -destX $destX -destY $destY
    }
  }
  $sheet.Bitmap.Save($groundOutPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $sheet.Graphics.Dispose()
  $sheet.Bitmap.Dispose()
}

function Write-TransitionSheet {
  param(
    $bitmap
  )

  $sheet = New-Canvas (16 * [int]$tileSize) ([int]$terrainOrder.Count * [int]$tileSize)
  foreach ($rowIndex in 0..([int]$terrainOrder.Count - 1)) {
    $terrain = $terrainOrder[$rowIndex]
    $variants = $groundVariants[$terrain]
    foreach ($mask in 0..15) {
      if ($mask -eq 0) {
        continue
      }

      $sampleIndex = [int]$mask % [int]$variants.Count
      $textureTile = New-TextureTile -bitmap $bitmap -sourceCell $variants[$sampleIndex]
      $textureBrush = New-Object System.Drawing.TextureBrush($textureTile)
      $maskPath = New-TransitionMaskPath -mask $mask
      $tileCanvas = New-Canvas ([int]$tileSize) ([int]$tileSize)
      $tileCanvas.Graphics.FillPath($textureBrush, $maskPath)
      $destX = [int]$mask * [int]$tileSize
      $destY = [int]$rowIndex * [int]$tileSize

      $sheet.Graphics.DrawImage(
        $tileCanvas.Bitmap,
        ([System.Drawing.Rectangle]::new($destX, $destY, [int]$tileSize, [int]$tileSize))
      )

      $maskPath.Dispose()
      $textureBrush.Dispose()
      $textureTile.Dispose()
      $tileCanvas.Graphics.Dispose()
      $tileCanvas.Bitmap.Dispose()
    }
  }
  $sheet.Bitmap.Save($transitionOutPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $sheet.Graphics.Dispose()
  $sheet.Bitmap.Dispose()
}

function Write-PropSheet {
  param(
    $bitmap
  )

  $sheet = New-Canvas ([int]$propCells.Count * [int]$tileSize) ([int]$tileSize)
  foreach ($index in 0..([int]$propCells.Count - 1)) {
    $prop = $propCells[$index]
    $sourceRect = Get-Rect -x $prop.x -y $prop.y
    $tile = New-Object System.Drawing.Bitmap([int]$tileSize, [int]$tileSize, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

    for ($y = 0; $y -lt $tileSize; $y++) {
      for ($x = 0; $x -lt $tileSize; $x++) {
        $pixel = $bitmap.GetPixel($sourceRect.X + $x, $sourceRect.Y + $y)
        if ($pixel.R -lt 10 -and $pixel.G -lt 10 -and $pixel.B -lt 10) {
          $tile.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
        } else {
          $tile.SetPixel($x, $y, $pixel)
        }
      }
    }

    $sheet.Graphics.DrawImage(
      $tile,
      ([System.Drawing.Rectangle]::new(([int]$index * [int]$tileSize), 0, [int]$tileSize, [int]$tileSize))
    )

    $tile.Dispose()
  }
  $sheet.Bitmap.Save($propOutPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $sheet.Graphics.Dispose()
  $sheet.Bitmap.Dispose()
}

$bitmap = [System.Drawing.Bitmap]::FromFile($sourcePath)

Write-GroundSheet $bitmap
Write-TransitionSheet $bitmap
Write-PropSheet $bitmap

$bitmap.Dispose()

Write-Output $groundOutPath
Write-Output $transitionOutPath
Write-Output $propOutPath
