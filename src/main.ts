import './style.css';
import { applyScopeToDom } from './ui/scopeDom';
// Build-B fish art is no longer awaited here (lane FD, 2026-11-25): the shell starts at once and src/art/liveFish.ts loads the live fish
// a scene holds while the viewer's first build waits for them. No top-level await in this file (scripts/size-budget.mjs checks).
applyScopeToDom();   // AQ1: aquarium-only wording (src/scope.ts)

function webglAvailable() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch { return false; }
}

// the version on screen: build number (rises with every push), with its date and commit on hover
const build = document.getElementById('build');
if (build) { build.textContent = `build ${__BUILD__.n}`; build.title = `Build ${__BUILD__.n}, ${__BUILD__.date} (${__BUILD__.sha})`; }

// installable app + offline after one visit (lane W, public/sw.js); not on the dev server, where it would cache HMR files
// R393: once the page is quiet the worker saves every file the app can reach (lazy chunks, baked pictures, about 9 MB; sw.js precache), so it opens offline whole.
// Phones get it too (no Data Saver / 2G skip, Nathan 2026-12-16). When a save finishes the worker says so and the person is told once.
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => {
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type !== 'offline-ready') return;
    try { if (localStorage.getItem('tanklook.offlineNotice')) return; localStorage.setItem('tanklook.offlineNotice', '1'); } catch { return; }   // once ever; no storage, no message
    const t = document.createElement('div'); t.className = 'toast fstatus'; t.setAttribute('role', 'status');
    t.innerHTML = '<span>Saved for offline use: TankLook now opens and builds tanks with no connection. Settings > Offline use can also save every animal\'s pictures.</span><button type="button" class="btn icon ghost" aria-label="Dismiss">\u00d7</button>';
    t.querySelector('button')!.onclick = () => t.remove(); setTimeout(() => t.remove(), 15000);
    const app = document.querySelector('.ui2app'); if (app) app.after(t); else document.body.append(t);
  });
  void navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then((reg) => {
    const go = () => reg.active?.postMessage({ type: 'precache' });
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 15000 }); else setTimeout(go, 8000);
  }).catch(() => {});
});

const view = document.getElementById('view')!;
if (!webglAvailable()) {
  view.innerHTML = '<p class="nojs">Your browser or device has WebGL turned off, so the tank can\'t be drawn. Try a current Chrome, Edge, Firefox or Safari.</p>';
} else {
  void import('./shell/boot').then(m => m.bootShell()).catch(e => {   // SG1: a failed start says so (it used to leave a blank page); the page's own markup is still there unless boot got as far as removing it
    console.error(e);
    document.body.dataset.ui2 = 'failed';
    const p = document.createElement('p'); p.className = 'nojs'; p.setAttribute('role', 'alert');
    p.textContent = 'TankLook could not start. If this browser is blocking site data, allow it for this page and reload; otherwise reload, or try a current Chrome, Edge, Firefox or Safari.';
    (document.getElementById('view') ?? document.body).replaceChildren(p);
  }); // the shell, its own lazy chunk (lane S1; default since UF1, 2026-11-15). The old UI and its ?ui=1 entry were deleted 2026-11-26 (lane FD)
}
