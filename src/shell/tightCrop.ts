/** R396: species card pictures are cropped to the visible pixels (alpha bounding box plus a small margin), so the animal fills the frame.
 *  Deterministic: no per-species tuning. The crop is the same aspect as the cropped pixels (never stretched); fins and barbels are inside the box by construction. */
const done = new Map<string, string>();      // source url -> cropped data url ('' = keep the original)
const pending = new Map<string, Promise<string>>();
const ALPHA_MIN = 6;                         // 0-255: ignore faint antialias / shadow haze
const MARGIN = 0.03;                         // of the longer side, each edge

/** Pure: bounding box of pixels with alpha above the threshold, or null if the picture is empty. */
export function alphaBox(data: Uint8ClampedArray | number[], w: number, h: number, min = ALPHA_MIN): { x0: number; y0: number; x1: number; y1: number } | null {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (data[(y * w + x) * 4 + 3] > min) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  return x1 < 0 ? null : { x0, y0, x1: x1 + 1, y1: y1 + 1 };
}

/** Pure: the box grown by the margin and clamped to the picture. */
export function paddedBox(b: { x0: number; y0: number; x1: number; y1: number }, w: number, h: number, margin = MARGIN) {
  const m = Math.max(2, Math.round(Math.max(b.x1 - b.x0, b.y1 - b.y0) * margin));
  return { x0: Math.max(0, b.x0 - m), y0: Math.max(0, b.y0 - m), x1: Math.min(w, b.x1 + m), y1: Math.min(h, b.y1 + m) };
}

export function cachedCrop(src: string): string | undefined { return done.get(src); }

/** Resolves to the cropped data URL, or '' when the original should be used (empty picture, no canvas, load error). */
export function tightCrop(src: string): Promise<string> {
  const have = done.get(src); if (have !== undefined) return Promise.resolve(have);
  let p = pending.get(src);
  if (!p) {
    p = new Promise<string>(resolve => {
      const img = new Image();
      img.onload = () => {
        let out = '';
        try {
          const w = img.naturalWidth, h = img.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h;
          const x = c.getContext('2d'); if (!x) throw new Error('no canvas');
          x.drawImage(img, 0, 0);
          const box = alphaBox(x.getImageData(0, 0, w, h).data, w, h);
          if (box) {
            const b = paddedBox(box, w, h), cw = b.x1 - b.x0, ch = b.y1 - b.y0;
            if (cw < w - 2 || ch < h - 2) { const o = document.createElement('canvas'); o.width = cw; o.height = ch; o.getContext('2d')!.drawImage(c, b.x0, b.y0, cw, ch, 0, 0, cw, ch); out = o.toDataURL('image/webp', 0.92); if (!out.startsWith('data:image/webp')) out = o.toDataURL('image/png'); }
          }
        } catch { out = ''; }
        done.set(src, out); pending.delete(src); resolve(out);
      };
      img.onerror = () => { done.set(src, ''); pending.delete(src); resolve(''); };
      img.src = src;
    });
    pending.set(src, p);
  }
  return p;
}
