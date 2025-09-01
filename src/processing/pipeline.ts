import { z } from 'zod';
import { processData } from './businessLogic.js';

const payloadSchema = z.object({
  value: z.number(),
  window: z.number().int().positive().max(1000).optional(),
  history: z.array(z.number()).optional()
});

export function createPipeline() {
  return {
    async process(payload: unknown) {
      const input = payloadSchema.parse(payload);
      // Any async I/O (e.g., feature flags, lookups) would go here.
      return processData(input);
    }
  };
}
