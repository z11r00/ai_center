Add-Type -AssemblyName System.Drawing
New-Item -ItemType Directory -Force Pico/images | Out-Null
function beginPart($w,$h){
 $script:b=[Drawing.Bitmap]::new($w,$h)
 $script:g=[Drawing.Graphics]::FromImage($b)
 $g.SmoothingMode='AntiAlias'
}
function shape($c,$x,$y,$w,$h,$r){
 $d=$r*2
 $p=[Drawing.Drawing2D.GraphicsPath]::new()
 $p.AddArc($x,$y,$d,$d,180,90)
 $p.AddArc(($x+$w-$d),$y,$d,$d,270,90)
 $p.AddArc(($x+$w-$d),($y+$h-$d),$d,$d,0,90)
 $p.AddArc($x,($y+$h-$d),$d,$d,90,90)
 $p.CloseFigure()
 $g.FillPath([Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml("#$c")),$p)
}
function savePart($name){$b.Save("$pwd/Pico/images/$name.png",[Drawing.Imaging.ImageFormat]::Png)}
$n='14243B';$m='405978';$a='FFAC32';$t='60FFE1';$s='FFFAE9'
beginPart 220 150
shape $n 1 1 218 148 59
shape D2D9DC 7 7 206 136 53
shape $s 7 7 206 121 52
shape $n 22 24 176 98 43
shape 233956 28 30 164 82 38
shape 304B66 49 36 65 6 3
shape $t 101 89 18 5 2
foreach($x in 45,155){shape FF8568 $x 83 20 6 3}
savePart head
beginPart 92 34
foreach($x in 1,73){shape $t $x 1 18 32 9;shape FFFFFF ($x+4) 4 9 9 4}
savePart eyes
beginPart 40 64
shape $n 14 20 12 44 6
shape $n 1 1 38 38 19
shape FA6445 6 6 28 28 14
shape FFD69D 10 9 12 10 5
savePart aerial
beginPart 130 104
shape $n 1 1 128 102 36
shape E86C27 7 7 116 90 31
shape $a 7 7 116 76 30
shape FFD777 23 14 84 9 4
shape $n 36 35 58 36 12
foreach($x in 44,59,74){shape $t $x 43 11 20 4}
savePart body
beginPart 50 94
shape $n 6 1 38 85 19
shape $m 12 7 26 68 13
shape $n 1 35 48 58 23
shape $s 6 40 38 43 18
shape $a 12 48 26 9 4
savePart arm
beginPart 62 74
shape $n 10 1 38 68 19
shape $m 16 7 26 50 13
shape $n 1 31 60 42 17
shape $a 6 36 50 26 13
shape FFD777 16 39 22 6 3
savePart foot
beginPart 512 256
foreach($line in (Get-Content layout.txt)){
 $name,$x,$y=$line.Split(' ')
 $im=[Drawing.Image]::FromFile("$pwd/Pico/images/$name.png")
 $g.DrawImageUnscaled($im,[int]$x,[int]$y)
 $im.Dispose()
}
$b.Save("$pwd/Pico/Pico.png",[Drawing.Imaging.ImageFormat]::Png)
