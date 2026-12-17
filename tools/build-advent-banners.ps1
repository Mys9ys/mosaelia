Add-Type -AssemblyName System.Drawing
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
if (-not (Test-Path (Join-Path $root "img"))) { $root = "d:\OSPanel\home\mosaelia.loc" }
$jsonPath = Join-Path $root "tools\advent-banner-days.json"
$data = [System.IO.File]::ReadAllText($jsonPath, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
$outDir = Join-Path $root "docs\store\ads\advent"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$imgDir = Join-Path $root "img"

function Save-Jpeg($bmp, $dest) {
    $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
    $ep = New-Object System.Drawing.Imaging.EncoderParameters 1
    $ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality, [long]92)
    $bmp.Save($dest, $codec, $ep)
}

function Draw-Center($g, $text, $font, $brush, $y, $h, $w) {
    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = [System.Drawing.StringAlignment]::Center
    $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
    $rect = New-Object System.Drawing.RectangleF 48, $y, ($w - 96), $h
    $g.DrawString($text, $font, $brush, $rect, $sf)
    $sf.Dispose()
}

function New-Banner($day) {
    $size = 1080
    $bmp = New-Object System.Drawing.Bitmap $size, $size
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    $chest = [System.Drawing.Image]::FromFile($day.ChestPath)
    $probe = New-Object System.Drawing.Bitmap $chest
    $paper = $probe.GetPixel(8, 8)
    $probe.Dispose()
    $g.Clear($paper)
    $ink = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(58, 42, 34))
    $muted = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(122, 90, 58))
    $gold = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(141, 106, 58))
    $fontKick = New-Object System.Drawing.Font "Segoe UI", 28, ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)
    $fontDay = New-Object System.Drawing.Font "Georgia", 132, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
    $fontMonth = New-Object System.Drawing.Font "Georgia", 40, ([System.Drawing.FontStyle]::Italic), ([System.Drawing.GraphicsUnit]::Pixel)
    $fontPrize = New-Object System.Drawing.Font "Georgia", 40, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
    $fontWish = New-Object System.Drawing.Font "Georgia", 30, ([System.Drawing.FontStyle]::Italic), ([System.Drawing.GraphicsUnit]::Pixel)
    Draw-Center $g "МОЗАЭЛИЯ" $fontKick $gold 36 36 $size
    Draw-Center $g $day.Num $fontDay $ink 78 140 $size
    Draw-Center $g $day.Month $fontMonth $muted 214 48 $size
    $side = 560
    $x = ($size - $side) / 2
    $g.DrawImage($chest, $x, 268, $side, $side)
    $chest.Dispose()
    Draw-Center $g $day.Prize $fontPrize $ink 840 70 $size
    Draw-Center $g $day.Wish $fontWish $muted 910 120 $size
    if ($day.Peak) {
        $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(201, 164, 106)), 10
        $g.DrawRectangle($pen, 18, 18, ($size - 36), ($size - 36))
        $pen.Dispose()
    }
    Save-Jpeg $bmp $day.Dest
    $g.Dispose(); $bmp.Dispose()
    $fontKick.Dispose(); $fontDay.Dispose(); $fontMonth.Dispose(); $fontPrize.Dispose(); $fontWish.Dispose()
    $ink.Dispose(); $muted.Dispose(); $gold.Dispose()
}

function Add-Season($start, $wishes, $monthName, $rows) {
    $dt = [datetime]::Parse($start)
    for ($i = 0; $i -lt 14; $i++) {
        $date = $dt.AddDays($i)
        $n = $i + 1
        $chestKey = $data.chest[$i % 7]
        $wishFull = [string]$wishes[$i]
        $wishShort = ($wishFull -split "\.")[0].Trim()
        $prize = [string]$data.prize[$i]
        $chestName = [string]$data.chestName[$i % 7]
        $file = "{0:yyyy-MM-dd}.jpg" -f $date
        $dest = Join-Path $outDir $file
        New-Banner @{
            Num = [string]$date.Day
            Month = $monthName
            Prize = $prize
            Wish = $wishShort
            Peak = ($n -eq 7 -or $n -eq 14)
            ChestPath = Join-Path $imgDir ("advent-chest-" + $chestKey + ".jpg")
            Dest = $dest
        }
        $post = @"
День $n из 14. $($date.Day) $monthName

В окошке $chestName сундук.
Внутри: $prize.

$wishFull
Зайди в игру и забери свой день. Пропущенное окошко откроется за ролик.
"@.Trim()
        $rows.Add([pscustomobject]@{
            Date = "{0:yyyy-MM-dd}" -f $date
            Time = "10:00"
            File = "docs/store/ads/advent/$file"
            Day = $n
            Prize = $prize
            Post = $post
        }) | Out-Null
    }
}

$rows = New-Object System.Collections.Generic.List[object]
Add-Season "2026-12-18" $data.dec "декабря" $rows
Add-Season "2027-01-01" $data.jan "января" $rows

$sb = New-Object System.Text.StringBuilder
[void]$sb.AppendLine("# Адвент: посты на 10:00")
[void]$sb.AppendLine("")
[void]$sb.AppendLine("Картинка и текст на один день. Время по Москве. В игре автопостинга нет: в группе VK открой отложенные записи и поставь дату из таблицы.")
[void]$sb.AppendLine("")
[void]$sb.AppendLine("| Дата | Время | Картинка | Приз | Текст |")
[void]$sb.AppendLine("| --- | --- | --- | --- | --- |")
$csv = New-Object System.Collections.Generic.List[string]
$csv.Add("date,time,file,text") | Out-Null
foreach ($row in $rows) {
    $textCell = ($row.Post -replace "\|", "/" -replace "\r?\n", "<br>")
    [void]$sb.AppendLine("| $($row.Date) | $($row.Time) | ``$($row.File)`` | $($row.Prize) | $textCell |")
    $escaped = '"' + ($row.Post -replace '"', '""') + '"'
    $csv.Add("$($row.Date),$($row.Time),$($row.File),$escaped") | Out-Null
}
$mdPath = Join-Path $root "docs\advent\schedule.md"
$csvPath = Join-Path $outDir "schedule.csv"
[System.IO.File]::WriteAllText($mdPath, $sb.ToString(), [System.Text.UTF8Encoding]::new($false))
[System.IO.File]::WriteAllLines($csvPath, $csv, [System.Text.UTF8Encoding]::new($true))
"banners=$($rows.Count) md=$mdPath csv=$csvPath"
