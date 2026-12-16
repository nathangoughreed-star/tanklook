# ER2 exchange packet (investigation ER2-INV-1, seq 1), 2026-12-16

- Job: yourarium. Type: investigation. Request: ER2-INV-1 (identity = job/type/request; the report path is not part of it). Seq: 1. R-number: OBJ-env-realism-2. Lane: ER2.
- Binds (the reply must echo every one): `brief:736e6b7669f7d9aadb0f2485b5adc99929d85870,baseline:61f3eda8753cc20f085684f0db1a63ba340620e7`
- Report (public material): `research/programs/env-realism-2/ER2-INV-1-brief.md`

Questions:
1. Step 0 independent read of the E1 evidence
2. Questions 1-10 in the brief

Request marker (do not copy this line; a quoted request marker is never a verdict):

<!-- swp-exchange v=1 role=request job=yourarium type=investigation request=ER2-INV-1 seq=1 binds=brief:736e6b7669f7d9aadb0f2485b5adc99929d85870,baseline:61f3eda8753cc20f085684f0db1a63ba340620e7 report=research/programs/env-realism-2/ER2-INV-1-brief.md -->

Request header:

```
SWP-Request: v=1
Job: yourarium
Type: investigation
Request: ER2-INV-1
Seq: 1    Supersedes: none    Attempt: 1
Route: investigation    Phase: investigation    Scope: ER2-INV-1
Binds: brief:736e6b7669f7d9aadb0f2485b5adc99929d85870, baseline:61f3eda8753cc20f085684f0db1a63ba340620e7
Procedure: 0.2.2
Timeout: 240 minutes    Authority: findings are advice; no scope, acceptance or release
Reply-Marker: <!-- swp-exchange v=1 job=yourarium type=investigation request=ER2-INV-1 seq=1 binds=brief:736e6b7669f7d9aadb0f2485b5adc99929d85870,baseline:61f3eda8753cc20f085684f0db1a63ba340620e7 verdict=<accept|action|info> -->
```

To reply on PR #3, write ONE line of its own (not quoted, not in a code block) with a verdict filled in. Template: `<!-- swp-exchange v=1 job=yourarium type=investigation request=ER2-INV-1 seq=1 binds=brief:736e6b7669f7d9aadb0f2485b5adc99929d85870,baseline:61f3eda8753cc20f085684f0db1a63ba340620e7 verdict=<accept|action|info> -->`
