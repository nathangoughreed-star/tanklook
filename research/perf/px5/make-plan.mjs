// PX5: writes research/perf/px5/plan-iris.json for scripts/po1-bench.mjs (see protocol.md).
//   node research/perf/px5/make-plan.mjs --dist dist-px5
import { writeFileSync } from 'node:fs';
const i = process.argv.indexOf('--dist'), dist = i < 0 ? 'dist-px5' : process.argv[i + 1];
const scenes = { lotus31: 'research/perf/px2/gate-scenes/lotus-31.json', planted54: 'research/perf/px2/planted-pl1-scene.json', mixed8: 'research/perf/px2/gate-scenes/hornwort-8.json' };
const conds = [['off', '?x=1'], ['trim', '?pl1=all&pl1g=0'], ['tier', '?pl1=all'], ['aa', '?x=2']];
const plan = [];
for (const [k, sc] of Object.entries(scenes)) for (const [cid, q] of conds) plan.push({ id: `${k}-${cid}`, dist, q, scene: sc, mode: 'swim' });
writeFileSync(new URL('./plan-iris.json', import.meta.url), JSON.stringify(plan, null, 1));
console.log('plan-iris.json: %d configs; odd reps forward, even reps reversed (po1-bench --order ABBA):', plan.length);
for (const r of [1, 2]) console.log(' rep %d: %s', r, (r % 2 ? plan : [...plan].reverse()).map(c => c.id).join(' '));
