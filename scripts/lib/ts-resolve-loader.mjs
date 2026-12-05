// Node ESM loader hooks so a plain `node` script can import the repo's TypeScript modules with no install and no build:
// extensionless relative imports resolve to .ts / /index.ts / .json, and JSON becomes an ES module (default export).
// Node's own type stripping (>= 22.18 / 24) does the TS part. Usage: see scripts/lib/ts-register.mjs.
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

export async function resolve(specifier, context, next) {
  if (/^\.{1,2}\//.test(specifier) && context.parentURL?.startsWith('file:') && !/\.(m?js|ts|json)$/.test(specifier)) {
    const base = new URL(specifier, context.parentURL);
    const p = fileURLToPath(base);
    for (const c of [p + '.ts', p + '.json', p + '/index.ts']) if (fs.existsSync(c) && fs.statSync(c).isFile()) return { url: pathToFileURL(c).href, shortCircuit: true };
  }
  if (/^\.{1,2}\/.*\.json$/.test(specifier) && context.parentURL?.startsWith('file:')) {
    return { url: new URL(specifier, context.parentURL).href, shortCircuit: true };
  }
  return next(specifier, context);
}
export async function load(url, context, next) {
  if (url.startsWith('file:') && url.endsWith('.json')) {
    return { format: 'module', source: 'export default ' + fs.readFileSync(fileURLToPath(url), 'utf8') + ';', shortCircuit: true };
  }
  return next(url, context);
}
