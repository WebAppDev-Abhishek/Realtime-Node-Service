import Redis from 'ioredis';
import { logger } from './utils/logger.js';
import { env } from './utils/env.js';

export function initPubSub(redisUrl: string, channel: string) {
  const pub = new Redis(redisUrl, { lazyConnect: true, maxRetriesPerRequest: 2 });
  const sub = new Redis(redisUrl, { lazyConnect: true, maxRetriesPerRequest: 2 });

  pub.on('error', (err) => logger.error({ err }, 'redis_pub_error'));
  sub.on('error', (err) => logger.error({ err }, 'redis_sub_error'));

  async function connect() {
    await Promise.all([pub.connect(), sub.connect()]);
    await sub.subscribe(channel);
    logger.info({ channel }, 'redis_connected');
  }

  connect().catch((e) => {
    logger.error({ e }, 'redis_connect_failed');
    process.exit(1);
  });

  return {
    publisher: {
      publish: async (message: string) => {
        await pub.publish(channel, message);
      }
    },
    subscriber: sub
  };
}
