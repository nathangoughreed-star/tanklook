// R300 / PO1 family A (invisible optimization candidate, flag `?po1=unicache`, default OFF): skip re-sending a vector uniform whose
// values are exactly what the same program location already holds.
// Why: three.js uploads every uniform of a material's program whenever the material (or program) changes between draws, and its
// ARRAY uniforms (vec3 / vec4 / float arrays: the lit shader's emitter, shade and clip arrays, the jets) have no equality check,
// so ~2000 draws a frame re-send the same several hundred floats each (profile: uniform3fv / 4fv / 1fv + upload = 10-20 ms of CPU a frame,
// research/perf/po1/fishprofile.log). A GL uniform lives in its program, so identical data to the same location is a no-op for the picture.
// Exact compare, no tolerance. A relinked program gets new locations (a new key), a lost context resets everything (cache cleared).
export function installUniformCache(gl: WebGL2RenderingContext, canvas?: HTMLCanvasElement) {
  const last = new WeakMap<WebGLUniformLocation, Float32Array>();
  const stats = { calls: 0, skipped: 0 };
  (globalThis as unknown as { __po1uni?: typeof stats }).__po1uni = stats;
  for (const name of ['uniform1fv', 'uniform2fv', 'uniform3fv', 'uniform4fv'] as const) {
    const orig = gl[name].bind(gl) as (loc: WebGLUniformLocation | null, v: Float32List) => void;
    (gl as unknown as Record<string, unknown>)[name] = function (loc: WebGLUniformLocation | null, v: Float32List, ...rest: unknown[]) {
      if (loc && rest.length === 0 && v && typeof v.length === 'number') {
        stats.calls++;
        let p = last.get(loc);
        if (p && p.length === v.length) {
          let same = true;
          for (let i = 0; i < p.length; i++) if (p[i] !== v[i]) { same = false; break; }
          if (same) { stats.skipped++; return; }
          p.set(v as ArrayLike<number>);
        } else { p = new Float32Array(v as ArrayLike<number>); last.set(loc, p); }
      }
      return orig(loc, v);
    };
  }
  canvas?.addEventListener('webglcontextlost', () => { /* locations die with the context; the WeakMap entries are unreachable */ });
}
