import { describe, it, expect } from 'vitest';
import { FX_DEFAULT, parseFx } from '../src/render/fx';
import { GLOSS, glossOf, SHEEN_GLSL } from '../src/render/sheen';

describe('RR4 sheen', () => {
  it('is on by default (2026-12-02, R274) and switched off by ?fx=-sheen', () => {
    expect(FX_DEFAULT.sheen).toBe(true);
    expect(parseFx('-sheen').sheen).toBe(false);
    expect(parseFx(null).sheen).toBe(true);
    expect(parseFx('sheen').sheen).toBe(true);
    expect(parseFx('none').sheen).toBe(false);
  });
  it('maps stand finishes to strengths (matte none, satin < gloss)', () => {
    expect(glossOf('matte')).toBe(0);
    expect(glossOf('satin')).toBe(GLOSS.satin);
    expect(glossOf('gloss')).toBeGreaterThan(glossOf('satin'));
    expect(glossOf(undefined, GLOSS.hood)).toBe(GLOSS.hood);
  });
  it('keeps the shared GLSL to one function with one texture read', () => {
    expect(SHEEN_GLSL.match(/texture2D/g)?.length).toBe(1);
  });
});
