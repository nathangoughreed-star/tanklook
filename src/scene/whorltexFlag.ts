// PL9 (R331): the ?whorltex flag, default OFF. On: hornwort and anacharis draw their leafy stems as crossed texture cards cut from the
// painted whorl strips (public/art/plants/leaves.webp, types hornwort / anacharis) instead of one small leaf per whorl member.
// `window.__whorlTex` overrides the URL (tests, the harness).
export function whorlTexOn(search: string = typeof location === 'undefined' ? '' : location.search): boolean {
  const w = (globalThis as unknown as { __whorlTex?: boolean }).__whorlTex; if (w !== undefined) return w;
  const v = new URLSearchParams(search).get('whorltex');
  return v !== null && v !== '0' && v !== 'false' && v !== 'off';
}
