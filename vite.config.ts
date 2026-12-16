import { defineConfig } from 'vitest/config';
import { BUILD } from './scripts/build-info.mjs';
import { modelVersions } from './scripts/model-versions-plugin.mjs';
import { shots } from './scripts/shots-plugin.mjs';
import { offlineList } from './scripts/offline-list-plugin.mjs';

// Relative base so the build works at any GitHub Pages sub-path (user.github.io/<repo>/).
// Two pages: the app (index.html) and the model review sheet (review.html).
// `vite build --mode single` is the zero-install file's own pass (scripts/build-single.mjs inlines it): the app entry only,
// every dynamic import folded into one script and every asset (the example thumbnails) inlined as a data: URL, so nothing
// is left to fetch from disk. A second entry (review.html) is what
// split three.js into shared chunks and broke the single file at d67ac73.
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  const input: Record<string, string> = single ? { main: 'index.html' } : { main: 'index.html', review: 'review.html' };
  return {
    base: './',
    // version.json: the deployed build, so scripts/live-status.mjs can tell "merged" from "live" without anyone checking by hand.
    plugins: [shots(), modelVersions(), ...(single ? [] : [offlineList()]), { name: 'version-json', apply: 'build', generateBundle() { if (!single) this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(BUILD) }); } }],
    define: { __BUILD__: JSON.stringify(BUILD) },
    // Dev server: scan only the two pages for dependencies and watch only this checkout. Left to its default, Vite walks every
    // .html under the root, including the hundreds of .claude/worktrees/* checkouts, and hung in "scanning dependencies" (2026-11-26).
    optimizeDeps: { entries: ['index.html', 'review.html'] },
    server: { watch: { ignored: ['**/.claude/**', '**/aquascape/**', '**/handoff/**', '**/dist*/**', '**/.assistant-data/**'] },
      // AI1: the private local assistant endpoint (tools/assistant/server.mjs, 127.0.0.1 only); dev server only, never part of a build
      proxy: { '/assistant-api': 'http://127.0.0.1:8787' } },
    build: {
      target: 'es2022', chunkSizeWarningLimit: single ? 3000 : 900,
      ...(single ? { outDir: 'dist-single/.build', emptyOutDir: true, modulePreload: false, assetsInlineLimit: 1e8 } : {}),
      rollupOptions: { input, ...(single ? { output: { codeSplitting: false } } : {}) },
    },
    // Discovery: only this checkout's test/ (local runs also saw .claude/worktrees/* and aquascape/*, which CI never has).
    // Timeouts: the scene-building tests take seconds on a quiet machine and 5 s default timed out under load (2-core CI runner).
    // Per-test/describe timeouts are NOT set in the files: a lower one (60 s / 30 s) silently overrode this and flaked under full-suite load (growth, reef, snake, spider).
    test: { environment: 'node', include: ['test/**/*.test.ts'], exclude: ['**/node_modules/**', '.claude/**', 'aquascape/**', 'dist*/**'], testTimeout: 120000, hookTimeout: 60000 },
  };
});
