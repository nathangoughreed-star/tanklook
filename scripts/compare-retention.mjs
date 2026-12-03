// Usage: node compare-retention.mjs before.json after.json
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [a,b]=process.argv.slice(2).map(f=>JSON.parse(readFileSync(f,'utf8')));
assert(a?.complete&&b?.complete,'Both reports must be complete');
for(const k of ['scenes','fixtures','rounds','frames','settleMs','gpu']) assert.deepEqual(a[k],b[k],`${k} differs: not an equivalent comparison`);
const pct=(x,y)=>x>0?+(100*(y/x-1)).toFixed(1):null;
const row=(x,y)=>({scene:x.scene,beforeMedianMs:x.medianMs,afterMedianMs:y.medianMs,medianChangePct:pct(x.medianMs,y.medianMs),beforeP95Ms:x.p95Ms,afterP95Ms:y.p95Ms,p95ChangePct:pct(x.p95Ms,y.p95Ms),beforeResizeCalls:x.sizeCalls,afterResizeCalls:y.sizeCalls,beforeDrawCalls:x.drawCalls,afterDrawCalls:y.drawCalls,beforeTriangles:x.triangles,afterTriangles:y.triangles});
console.log('Animation CPU submission (not GPU timing):');
console.table(a.timings.map(x=>{const y=b.timings.find(y=>x.scene===y.scene);assert(y,`Missing scene ${x.scene}`);return row(x,y);}));
const refs=(x)=>x.records.filter(r=>r.index===0).map(r=>({round:r.round,heapMiB:+(r.heapUsedBytes/1048576).toFixed(2),backingMiB:r.backingStorageBytes==null?null:+(r.backingStorageBytes/1048576).toFixed(2),geometries:r.gpuGeometries,textures:r.gpuTextures,programs:r.programs,activeGeoMiB:+(r.activeGeometryBytes/1048576).toFixed(2),undo:r.history}));
console.log('Reference tank returns (before):');console.table(refs(a));
console.log('Reference tank returns (after):');console.table(refs(b));
console.log('Compare with an A/A repeat before interpreting gains. Retained counts are not VRAM bytes; intentional cache warm-up is not a leak.');
