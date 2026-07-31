# Nexus Exchange

A spot trading exchange with real-time order book matching, WebSocket market data, and a Nexus-branded dark-themed trading terminal.

## Overview

Nexus Exchange is a modular, event-driven cryptocurrency spot exchange built entirely on [Bun](https://bun.sh). It supports limit order placement, order book depth streaming, trade execution, kline/candlestick generation, and a market maker for liquidity simulation. The frontend is a Next.js application styled with shadcn/ui and Tailwind CSS.

## Architecture

The exchange is split into six independent services that communicate via Redis pub/sub and lists:

![Nexus Exchange Architecture](./architecture.png)

### Service Breakdown

| Service | Port | Responsibility | Runtime |
|---------|------|----------------|---------|
| **API** | `3000` | HTTP REST endpoints for orders, depth, trades, klines, tickers, and market maker controls. | Bun + Express |
| **WebSocket** | `3001` | Real-time WebSocket server for order book depth and trade broadcasts. | Bun + `ws` |
| **Frontend** | `3002` | Next.js trading UI with order entry, depth visualization, charting, and recent trades. | Bun + Next.js |
| **Engine** | — | Core order matching engine. Consumes messages from Redis, maintains order books, balances, and emits fills. | Bun |
| **DB Worker** | — | Persists trades into TimescaleDB and schedules kline (candlestick) materialized view refreshes. | Bun + Prisma |
| **Market Maker** | — | Automatically places/cancels limit orders around a simulated price to keep the book liquid. | Bun |

### Infrastructure

| Service | Port | Image |
|---------|------|-------|
| TimescaleDB | `5433` | `timescale/timescaledb:latest-pg12` |
| Redis | `6380` | `redis:8-alpine` |

### Data Flow

1. **Client** places an order via `POST /api/v1/order`.
2. **API** pushes the order into the Redis `messages` list and awaits a response on a unique Redis channel.
3. **Engine** pops the message, matches it against the order book, updates balances, and publishes the result back to the API’s channel.
4. On a fill, **Engine** also pushes a `TRADE_ADDED` event to the Redis `db_processor` list and broadcasts depth updates via the WebSocket pub/sub layer.
5. **DB Worker** pops `TRADE_ADDED` events and writes them to TimescaleDB.
6. **WebSocket** subscribers receive real-time order book depth and trade updates.
7. **Market Maker** periodically reads open orders via the API and rebalances bids/asks around a moving price.

## Tech Stack

- **Runtime:** [Bun](https://bun.sh) (fast JavaScript runtime, bundler, test runner)
- **API:** Express.js, `redis` client
- **WebSocket:** `ws` library
- **Engine:** Custom in-memory order book with snapshot recovery
- **Database:** TimescaleDB (PostgreSQL extension) via Prisma ORM
- **Cache / Message Bus:** Redis
- **Frontend:** Next.js 16, React 19, Tailwind CSS 4, shadcn/ui, lightweight-charts
- **DevOps:** Docker Compose

## Prerequisites

- [Bun](https://bun.sh) (latest)
- Docker Desktop (for TimescaleDB and Redis)

## Getting Started

### 1. Start Infrastructure

```bash
cd docker
docker compose up -d
```

Or from the project root:

```bash
bun run docker:up
```

### 2. Install Dependencies

```bash
bun run install:all
```

This runs `bun install` inside `engine`, `api`, `ws`, `db`, `mm`, and `frontend`.

### 3. Seed the Database (first time only)

```bash
bun run seed:db
```

### 4. Run Everything

```bash
bun run dev
```

This starts all services in a single terminal with prefixed logs. Press `Ctrl+C` to stop everything gracefully.

### One-Liner Setup

```bash
bun run docker:up && bun run install:all && bun run seed:db && bun run dev
```

## Development Scripts

| Script | Description |
|--------|-------------|
| `bun run dev` | Start all services (engine, API, WS, DB worker, MM, frontend) |
| `bun run install:all` | Install dependencies for all packages |
| `bun run docker:up` | Start Docker infrastructure |
| `bun run docker:down` | Stop Docker infrastructure |
| `bun run clean:docker` | Remove Docker containers and volumes |
| `bun run seed:db` | Seed the database with initial data |
| `bun run clean:snapshot` | Remove the engine snapshot file to reset the order book |

## URLs & Endpoints

- **Trading UI:** http://localhost:3002
- **Trade Page:** http://localhost:3002/trade/TATA_INR
- **API Base:** http://localhost:3000/api/v1
- **WebSocket:** ws://localhost:3001

### REST Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/order` | `POST` | Create a limit order |
| `/api/v1/order` | `DELETE` | Cancel an order |
| `/api/v1/order/open` | `GET` | Get open orders for a user |
| `/api/v1/depth` | `GET` | Get order book depth for a market |
| `/api/v1/trades` | `GET` | Get recent trades |
| `/api/v1/klines` | `GET` | Get OHLCV candlestick data |
| `/api/v1/tickers` | `GET` | Get 24h ticker stats |
| `/api/v1/mm` | `POST` | Enable/disable market maker |

## Project Structure

```
nexus-exchange/
├── api/                # REST API (Express)
│   ├── src/
│   │   ├── routes/     # order, depth, trades, kline, ticker, mm
│   │   ├── RedisManager.ts
│   │   └── index.ts
├── engine/             # Matching engine
│   ├── src/
│   │   ├── trade/      # Engine.ts, Orderbook.ts
│   │   ├── types/      # Message types
│   │   └── index.ts
├── ws/                 # WebSocket server
│   ├── src/
│   │   ├── UserManager.ts
│   │   ├── SubscriptionManager.ts
│   │   └── index.ts
├── db/                 # DB worker & Prisma schema
│   ├── src/
│   │   ├── seed-db.ts
│   │   ├── refreshViews.ts
│   │   ├── cron.ts
│   │   └── index.ts
├── mm/                 # Market maker bot
│   └── src/
│       └── index.ts
├── frontend/           # Next.js trading UI
│   ├── src/
│   │   ├── app/        # Next.js App Router pages
│   │   └── components/ # shadcn/ui + custom trading components
├── docker/             # Docker Compose files
│   └── docker-compose.yml
└── scripts/            # Dev orchestration scripts
    └── dev.sh
```

## Snapshot & State

The engine writes a `snapshot.json` every 3 seconds to recover its order books and user balances on restart. Set `WITH_SNAPSHOT=true` to enable recovery (enabled by default in `bun run dev`). Use `bun run clean:snapshot` to reset to a clean state.

## Notes

- The exchange currently runs a single market: **`TATA_INR`**.
- User balances and the order book are held **in-memory** inside the engine. The DB worker only persists trade history and kline data.
- The market maker operates under `userId = "5"` and can be toggled on/off via the `/api/v1/mm` endpoint.
