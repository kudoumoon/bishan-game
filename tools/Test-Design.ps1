# Windows PowerShell 5.1. Design math only, not an engine or playability test.
Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Stop'
$file = Join-Path $PSScriptRoot '..\docs\production\gameplay.md'
$lines = [IO.File]::ReadAllLines($file, [Text.Encoding]::UTF8) -replace '\u2212', '-'

function Assert-Design([bool]$Condition, [string]$Label) {
    if (-not $Condition) { throw "Design check failed: $Label" }
}

# Prefixes match UTF-8 headings/rows without relying on a console code page.
# Fail closed on ambiguous matches or new columns instead of shifting values.
function Read-DesignRow($label, $pattern, $count) {
    $row = @($lines -cmatch $pattern)
    Assert-Design ($row.Count -eq 1) "$label - expected one row, found $($row.Count)"
    $numbers = [regex]::Matches($row[0], '-?[0-9]+(?:\.[0-9]+)?')
    Assert-Design ($numbers.Count -eq $count) "$label - expected $count numbers, found $($numbers.Count)"
    foreach ($n in $numbers) { [double]::Parse($n.Value, [cultureinfo]::InvariantCulture) }
}

function Get-DesignDistance([double]$x, [double]$z) {
    [math]::Sqrt($x*$x + $z*$z)
}

$tap, $reach = Read-DesignRow 'Reach' '^- \u9c7c\u4e2d\u5fc3\u5230' 2
$radius, $settle = Read-DesignRow 'Body' '^\| \u9c7c\u8eab\u78b0\u649e' 2
$gravity, $air, $cap = Read-DesignRow 'Gravity' '^\| \u91cd\u529b\u4e0e' 3
$length, $startX, $startZ, $hookZ, $span = Read-DesignRow 'Swing' '^\| \u6446\u7ef3\u957f\u5ea6' 5
$edge = Read-DesignRow 'Slot' '^\u8d77\u6446\u53f0\u672b\u7aef' 7
$dz = $hookZ - $startZ
Assert-Design ($length -le $reach -and $span -eq $length -and $radius -gt 0) 'A: hook reach'
Assert-Design ([math]::Abs((Get-DesignDistance $startX $dz) - $length) -lt 1e-6) 'A: rope length'
$cornerX = $startX + $radius - $edge[2]
$clearance = (Get-DesignDistance $cornerX ($dz + $radius)) - $length
Assert-Design ($clearance -gt $radius -and [math]::Abs($clearance - $edge[6]) -lt 0.005) 'A: corner clearance'
Assert-Design ([math]::Abs($cornerX - $edge[5]) -lt 1e-6 -and $edge[3] -eq $startX) 'A: retracted edge'

# Positive time root for descending through the landing plane; no air input.
function Get-DesignLanding($degrees, $speed, $railX, $railSpeed, $targetZ) {
    $theta = $degrees * [math]::PI / 180
    $sin = [math]::Sin($theta)
    $cos = [math]::Cos($theta)
    $vz = $speed * $sin
    $disc = $vz*$vz + 2*$gravity*($hookZ - $length*$cos - $targetZ)
    Assert-Design ($disc -gt 0 -and $gravity -gt 0) 'A: descending intersection'
    $time = ($vz + [math]::Sqrt($disc)) / $gravity
    $railX + $length*$sin + ($speed*$cos + $railSpeed)*$time
}

$wide = Read-DesignRow 'A1 release' '^\*\*\u5bbd\u53f0\u7b97\u4f8b' 11
$slide = Read-DesignRow 'A2 release' '^\*\*\u6ed1\u6263\u7b97\u4f8b' 7
$a2 = Read-DesignRow 'A2 ledges' '^\| A2 ' 10
$dx = Get-DesignLanding $wide[0] $wide[1] 0 0 $wide[7]
$low = Get-DesignLanding $wide[0] $wide[1] $slide[0] $slide[1] $a2[5]
$high = Get-DesignLanding $slide[4] $slide[3] $slide[0] $slide[1] $a2[8]
function Assert-DesignLanding($label, $x, $reported, $left, $right) {
    Assert-Design ($x -ge $left -and $x -le $right -and [math]::Abs($x - $reported) -lt 0.005) "$label landing at $x"
}
Assert-DesignLanding 'A1 wide' $dx $wide[8] $wide[9] $wide[10]
Assert-DesignLanding 'A2 lower' $low $slide[2] $a2[3] $a2[4]
Assert-DesignLanding 'A2 high' $high $slide[6] $a2[6] $a2[7]
Assert-Design ($slide[5] -eq $a2[8]) 'A2: window height'

$top, $cut, $short, $ribL, $ribR, $pin, $full, $shelf, $pad = Read-DesignRow 'B cuts' '^\u9876\u9762 Z ' 9
$b2 = Read-DesignRow 'B ramp' '^\u4e0a\u5c42\u5165\u53e3' 9
Assert-Design ($cut -lt $short -and $short -eq $ribL -and $ribL -lt $pin -and $pin -lt $ribR -and $ribR -lt $full) 'B: rib survives only short cut'
Assert-Design ($shelf - $full -ge $radius - 1e-6 -and $shelf -eq $b2[7] -and $pad -eq $radius) 'B: permanent shelf'
Assert-Design ([math]::Abs($pin + $startX - $b2[1]) -lt 1e-6 -and $top - $b2[0] -eq $dz) 'B: swing start'
Assert-Design ($b2[8] -le $tap -and [math]::Abs($b2[0] + $wide[7] - $b2[6]) -lt 1e-6) 'B: seat reach and landing height'
Assert-DesignLanding 'B2' ($pin + $dx) ($pin + $wide[8]) $b2[4] $b2[5]

# Clip both surfaces first. At the seam no radius is subtracted from either side.
$c1 = Read-DesignRow 'C1 spans' '^1\. \u9c7c\u7ad9\u5728\u53f3\u4fa7' 10
foreach ($b in 8,9,10,11,13) {
    $gap = [math]::Max($b, $c1[5]) - [math]::Min($b, $c1[4])
    Assert-Design (($gap -le 0.02) -eq ($b -in 9,10,11)) "C1: seam at b=$b"
}
$c2 = Read-DesignRow 'C2 geometry' '^\u7b2c\u4e8c\u5c42\u6cbf' 10
$trial = Read-DesignRow 'C2 crossing' '^\| \u5f71\u5728\u4e0b\u5ea7' 4
$beam = Read-DesignRow 'C2 transfer' '^\| \u9c7c\u5728\u5b9e\u6881' 4
Assert-Design ($trial[0] -eq $c2[1] -and $trial[1] -eq $c2[8] -and $trial[2] -eq $c2[2]) 'C2: boundary limits'
foreach ($b in 10,10.4,11,11.7,12) {
    $support = [math]::Min([double]$b, $c2[1]) - $radius
    $ready = $support -ge $c2[2] - 1e-6 -and $b -le $c2[8]
    Assert-Design ($ready -eq ($b -in 10.4,11,11.7)) "C2: launch at b=$b"
}
Assert-Design ([math]::Abs($c2[3] + $startX - $c2[2]) -lt 1e-6 -and $c2[4] -eq $hookZ -and $c2[7] -eq $wide[7]) 'C2: swing geometry'
Assert-DesignLanding 'C2' ($c2[3] + $dx) $trial[3] $c2[5] $c2[6]

$door = Read-DesignRow 'C3 ring' '^\*\*\u6302\u7ef3\u4f4d\u7f6e' 10
$marks = Read-DesignRow 'C3 lengths' '^2\. \u4e0a\u5ea7\u5f71' 8
Assert-Design ($beam[0] -eq $trial[0] -and $beam[1] -eq $door[3] -and $beam[2] -eq $c2[6] -and $door[4] -eq $c2[7]) 'C3: lock and beam'
Assert-Design ($door[1] -gt $beam[0] -and $door[9] -eq $reach -and $marks[1] -eq $marks[5] -and $marks[4] -eq $marks[7]) 'C3: limits'
foreach ($i in 1..4) {
    $d = Get-DesignDistance ($door[3] - $door[1]) ($door[2] - $marks[$i] - $door[4])
    Assert-Design ($d -le $reach -and [math]::Abs($d - $door[4 + $i]) -lt 0.005) "C3: knot $i at $d"
    if ($i -gt 1) { Assert-Design ($marks[$i] -gt $marks[$i - 1]) "C3: mark order at $i" }
}
'Design math OK: A swing and release samples, B folds, C seams, beam and four knots. No engine run.'
