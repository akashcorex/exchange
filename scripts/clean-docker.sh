#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "Stopping unrelated containers..."
docker stop outreach-autometer-postgres outreach-autometer-apply-agent-redis hosting-charges-backend 2>/dev/null || true
docker rm outreach-autometer-postgres outreach-autometer-apply-agent-redis hosting-charges-backend 2>/dev/null || true

echo "Stopping stale app processes on ports 3000-3002..."
for port in 3000 3001 3002; do
  lsof -ti :$port -sTCP:LISTEN 2>/dev/null | xargs kill 2>/dev/null || true
done

echo "Ensuring exchange infrastructure is running..."
docker compose -f "$ROOT/docker/docker-compose.yml" up -d

echo "Removing unused images from other projects..."
docker rmi hosting-charges-backend:latest postgres:17 redis:7-alpine redis:latest timescale/timescaledb:latest-pg17 2>/dev/null || true

echo ""
echo "Exchange containers:"
docker ps --filter name=timescaledb --filter name=redis --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}'

echo ""
echo "Remaining images:"
docker images --format 'table {{.Repository}}\t{{.Tag}}\t{{.Size}}'
