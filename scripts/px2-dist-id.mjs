// Identity of a measured build: the artifact hash of a dist folder (sha256 over every file's relative path and bytes, sorted) plus the source SHA it was built from.
// Source SHA: --src-sha <sha> or env PX2_SRC_SHA; otherwise `git rev-parse HEAD` of the directory the harness runs in (recorded with srcShaFrom = 'cwd HEAD', which is only right if the dist was
// built from that checkout without later commits: pass --src-sha whenever in doubt). Every PX2 benchmark records this in each run file and the Measurement record quotes it.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const walk = (d, out = []) => { for (const n of readdirSync(d).sort()) { const p = join(d, n); statSync(p).isDirectory() ? walk(p, out) : out.push(p); } return out; };

export function distId(dist, srcShaArg) {
  const h = createHash('sha256'); let files = 0, bytes = 0;
  for (const f of walk(dist)) { const b = readFileSync(f); h.update(relative(dist, f).replace(/\\/g, '/')); h.update('\0'); h.update(b); files++; bytes += b.length; }
  let srcSha = srcShaArg || process.env.PX2_SRC_SHA || '', from = srcShaArg ? '--src-sha' : process.env.PX2_SRC_SHA ? 'PX2_SRC_SHA' : 'cwd HEAD';
  if (!srcSha) { try { srcSha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { srcSha = 'unknown'; from = 'unavailable'; } }
  return { dist, srcSha, srcShaFrom: from, files, bytes, sha256: h.digest('hex') };
}
