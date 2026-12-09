# QA16 part b: qa16-retest in the "notowned" variant x3 (filter and heater in use, not owned, so Apply can replace them). Same lock rules as run-qa16.ps1.
$lock = Join-Path $env:TEMP 'gb-browser-c38.lock'
for ($i = 0; $i -lt 40 -and (Test-Path $lock); $i++) { Start-Sleep -Seconds 30 }
if (Test-Path $lock) { Write-Host 'lock still held after 20 min'; exit 2 }
Set-Content $lock 'QA16'
try {
  Set-Location 'C:\Users\nreed\Glass-Box-c38'
  foreach ($n in 1..3) { & powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/qa16-retest.mjs https://tanklook.com/ "research/qa/QA16/notowned-run$n" notowned *> "research/qa/QA16/notowned-run$n.txt" }
} finally { Remove-Item $lock -Force -ErrorAction SilentlyContinue }
