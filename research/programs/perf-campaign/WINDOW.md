# Benchmarking window log (owner: coordinator of record)

## Start
- Start: 2026-12-17 ~00:45Z (2026-12-16 evening local), opened by Coordinator 45 (local_dff1d156-2d71-4a24-8dab-e908831b8c08).
- Trigger evidence: all YourArium, CalcTool and SWP sessions isRunning=false except the SWP/QA coordinator handling window messages (it entered its draining phase: no tests, builds, restarts, renders, headless runs); no vitest/vite/headless browser processes from project chats.
- Load: 30 s trigger cpu 7.1 %, gpu3d 2.2 %. Two 5-minute readings: cpu avg 10.7 % (max 25.8) and 11.0 % (max 26.7), gpu3d avg 2.4 % (max 5.2).
- DEVIATION from the written bar (CPU < 10 % over 5 min): readings are 0.7-1.0 points over. Per-process sampling (22 cores) shows the floor is Nathan's desktop and tools (token_tach.pyw, Dialpad, Creative Cloud, Claude app, browsers), none of it project work; project load is zero. Ambient load is recorded for every run and quantified in P1 (contention assessment). Decision: coordinator of record.
- Power plan: Balanced (381b4222-f694-41f0-9685-ff5bb260df2e); do not change mid-campaign. Keep-awake requested for this session.
- Announced: SWP/QA coordinator (holding reply awaited), Coordinator 9.

## End
Closed 2026-12-17 (CST morning). Done: P0, P1, P2, P3 inventory plus fishu and gov20 retests (unresolved), P4 harness A and B (photo-60t GPU and bench-stress build toggles not measured). Not done: P3 T3-T6, E2.0 items needing feature code, P5, P6, P7: need a later window. Closed by C45 after runner reports; "closed" sent to SWP/QA, Coordinator 9, R237, R386, R267, QA40, R398.
