# Price reliability program (R381, lane PV1, investigation phase, 2026-12-15)

Docs and evidence only. No `src/` or sweep-script change.

| file | what |
|---|---|
| `01-baseline.md` | measured baseline from seven weekly sweeps; why unreadable rose; how reading works; staleness exposure; price-dependent tests |
| `02-approaches.md` | approaches (a) to (f) compared on one 59-URL stratified sample; what was dropped; what was not measured |
| `03-plan.md` | draft phased plan, flags, tests, accuracy verification, risks, decisions for Nathan |
| `../requests/RR-PV-1.md` | review request for ChatGPT (plan phase, manual transport) |
| `data/` | raw: `probe-raw.json` (per-URL records), `sample.json`, `baseline.json`, `stability.json`, `exposure.json`, generated tables |
| `scripts/` | `baseline.py`, `stability.py`, `exposure.py`, `tables.py`, `sample.py`, `probe.mjs`, `analyze.py` (re-runnable; paths in each header) |

Reproduce: `python scripts/sample.py <12-14 sweep dir> src/data/tanks.json data/sample.json`; `node research/programs/price-reliability/scripts/probe.mjs` (through `scripts/lowprio.ps1`); `python scripts/analyze.py data`. The 12-07 and 12-14 sweep files were read from the sweep worktrees (not on main when run).
