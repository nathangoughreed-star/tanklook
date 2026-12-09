export interface GpuCov { total: number; valid: number; disjoint: number; lost: number; byCond: Record<number, { total: number; valid: number; disjoint: number; lost: number }> }
export function makeGpuQueue(gl: any, ext: any, L: { gpu: (number | null)[] }, cov: Partial<GpuCov>, maxPending?: number): {
  add(q: unknown, k: number, c: number): void;
  drain(): void;
  pending(): number;
  finish(tick: () => Promise<void>, maxTicks?: number): Promise<void>;
};
