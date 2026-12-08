# QA3: run one DQA case at BELOW-NORMAL priority (the lowprio.ps1 convention) without taking the machine-wide heavy lock: one light headless browser, mostly idle.
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/dqa-lowprio.ps1 01A [--url ... --mode ...]
param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Rest)
$log = Join-Path $env:TEMP "qa3-$($Rest[0]).log"
$p = Start-Process node -ArgumentList (@('scripts/dqa-run.mjs') + $Rest) -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
try { $p.PriorityClass = 'BelowNormal' } catch {}
$p.WaitForExit(900000) | Out-Null
$o = Get-Content $log; $i = ($o | Select-String '^== ' | Select-Object -First 1).LineNumber
if ($i) { $o | Select-Object -Skip ($i - 1) } else { $o | Select-Object -Last 25 }
Get-Content "$log.err" | Select-Object -Last 8
