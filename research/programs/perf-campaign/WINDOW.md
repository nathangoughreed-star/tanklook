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

## Window 2 (campaign lane, started by C46 on Nathan's 12-17 instruction "resume unattended once quiet")
- Hold opened: 2026-12-17T21:19Z by the campaign lane (session local_2639... lane started by C46 local_68e74c19). Told (one message each): Coordinator 9 (local_b418d1a5), SWP/QA coordinator (local_43ad1b63). No other session messaged (all others idle, no named dependency).
- Wait rule: background watcher scripts/quiet-watch.mjs, quiet = 10 consecutive 30 s blocks (5 min) with CPU mean <= 12 % and GPU 3D <= 5 %; gives up after 2 h (then dashboard decision and release). Log: data/w2/quiet-watch.json.
- Usage at open: weekly 83 %, 5-hour 13 %. Stop rule: 5-hour > 85 % or weekly > 95 %.
- Disposition checked at open (origin/main build 6283): ready/worktree-agent-acc8919a6ab77b44b-106c86f93 LANDED (175c04599), ready/worktree-agent-aca84a725e19380b5-4cce865db LANDED (030482b0c), ready/c45-c5286b511 LANDED (226531d67).
- Window 2 END 2026-12-17T23:41Z: quiet reached after 48 min; T5, T6, T4 run, T3 failed twice (launcher), results in W2.md. Hold released by one message each to Coordinator 9 and the SWP/QA coordinator; no benchmark process left (stale T3 headless Edge trees killed by profile name).

## Window 3 (2026-12-19): reopened by the campaign lane on C46's instruction after the weekly reset; told (one message each): Coordinator 9 (local_b418d1a5), SWP/QA coordinator of record local_60037566 (verified on Control Center HANDOFF line 12). Stop rules unchanged (5-hour 85 %, weekly 95 %); usage at open: weekly 2 %, 5-hour 4 %.
- Window 3 END 2026-12-19T~10:30Z: stages a (T3, P5 Arc), b (P5 NVIDIA), c (E2.0 probe) done; no benchmark process left; hold released by one message each to Coordinator 9 and SWP/QA coordinator local_60037566. Usage at end: weekly 2 %, 5-hour 0 %.
