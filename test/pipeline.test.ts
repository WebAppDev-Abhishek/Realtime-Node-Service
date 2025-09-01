import { describe, it, expect } from 'vitest';
import { createPipeline } from '../src/processing/pipeline.js';

describe('pipeline', () => {
  it('validates and processes payload', async () => {
    const p = createPipeline();
    const res = await p.process({ value: 5, window: 5, history: [1,2,3,4] });
    expect(res.average).toBeCloseTo(3, 6);
  });

  it('throws on invalid payload', async () => {
    const p = createPipeline();
    await expect(p.process({ bad: true } as any)).rejects.toBeTruthy();
  });
});
