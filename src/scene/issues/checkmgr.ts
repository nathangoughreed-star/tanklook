// QA40 (R373): the `?checkmgr` flag for the System Evaluation screen. Default OFF; nothing reads it until step 3. Same pattern as needwarn.ts / nitrateFlag.ts.
export function checkMgrOn(search: string = typeof location === 'undefined' ? '' : location.search): boolean {
  if (typeof window !== 'undefined') { const o = (window as unknown as { __checkMgr?: boolean }).__checkMgr; if (o !== undefined) return o; }
  const v = new URLSearchParams(search).get('checkmgr');
  return v !== null && v !== '0' && v !== 'false' && v !== 'off';
}
