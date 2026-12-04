import {readFileSync} from 'node:fs';
for (const f of process.argv.slice(2)) {
  const j = JSON.parse(readFileSync(f, 'utf8')); console.log('==', f.split(/[\/]/).pop(), j.mode, 'complete', j.complete, j.error ? j.error.slice(0, 160) : '');
  for (const r of j.records) { const c = r.counts; console.log(r.cycle, r.tSec + 's', 'heap', r.heapMiB, 'back', r.backingMiB, 'gtp', [r.gpuGeometries, r.gpuTextures, r.programs].join('/'), 'AB', c.ArrayBuffer, ((c.ArrayBufferBytes || 0) / 1048576).toFixed(1) + 'M', 'o3d', c.Object3D, 'mat', c.Material, 'geo', c.BufferGeometry, 'tex', c.Texture, 'cv', c.Canvas, 'img', c.Image, 'bmp', c.ImageBitmap, 'map', c.Map, 'set', c.Set); }
}
