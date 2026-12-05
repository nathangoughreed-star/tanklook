// Bundle a src/**/*.ts entry with rolldown (TypeScript, JSON, vite-style globs left as-is) so a plain node script can call the REAL engine modules
// (no vite build, no vitest, no browser). rolldown is found in this checkout's node_modules, else in GB_NODE_MODULES (the shared folder's).
// Usage: const { load } = await import('./lib/bundle-src.mjs'); const m = await load('src/shell/logic/checks.ts');
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const roots = [process.env.GB_NODE_MODULES, path.resolve('node_modules'), 'C:/Users/nreed/Glass Box/node_modules'].filter(Boolean);
export async function load(entry, extra = {}) {
  const nm = roots.find(r => fs.existsSync(path.join(r, 'rolldown/package.json')));
  if (!nm) throw new Error('rolldown not found: set GB_NODE_MODULES to a node_modules folder that has it');
  const { rolldown } = await import(pathToFileURL(path.join(nm, 'rolldown/dist/index.mjs')).href);
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'b15-'));
  const b = await rolldown({ input: path.resolve(entry), platform: 'node', logLevel: 'silent', resolve: { modules: ['node_modules', nm] }, ...extra });
  await b.write({ dir: out, format: 'esm', entryFileNames: 'bundle.mjs' });
  return import(pathToFileURL(path.join(out, 'bundle.mjs')).href);
}
