// @ts-nocheck
import { it } from 'vitest';
import { buildsFor } from '../../src/scene/builds';
import { getTankModel } from '../../src/data/tanks';
import { optionCost, singleFilter, techOf } from '../../src/scene/tech';
it('c', () => { const a=[{species:'mystery',n:12}], bs=buildsFor(a, getTankModel('g5'), Date.parse('2026-10-23')), S=bs.find(b=>b.id==='balanced').setup, t=techOf(S);
  const m=r=>Math.round((r.lo+r.mode+r.hi)/3);
  for (const k of ['sump','canister']) { const c=optionCost(S,'filter',k,{tech:singleFilter(t,{kind:k})}); console.log('COST',k,'total',m(c.setup),c.parts.map(p=>`${p.label} $${m(p.setup)}`).join(', '),'kWh',c.kwhMo.toFixed(1)); } });
