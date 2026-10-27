// @ts-nocheck
import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { buildsFor } from '../../src/scene/builds';
import { getTankModel } from '../../src/data/tanks';
it('s', () => { const out = []; for (const [sp, n, t] of [['mystery',12,'g5'],['mystery',25,'g15'],['turbo',3,'g5'],['turbo',6,'g8c'],['turbo',12,'g20l'],['axolotl',3,'g20l']]) { const b = buildsFor([{species:sp,n}], getTankModel(t), Date.parse('2026-10-23')).find(x => x.id === 'balanced'); out.push({ sp, n, t: getTankModel(t).name, gear: b.gear[0].replace('Filter: ',''), usd: b.setupUsd, pct: Math.round(b.filtrationPct) }); } writeFileSync(process.env.TEMP + '/su-small.json', JSON.stringify(out)); });
