import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import { initPubSub } from './pubsub.js';
import { createPipeline } from './processing/pipeline.js';
import { IncomingMessage } from 'http';
import { z } from 'zod';
import { env } from './utils/env.js';
import { logger } from './utils/logger.js';
import { metrics } from './metrics/latency.js';
import { nanoid } from 'nanoid';

const instanceId = nanoid(8);
logger.info({ instanceId }, "Booting realtime node service");

const server = createServer();

const wss = new WebSocketServer({
  server,
  perMessageDeflate: false, // reduces latency at the cost of bandwidth
  maxPayload: 1024 * 1024 // 1MB
});

const messageSchema = z.object({
  type: z.literal('data'),
  payload: z.any()
});

const { publisher, subscriber } = await initPubSub(env.REDIS_URL, env.BROADCAST_CHANNEL);

const pipeline = createPipeline();

// Fan-out from Redis to connected clients
subscriber.on('message', (_channel, msg) => {
  for (const client of wss.clients) {
    if (client.readyState === client.OPEN) client.send(msg);
  }
});

// Optional token auth
function isAuthorized(req: IncomingMessage): boolean {
  if (!env.AUTH_TOKEN) return true;
  try {
    const url = new URL(req.url || '', `http://${req.headers.host}`);
    return url.searchParams.get('token') === env.AUTH_TOKEN;
  } catch {
    return false;
  }
}

wss.on('connection', (ws, req) => {
  if (!isAuthorized(req)) {
    ws.close(4401, 'unauthorized');
    return;
  }

  ws.on('message', async (raw: Buffer) => {
    const start = performance.now();
    try {
      const text = raw.toString('utf8');
      if (text.length > 1024 * 1024) throw new Error('payload too large');

      const parsed = JSON.parse(text);
      const input = messageSchema.parse(parsed);

      const result = await pipeline.process(input.payload);

      const out = JSON.stringify({
        type: 'processed',
        meta: { instanceId, ts: Date.now() },
        payload: result
      });

      await publisher.publish(out);
      const end = performance.now();
      metrics.observeLatency(end - start);
      metrics.incProcessed();
    } catch (err: any) {
      logger.warn({ err: err?.message }, 'processing_failed');
      ws.send(JSON.stringify({
        type: 'error',
        error: 'bad_request',
        message: err?.message ?? 'invalid input'
      }));
    }
  });

  ws.on('error', (err) => logger.error({ err }, 'ws_error'));
});

server.on('request', (_req, res) => {
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify({
    ok: true,
    instanceId,
    metrics: metrics.snapshot()
  }));
});

server.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, 'listening');
});

// Periodic metrics log
setInterval(() => {
  const snap = metrics.snapshotAndReset();
  logger.info({ instanceId, metrics: snap }, 'metrics_minute');
}, 60_000).unref();
