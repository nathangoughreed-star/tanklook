# QA18 runner: R349 deployed retest. Waits for gb-browser-c38.lock, runs qa16-retest x3 (default/owned) and x3 notowned, always releases the lock.
$lock = Join-Path $env:TEMP 'gb-browser-c38.lock'
for ($i = 0; $i -lt 40 -and (Test-Path $lock); $i++) { Start-Sleep -Seconds 30 }
if (Test-Path $lock) { Write-Host 'lock still held after 20 min'; exit 2 }
Set-Content $lock 'QA18'
try {
  Set-Location 'C:\Users\nreed\Glass-Box-c38'
  New-Item -ItemType Directory -Force research/qa/QA18 | Out-Null
  foreach ($n in 1..3) { & powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/qa16-retest.mjs https://tanklook.com/ "research/qa/QA18/notowned-run$n" notowned *> "research/qa/QA18/notowned-run$n.txt" }
  foreach ($n in 1..3) { & powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/qa16-retest.mjs https://tanklook.com/ "research/qa/QA18/owned-run$n" *> "research/qa/QA18/owned-run$n.txt" }
} finally { Remove-Item $lock -Force -ErrorAction SilentlyContinue }
