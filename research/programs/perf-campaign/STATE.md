# Perf campaign state (runner stages 1-2; update in place)

- Phase: P0, P1 DONE (P0.md, P1.md). P3 PARTLY done (P3.md: inventory complete; T1 fishu and T2 gov20 retested, both UNRESOLVED; T3 retention, T4 arthropods, T5 plant cost, T6 detail NOT RUN, ordered next T5, T3, T4, T6). P4 DONE for harness A (4 scenes, GPU degraded on bench-stress, CPU only on photo-60t) and harness B (3 scenes; bench-stress not run) (P4.md). P2 (ER2) is another runner's stage.
- Protocols (all committed before the data they govern): PROTOCOL-P3.md (+ Addendum A), PROTOCOL-P4.md (+ D1 timer validity, D2 smaller B design, D3 bench-stress dropped from B, D4 wrong-spec first B pass).
- Scripts: scripts/p3-run.mjs, p3-analyze.mjs (T1/T2); p4-split.mjs, p4-split-analyze.mjs (A); p4b-run.mjs, p4b-analyze.mjs (B). Build for P3/P4: `VITE_GB_HANDLE=1 node node_modules/vite/bin/vite.js build --outDir dist-perf2` (gitignored).
- Data: data/p3/{t1,t2}, data/p4/{split,build,build-invalid-specs,build-failed-bench-stress-r1}.
- Anomalies: fig1 has no fish so the swim loop does not redraw (T1 not measurable); photo-60t timer queries invalid in p4-split (cause unknown, fine in po1-bench / vf-shots); dev-server bench-stress runs out of memory after ~100 rebuilds; the node_modules junction was created in this worktree (ignored).
- Next: T5 (`?pl1` trim/tier vs full, photo-60t GPU resolves to ~0.1 ms in po1-bench), then T3, T4, T6; then P5 scaling (gov20 needs a scene in the 20-26 ms motion band).
