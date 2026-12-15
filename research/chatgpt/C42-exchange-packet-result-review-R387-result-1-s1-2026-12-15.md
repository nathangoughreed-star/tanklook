# C42 exchange packet (result-review R387-result-1, seq 1), 2026-12-15

- Job: yourarium. Type: result-review. Request: R387-result-1 (identity = job/type/request; the report path is not part of it). Seq: 1. R-number: R387. Lane: C42.
- Binds (the reply must echo every one): `report:fe320463d1aea1aec9ba9699d28d711ffb7e06ea,impl:dc9b05ba75298a276499ec010edeecf32cf09305`
- Report (public material): `research/chatgpt/ER1-room-form-writeup-2026-12-15.md`

Questions:
1. Is there any correctness regression in build.ts, roomLight.ts, fx.ts or viewer.ts with the four keys on by default, including selection outlines, AR floor size, saved graphics preferences and the off switch?
2. Is the timing evidence enough to make this the default, given GPU medians inside A/A noise, fewer draw calls and lower CPU time?
3. Is the soft door gap sound, and are there stand styles or layouts that must be checked before it ships?
4. What is the smallest set of unchecked cases that must be tested before the default changes?

Request marker (do not copy this line; a quoted request marker is never a verdict):

<!-- swp-exchange v=1 role=request job=yourarium type=result-review request=R387-result-1 seq=1 binds=report:fe320463d1aea1aec9ba9699d28d711ffb7e06ea,impl:dc9b05ba75298a276499ec010edeecf32cf09305 report=research/chatgpt/ER1-room-form-writeup-2026-12-15.md -->

Request header:

```
SWP-Request: v=1
Job: yourarium
Type: result-review
Request: R387-result-1
Seq: 1    Supersedes: none    Attempt: 1
Route: plan-and-result    Phase: result    Scope: R387-result-1
Binds: report:fe320463d1aea1aec9ba9699d28d711ffb7e06ea, impl:dc9b05ba75298a276499ec010edeecf32cf09305
Procedure: 0.2.2
Timeout: 240 minutes    Authority: findings are advice; no scope, acceptance or release
Reply-Marker: <!-- swp-exchange v=1 job=yourarium type=result-review request=R387-result-1 seq=1 binds=report:fe320463d1aea1aec9ba9699d28d711ffb7e06ea,impl:dc9b05ba75298a276499ec010edeecf32cf09305 verdict=<accept|action|info> -->
```

To reply on PR #3, write ONE line of its own (not quoted, not in a code block) with a verdict filled in. Template: `<!-- swp-exchange v=1 job=yourarium type=result-review request=R387-result-1 seq=1 binds=report:fe320463d1aea1aec9ba9699d28d711ffb7e06ea,impl:dc9b05ba75298a276499ec010edeecf32cf09305 verdict=<accept|action|info> -->`
