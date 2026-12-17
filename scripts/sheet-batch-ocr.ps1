# Windows built-in OCR (Windows.Media.Ocr, no install, nothing leaves the machine) for scripts/sheet_batch.py.
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/sheet-batch-ocr.ps1 -List <file with one PNG/JPG path per line>
# Prints one JSON array to stdout: [{path, text, words:[{t,x,y,w,h}]}]  (pixel coordinates of that image).
param([Parameter(Mandatory = $true)][string]$List)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($op, [Type]$t) { $task = $asTask.MakeGenericMethod($t).Invoke($null, @($op)); $task.Wait(-1) | Out-Null; $task.Result }
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if (-not $engine) { Write-Error 'no OCR language pack'; exit 2 }
$out = @()
foreach ($p0 in (Get-Content -LiteralPath $List | Where-Object { $_.Trim() })) {
  $p = [string]$p0
  try {
    $file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($p.Replace('/', '\'))) ([Windows.Storage.StorageFile])
    $stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
    $dec = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
    $bmp = Await ($dec.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
    $res = Await ($engine.RecognizeAsync($bmp)) ([Windows.Media.Ocr.OcrResult])
    $words = @(); foreach ($l in $res.Lines) { foreach ($w in $l.Words) { $r = $w.BoundingRect; $words += @{ t = $w.Text; x = [int]$r.X; y = [int]$r.Y; w = [int]$r.Width; h = [int]$r.Height } } }
    $out += @{ path = $p; text = [string]$res.Text; words = $words }
    $stream.Dispose()
  } catch { $out += @{ path = $p; text = ''; words = @(); error = "$_" } }
}
[Console]::OutputEncoding = [Text.Encoding]::UTF8
ConvertTo-Json -InputObject @($out) -Depth 5 -Compress
