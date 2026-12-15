// Scratch/test stub for the exchange scripts: ONLY the PR #3 comments URL answers (from the file named by FAKE_COMMENTS); every other network call throws.
import { readFileSync, existsSync } from 'node:fs';
globalThis.fetch = async (url) => {
  if (/api\.github\.com\/repos\/.*\/issues\/3\/comments/.test(String(url))) {
    const f = process.env.FAKE_COMMENTS; const body = f && existsSync(f) ? readFileSync(f, 'utf8') : '[]';
    return new Response(body, { status: 200, headers: { 'content-type': 'application/json' } });
  }
  throw new Error('network blocked by test stub: ' + url);
};
