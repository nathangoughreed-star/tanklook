# QA16 runner: waits for the shared Edge lock (gb-browser-c38.lock), runs qa16-retest x3 then dqa-case-04C x3 (one browser at a time), always releases the lock.
$lock = Join-Path $env:TEMP 'gb-browser-c38.lock'
for ($i = 0; $i -lt 40 -and (Test-Path $lock); $i++) { Start-Sleep -Seconds 30 }
if (Test-Path $lock) { Write-Host 'lock still held after 20 min'; exit 2 }
Set-Content $lock 'QA16'
try {
  Set-Location 'C:\Users\nreed\Glass-Box-c38'
  New-Item -ItemType Directory -Force research/qa/QA16 | Out-Null
  foreach ($n in 1..3) { & powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/qa16-retest.mjs https://tanklook.com/ "research/qa/QA16/retest-run$n" *> "research/qa/QA16/retest-run$n.txt" }
  foreach ($n in 1..3) { & powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/dqa-run.mjs 04C --url https://tanklook.com/ --mode deployed --tag "qa16-run$n" *> "research/qa/QA16/04C-run$n.txt" }
} finally { Remove-Item $lock -Force -ErrorAction SilentlyContinue }
