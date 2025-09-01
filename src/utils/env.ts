function getenv(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined) throw new Error(`Missing env: ${name}`);
  return v;
}

export const env = {
  PORT: Number(getenv('PORT', '8080')),
  REDIS_URL: getenv('REDIS_URL', 'redis://localhost:6379'),
  AUTH_TOKEN: process.env['AUTH_TOKEN'],
  BROADCAST_CHANNEL: getenv('BROADCAST_CHANNEL', 'processed-events'),
  LOG_LEVEL: getenv('LOG_LEVEL', 'info')
};
