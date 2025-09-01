# Realtime Node Service (TypeScript)

Low-latency, horizontally scalable, stateless WebSocket service. Ingests continuous data, applies business logic on the fly, and pushes results out immediately. Designed to scale with Redis Pub/Sub fan-out across instances.

## Features
- **Ultra-low latency** with `ws` (bare WebSocket server).
- **Horizontal scaling** via Redis Pub/Sub (publish once, all instances broadcast to connected clients).
- **Stateless**: No in-memory shared state between instances (instance ID used only for metrics/logs).
- **Pluggable business logic** in `src/processing/businessLogic.ts`.
- **Validation** using `zod` for inbound messages.
- **Robust logging** with `pino`.
- **Basic metrics** (latency and throughput) logged periodically.
- **Tests** with Vitest.
- **Docker** and `docker-compose` for local spin-up with Redis.

## Architecture
Each instance:
1. Accepts WebSocket connections.
2. Receives JSON messages from clients with shape `{ type: "data", payload: any }`.
3. Validates message, runs processing pipeline, publishes processed result to Redis channel.
4. Subscribes to the same Redis channel and broadcasts processed messages to *its* connected clients.
5. No shared state: instances can be scaled behind a load balancer.

## Local Setup
### Prerequisites
- Node.js 18.18+
- Redis (local or remote). Easiest: `docker-compose up -d`

### Install
```bash
npm install
```

### Environment Variables (`.env`)
- `PORT` (default `8080`): HTTP/WebSocket port.
- `REDIS_URL` (default `redis://localhost:6379`): Redis connection string.
- `AUTH_TOKEN` (optional): If set, clients must include `?token=...` during the WebSocket handshake.
- `BROADCAST_CHANNEL` (default `processed-events`): Redis Pub/Sub channel name.
- `LOG_LEVEL` (default `info`): pino log level.

### Run in Dev
```bash
npm run dev
```

### Build & Start
```bash
npm run build
npm start
```

### Docker (recommended for parity)
```bash
docker-compose up --build
```

### WebSocket Quick Test
With the server running:
```bash
# In one terminal, watch broadcasts
node -e "const WebSocket=require('ws');const ws=new WebSocket('ws://localhost:8080');ws.on('message',m=>console.log('BCAST',m.toString()));"

# In another, send data
node -e "const WebSocket=require('ws');const ws=new WebSocket('ws://localhost:8080');ws.on('open',()=>ws.send(JSON.stringify({type:'data',payload:{value:42}})));"
```

## Tests
```bash
npm test
```

## Scaling Notes
- Behind a TCP/HTTP LB (round-robin), add more identical instances.
- Redis Pub/Sub fans-out processed events to all instances to reach all connected clients.
- For very large fan-out, consider sharding channels or using NATS/Kafka later.

## Customize Business Logic
Edit `src/processing/businessLogic.ts`. Tests demonstrate expected behavior and input contracts.

## Security
- Optional token auth via query string during WS handshake.
- Input validation with `zod`.
- Backpressure and size limits on WS messages.

## Observability
- Logs: structured via pino.
- Periodic metrics log lines (per-minute throughput and p50/p95 latency estimates).
