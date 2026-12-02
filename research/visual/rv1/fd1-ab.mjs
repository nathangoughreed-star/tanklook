// FD1: relief / sheen cost, alternate frames. a = flag(s) off, b = on; delta = on - off. Flips the shader uniforms only
// (FXU), so no rebuild sits between the frames; the first entry just preloads the module.
const set = (r, s) => `const U = window.__FXU; if (U) { U.uFxRelief.value = ${r}; U.uFxSheen.value = ${s}; }`;
const pre = `import('/src/render/fx.ts').then(m => { window.__FXU = m.FXU; });`;
export default [
  { name: 'preload', a: pre, b: pre },
  { name: 'relief', a: set(0, 0), b: set(1, 0) },
  { name: 'sheen', a: set(0, 0), b: set(0, 1) },
  { name: 'both', a: set(0, 0), b: set(1, 1) },
];
