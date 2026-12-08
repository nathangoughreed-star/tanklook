# QA3: run several DQA cases one after another (one browser-heavy job at a time), each via dqa-lowprio.ps1.
# Usage: dqa-chain.ps1 -Jobs "01A;01B --url https://tanklook.com/ --mode deployed"
param([string]$Jobs)
foreach ($j in ($Jobs -split ';')) { Write-Output "### $j"; & powershell -NoProfile -ExecutionPolicy Bypass -File "$PSScriptRoot/dqa-lowprio.ps1" @($j.Trim() -split ' ') | ForEach-Object { $_.Substring(0, [Math]::Min(240, $_.Length)) } }
Write-Output 'CHAIN-DONE'
