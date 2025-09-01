import { describe, it, expect } from 'vitest';
import { processData } from '../src/processing/businessLogic.js';

describe('businessLogic', () => {
  it('computes SMA with default window', () => {
    const out = processData({ value: 10, history: [0, 5, 10, 15] });
    expect(out.window).toBe(5);
    expect(out.average).toBeCloseTo(8, 6);
  });

  it('respects custom window and clamps', () => {
    const out = processData({ value: 3, window: 2, history: [1] });
    expect(out.window).toBe(2);
    expect(out.average).toBeCloseTo(2, 6);
  });
});
