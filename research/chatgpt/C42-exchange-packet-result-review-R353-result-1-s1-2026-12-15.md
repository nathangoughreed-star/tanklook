# C42 exchange packet (result-review R353-result-1, seq 1), 2026-12-15

- Job: yourarium. Type: result-review. Request: R353-result-1 (identity = job/type/request; the report path is not part of it). Seq: 1. R-number: R353. Lane: C42.
- Binds (the reply must echo every one): `report:6d8bcb189829271c476ca2c27cf62cb98fcce6fc,impl:d86a4154632a35064b99f45eb647d274a8bebd54`
- Report (public material): `research/chatgpt/QA22-ghost-fin-writeup-2026-12-11.md`

Questions:
1. REQUIREMENT AND SCOPE (please judge against this). Nathan, 2026-12-11, verbatim: "Also the gudgeons fins dont match up with the outline perfectly, there's still a ghost piece of the fin being painted on the body. Can we fix this, and ideally fix it for other models that probably have the same issue?" The implementation is two code commits: d1ef33572ab5fcc9b3c825f3260cc7c51fea1af2 (scripts/fishghost.py, the hook in scripts/fish-build.py, five rebuilt fish) and its descendant d86a4154632a35064b99f45eb647d274a8bebd54 (src/render/mouth.ts, src/render/swim.ts, test/mouthNoAnatomy.test.ts). The impl bind is the second because it contains both. Does the result meet the requirement for the peacock gudgeon, on the evidence given?
2. Is the body-card cleaner sound: the ring bounds (13 px outside to 6 px inside the repainted area), the fill plus cloned texture, the skip when no clean flank exists, and the opt-in ghost_clean flag? Name any input where it would damage a good card silently.
3. Is the shader fix complete: uMoY.w starts at 0, mouthDraw clears it for a fish with no anatomy, and pushRec in swim.ts clears it on replay and forgets the cached anatomy? Is there another path where a fish with no anatomy could inherit the landmarks of the previous fish?
4. Are the stated limits accurate and complete? NOT validated: the owner has not confirmed the look on the live site; only 5 of 122 scored looks were rebuilt and 117 were not individually reviewed; patterned flanks need a different method; the pelvic remnant is not handled; the flank line was checked on 7 fish from one angle. The full local suite was not run; test/mouthNoAnatomy.test.ts passes 2 of 2.
5. VERDICT WANTED: accept, action (material findings, each labelled ACTION with the file and the failing case) or info. Evidence pictures and the sweep data are under research/screens/QA22/ in the same revision. Please say which revisions and files you actually read. Findings are advice and authorize no new scope.

Request marker (do not copy this line; a quoted request marker is never a verdict):

<!-- swp-exchange v=1 role=request job=yourarium type=result-review request=R353-result-1 seq=1 binds=report:6d8bcb189829271c476ca2c27cf62cb98fcce6fc,impl:d86a4154632a35064b99f45eb647d274a8bebd54 report=research/chatgpt/QA22-ghost-fin-writeup-2026-12-11.md -->

Request header:

```
SWP-Request: v=1
Job: yourarium
Type: result-review
Request: R353-result-1
Seq: 1    Supersedes: none    Attempt: 1
Route: result    Phase: result    Scope: R353-result-1
Binds: report:6d8bcb189829271c476ca2c27cf62cb98fcce6fc, impl:d86a4154632a35064b99f45eb647d274a8bebd54
Procedure: 0.2.1
Timeout: 240 minutes    Authority: findings are advice; no scope, acceptance or release
Reply-Marker: <!-- swp-exchange v=1 job=yourarium type=result-review request=R353-result-1 seq=1 binds=report:6d8bcb189829271c476ca2c27cf62cb98fcce6fc,impl:d86a4154632a35064b99f45eb647d274a8bebd54 verdict=<accept|action|info> -->
```

To reply on PR #3, write ONE line of its own (not quoted, not in a code block) with a verdict filled in. Template: `<!-- swp-exchange v=1 job=yourarium type=result-review request=R353-result-1 seq=1 binds=report:6d8bcb189829271c476ca2c27cf62cb98fcce6fc,impl:d86a4154632a35064b99f45eb647d274a8bebd54 verdict=<accept|action|info> -->`
