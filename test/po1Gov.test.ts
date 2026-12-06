import { describe, expect, it } from 'vitest';
import { GOV_DEFAULT_MS, GOV_PO1_MS, PO1_GOV_MS, govBudgetFor } from '../src/render/po1';

const readFileSync = (globalThis as unknown as { process: { getBuiltinModule(n: string): { readFileSync(p: string, e: string): string } } }).process.getBuiltinModule('fs').readFileSync;

describe('R300 PO1 ?po1=gov20', () => {
  it('is off by default: no address, no po1 param, node import all give the 26 ms governor budget', () => {
    expect(GOV_DEFAULT_MS).toBe(26);
    expect(PO1_GOV_MS).toBe(26);
    for (const s of [undefined, null, '', '?x=1', '?fx=-shadows', '?po1=']) expect(govBudgetFor(s)).toBe(26);
  });
  it('gov20 (alone or in a list) sets the budget to 20 ms and nothing else', () => {
    expect(GOV_PO1_MS).toBe(20);
    expect(govBudgetFor('?po1=gov20')).toBe(20);
    expect(govBudgetFor('?x=1&po1=GOV20')).toBe(20);
    expect(govBudgetFor('?po1=foo,gov20')).toBe(20);
  });
  it('the other experiments are not landed: they leave the budget at 26', () => {
    for (const q of ['gov16', 'gov0', 'gov200', 'grain8', 'cad', 'unicache', 'grain8,cad']) expect(govBudgetFor('?po1=' + q)).toBe(26);
  });
  it('the viewer reads only this budget, and the flag is read nowhere else', () => {
    const v = readFileSync('src/render/viewer.ts', 'utf8');
    expect(v).toMatch(/govBudget = PO1_GOV_MS;/);
    expect(v).not.toMatch(/PO1\./);
    expect(readFileSync('src/render/po1.ts', 'utf8')).not.toMatch(/grain8:|unicache:|cad:/);
  });
});
