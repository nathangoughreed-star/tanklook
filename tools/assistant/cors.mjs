// AI1/R299: which web pages may talk to the local bridge. The bridge is bound to 127.0.0.1, but any website the owner visits could
// try to call it, so every browser request must carry an allowed Origin AND the owner token. CORS headers are only ever sent
// to an allowed origin, so a page from anywhere else cannot even read the health answer.
const ALLOWED = [/^https:\/\/(www\.)?tanklook\.com$/, /^http:\/\/localhost(:\d+)?$/, /^http:\/\/127\.0\.0\.1(:\d+)?$/];
export const allowedOrigin = o => typeof o === 'string' && ALLOWED.some(r => r.test(o));

/** Headers for an allowed origin; {} for anything else. Allow-Private-Network answers Chromium's private-network-access preflight
 *  (a public https page calling a loopback address). */
export function corsHeaders(origin) {
  if (!allowedOrigin(origin)) return {};
  return {
    'access-control-allow-origin': origin, vary: 'Origin',
    'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'authorization, content-type',
    'access-control-allow-private-network': 'true', 'access-control-max-age': '600',
  };
}
