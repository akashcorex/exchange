import { prisma } from "./prisma";

export async function refreshKlineViews() {
  await prisma.$executeRawUnsafe(`REFRESH MATERIALIZED VIEW klines_1m`);
  await prisma.$executeRawUnsafe(`REFRESH MATERIALIZED VIEW klines_1h`);
}

let refreshTimer: ReturnType<typeof setTimeout> | null = null;

export function scheduleKlineRefresh() {
  if (refreshTimer) return;
  refreshTimer = setTimeout(async () => {
    refreshTimer = null;
    try {
      await refreshKlineViews();
    } catch (err) {
      console.error("Failed to refresh kline views:", err);
    }
  }, 1000);
}
