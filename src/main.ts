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
// R393: saving the app for offline use is the person's choice (a question on the first visit, then Settings > Offline use); nothing downloads before they say yes. src/shell/offlineSave.ts, public/sw.js
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => {
  void navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(() => import('./shell/offlineSave')).then((m) => m.initOffline()).catch(() => {});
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
