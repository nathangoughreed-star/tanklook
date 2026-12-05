import { RESPONSE } from './mod/lightneeds.ts';
import { fits, whyNot, plantFit, gateFits } from './mod/plantfit.ts';
import fs from 'fs';
const plants = Object.keys(RESPONSE), cares=['low','ferts','co2'], pars=[10,15,20,25,30,40,50,65,80,100,150];
const inp=(care,par)=>({par, co2: care==='co2'?'inject':'none', liquid: care!=='low', rootTabs: care!=='low', substrate:'sand'});
const cells=[], groups={};
for (const v of plants) for (const care of cares) for (const par of pars) {
  const w=whyNot(v,par,care), r=plantFit(v,inp(care,par)), live=!w, gate=gateFits(r.state);
  if (live===gate) continue;
  let liveWhy = w ? (w.kind==='care' ? (w.text.includes('CO2')?'live:needs CO2':'live:needs ferts') : (w.text.includes('too bright')?'live:too bright':'live:too dim')) : 'live:fits';
  let gateWhy = gate ? `gate:${r.state}` : r.state==='struggles' ? 'gate:struggles('+r.reasons.map(x=>x.startsWith('needs at least')?'floor':x.includes('root tabs')?'root tabs':x.includes('liquid')?'liquid ferts':x.includes('CO2')?'CO2':x).join('+')+')' : `gate:${r.state}(${r.reasons.join(';')})`;
  const key=`${v}|${liveWhy}|${gateWhy}`;
  (groups[key]??=[]).push(`${care}@${par}`);
  cells.push({plant:v,care,par,live,gate,liveWhy:w?.text??null,gateState:r.state,gateWhy:r.reasons});
}
fs.writeFileSync('cells216.json', JSON.stringify(cells));
const out=Object.entries(groups).map(([k,a])=>({k,n:a.length,cells:a.join(' ')}));
fs.writeFileSync('groups.json', JSON.stringify(out,null,1));
console.log(cells.length, out.length); for (const g of out) console.log(g.n, g.k, '::', g.cells);
