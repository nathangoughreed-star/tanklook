// R380: transient "hit marker" where a tap on the glass registered (only drawn under ?cbend): a ring that grows and fades in 0.5 s. Plain DOM, fixed position, pointer-events none, so it works on desktop and 412 px touch.
export function hitMarker(clientX: number, clientY: number, host: HTMLElement = document.body): HTMLElement {
  const el = document.createElement('div'); el.className = 'tl-hit-marker';
  const px = Math.round(Math.min(window.innerWidth, window.innerHeight) < 600 ? 44 : 36);
  el.style.cssText = `position:fixed;left:${clientX}px;top:${clientY}px;width:${px}px;height:${px}px;margin:${-px / 2}px 0 0 ${-px / 2}px;border:3px solid #fff;border-radius:50%;box-shadow:0 0 0 2px rgba(20,60,90,.7),0 0 10px rgba(255,255,255,.8);pointer-events:none;z-index:9999;opacity:.95;transform:scale(.3)`;
  host.appendChild(el);
  if (typeof el.animate === 'function') { const a = el.animate([{ transform: 'scale(.3)', opacity: 0.95 }, { transform: 'scale(1.25)', opacity: 0 }], { duration: 500, easing: 'ease-out' }); a.onfinish = () => el.remove(); } else setTimeout(() => el.remove(), 500);
  return el;
}
