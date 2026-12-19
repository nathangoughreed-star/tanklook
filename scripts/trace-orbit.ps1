# One-button Chrome trace for R406 / R300 (responsiveness, startup, freezes). Click Run on ONE line:
#   powershell -NoProfile -ExecutionPolicy Bypass -File "<this file>"
# It closes any older trace run of its own (a stuck Chrome from an earlier try), starts a fresh Chrome profile on
# https://tanklook.com/ with startup tracing for 120 s, and saves the trace to Downloads\gb-orbit-trace.json
# (overwritten each run). Only the trace Chrome started here is touched; your normal Chrome is left alone.
# Add -Check to only verify Chrome is found (no window opens).
param([switch]$Check, [string]$Url = 'https://tanklook.com/', [int]$Seconds = 120)
$ErrorActionPreference = 'Stop'
$profileDir = Join-Path $env:TEMP 'gb-trace-profile'
$out = Join-Path $env:USERPROFILE 'Downloads\gb-orbit-trace.json'
$chrome = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe") | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
if (-not $chrome) { Write-Host 'STOPPED: Chrome was not found. Tell the YourArium coordinator.' -ForegroundColor Red; exit 2 }
if ($Check) { Write-Host "OK: Chrome at $chrome; trace would be saved to $out"; exit 0 }
# self-clean: stop only Chrome processes started with OUR profile folder, then clear the old profile and trace
Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*gb-trace-profile*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep -Seconds 2
Remove-Item $profileDir -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item $out -Force -ErrorAction SilentlyContinue
$cats = 'toplevel,loading,devtools.timeline,disabled-by-default-devtools.timeline,blink.user_timing,v8,gpu'
$chromeArgs = @("--user-data-dir=$profileDir", '--no-first-run', '--no-default-browser-check', "--trace-startup=$cats", "--trace-startup-duration=$Seconds", "--trace-startup-file=$out", $Url)
$p = Start-Process -FilePath $chrome -ArgumentList $chromeArgs -PassThru
Write-Host "Trace running for $Seconds seconds. In the Chrome window that opened: load your usual large tank, then orbit it steadily with the mouse for about a minute. Do not close the window; it closes itself." -ForegroundColor Cyan
$deadline = (Get-Date).AddSeconds($Seconds + 90)
while ((Get-Date) -lt $deadline -and -not (Test-Path $out)) { Start-Sleep -Seconds 3 }
Start-Sleep -Seconds 8   # let Chrome finish writing
Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*gb-trace-profile*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
if (Test-Path $out) { $mb = [math]::Round((Get-Item $out).Length / 1MB, 1); Write-Host "TRACE SAVED: $out ($mb MB). Tell the YourArium coordinator: trace saved." -ForegroundColor Green; exit 0 }
Write-Host 'STOPPED: no trace file was written. Run the same line again; it cleans up after itself.' -ForegroundColor Red; exit 1
