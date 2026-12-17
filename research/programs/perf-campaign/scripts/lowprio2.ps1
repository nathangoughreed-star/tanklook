# BelowNormal runner without lowprio.ps1's param binder (it eats --out). Usage: powershell -File lowprio2.ps1 <exe> <single string of args>
param([string]$Exe, [string]$ArgString)
$p = Start-Process -FilePath $Exe -ArgumentList $ArgString -NoNewWindow -PassThru
try { $p.PriorityClass = 'BelowNormal' } catch {}
$p.WaitForExit(); exit $p.ExitCode
