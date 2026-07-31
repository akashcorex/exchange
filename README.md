# Nexus Exchange

Spot trading exchange with order book matching, WebSocket depth, and a Nexus-branded shadcn/ui frontend.

## Stack

| Service | Port | Runtime |
|---------|------|---------|
| API | 3000 | Bun |
| WebSocket | 3001 | Bun |
| Frontend | 3002 | Bun + Next.js |
| Engine | — | Bun |
| DB worker | — | Bun |
| Market maker | — | Bun |

## Prerequisites

- [Bun](https://bun.sh)
- Docker Desktop

## 1. Infrastructure

```bash
cd docker
docker compose up -d
```

## 2. Install (all services)

```bash
for dir in engine api ws db mm frontend; do
  (cd $dir && bun install)
done
```

## 3. Seed database (once)

```bash
cd db && bun run seed:db
```

## 4. Run everything (one command)

From the project root:

```bash
bun run dev
```

This starts engine, API, WebSocket, DB worker, market maker, and frontend in one terminal. Press `Ctrl+C` to stop all services.

Or start Docker + install + seed in one go:

```bash
bun run docker:up
bun run install:all
bun run seed:db   # first time only
bun run dev
```

## 5. Open

- UI: http://localhost:3002
- Trade: http://localhost:3002/trade/TATA_INR
- API depth: http://localhost:3000/api/v1/depth?symbol=TATA_INR

## UI

The frontend uses **shadcn/ui** components with a Nexus-specific dark theme (buy/sell colors, card-based layout, order book, chart terminal).
