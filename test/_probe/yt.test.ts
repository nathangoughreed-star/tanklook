// @ts-nocheck
import { it } from 'vitest';
import { buildsFor } from '../../src/scene/builds';
import { getTankModel } from '../../src/data/tanks';
it('yt', () => { for (const [sp,n,t] of [['yellowtang',6,'g55'],['oscar',3,'g180'],['bluetang',3,'g125']]) for (const b of buildsFor([{species:sp,n}], getTankModel(t), Date.parse('2026-10-22'))) console.log(sp, t, b.id, b.setup.tech.rows.filter, b.setupUsd, Math.round(b.filtrationPct), b.gear[0]); });
