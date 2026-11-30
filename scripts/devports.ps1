# Dev servers listening on 5170-5600, with the folder each one serves (for "check" part 5; workflow review 2026-11-30).
# Read-only. Prints one line per port: port, pid, and the checkout taken from the process command line.
$conns = Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object { $_.LocalPort -ge 5170 -and $_.LocalPort -le 5600 } | Sort-Object LocalPort -Unique
if (-not $conns) { Write-Output "no dev servers on 5170-5600"; exit 0 }
foreach ($c in $conns) {
  $p = Get-CimInstance Win32_Process -Filter "ProcessId = $($c.OwningProcess)" -ErrorAction SilentlyContinue
  $cmd = if ($p) { $p.CommandLine } else { '' }
  $dir = if ($cmd -match '(?i)(Glass[- ]Box[^"\s]*(?:[\\/]\.claude[\\/]worktrees[\\/][^"\\/\s]+)?)') { $Matches[1] } else { '(unknown folder)' }
  Write-Output ("{0}  pid {1}  {2}" -f $c.LocalPort, $c.OwningProcess, $dir)
}
