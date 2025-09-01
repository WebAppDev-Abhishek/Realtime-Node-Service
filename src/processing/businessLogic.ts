/**
 * Example business logic: a simple moving average (SMA) calculator.
 * Stateless across instances; state is carried in input if needed.
 * Replace/extend this with your domain-specific processing.
 */
export type SMAInput = { value: number, window?: number, history?: number[] };
export type SMAOutput = { value: number, average: number, window: number };

export function processData(input: SMAInput): SMAOutput {
  const w = Math.max(1, Math.min(1000, input.window ?? 5));
  const hist = Array.isArray(input.history) ? input.history.slice(-w + 1) : [];
  const series = [...hist, input.value];
  const avg = series.reduce((a, b) => a + b, 0) / series.length;
  return { value: input.value, average: Number(avg.toFixed(6)), window: w };
}
