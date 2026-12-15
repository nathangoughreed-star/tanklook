# Control Center reader patch (for the Control Center job's coordinator; not applied)

`reviewloop-exchanges.patch` is a unified diff against `Control Center/lib/reviewloop.mjs` (apply with `patch -p1` from the Control Center root).
It reads the new `exchanges[]` array of `node scripts/current-sync.mjs --json` and exposes it as `out.exchanges` (type, request, seq, status
due|sent|response|validated|ambiguous|blocked, reason, report, verdict, binds). Display only: it never sends, resends or triggers (OR-2, OR-21).

Still to do on that side (not in this patch): a test in the reviewloop tests, a view row, and treating `reviews[].class` (`historical-identified` | `ambiguous`)
as history only. Packets keyed by report path stay as they are; typed requests are keyed by (job, type, request, seq).
