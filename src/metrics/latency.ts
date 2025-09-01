// Lightweight rolling metrics
function percentile(arr: number[], p: number): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
}

const state = {
  latencies: [] as number[],
  processed: 0,
};

export const metrics = {
  observeLatency(ms: number) {
    if (Number.isFinite(ms)) state.latencies.push(ms);
    if (state.latencies.length > 5000) state.latencies.splice(0, state.latencies.length - 2500);
  },
  incProcessed() { state.processed++; },
  snapshot() {
    return {
      processed: state.processed,
      p50_ms: percentile(state.latencies, 50),
      p95_ms: percentile(state.latencies, 95),
      samples: state.latencies.length
    };
  },
  snapshotAndReset() {
    const snap = this.snapshot();
    state.latencies.length = 0;
    state.processed = 0;
    return snap;
  }
};
