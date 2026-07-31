"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChartManager } from "../utils/ChartManager";
import { getKlines } from "../utils/httpClient";
import type { KLine } from "../utils/types";
import { cn } from "@/lib/utils";

export type ChartInterval = "1m" | "1h";

const INTERVALS: { value: ChartInterval; label: string; lookbackMs: number }[] = [
  { value: "1m", label: "1m", lookbackMs: 1000 * 60 * 60 * 24 },
  { value: "1h", label: "1H", lookbackMs: 1000 * 60 * 60 * 24 * 7 },
];

function parseKline(k: KLine) {
  const end = k.end ?? (k as { bucket?: string }).bucket;
  const timestamp = end ? new Date(end) : null;
  if (!timestamp || Number.isNaN(timestamp.getTime())) return null;

  const open = Number(k.open);
  const high = Number(k.high);
  const low = Number(k.low);
  const close = Number(k.close);
  if ([open, high, low, close].some((n) => Number.isNaN(n))) return null;

  return { open, high, low, close, timestamp };
}

export function TradeView({ market }: { market: string }) {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartManagerRef = useRef<ChartManager | null>(null);
  const requestIdRef = useRef(0);
  const [interval, setChartInterval] = useState<ChartInterval>("1m");

  const activeInterval = INTERVALS.find((i) => i.value === interval)!;

  useEffect(() => {
    let cancelled = false;

    const loadChart = async (recreate: boolean) => {
      const requestId = ++requestIdRef.current;
      const endTime = Math.floor(Date.now() / 1000);
      const startTime = Math.floor((Date.now() - activeInterval.lookbackMs) / 1000);

      let klineData: KLine[] = [];
      try {
        klineData = await getKlines(market, interval, startTime, endTime);
      } catch (err) {
        console.error("Failed to load klines:", err);
      }

      if (cancelled || requestId !== requestIdRef.current || !chartRef.current) return;

      const candles = klineData
        .map(parseKline)
        .filter((c): c is NonNullable<typeof c> => c !== null)
        .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

      if (recreate || !chartManagerRef.current) {
        chartManagerRef.current?.destroy();
        chartManagerRef.current = new ChartManager(chartRef.current, candles, {
          background: "#000000",
          color: "#737373",
        });
        return;
      }

      chartManagerRef.current.setCandles(candles);
    };

    loadChart(true);

    const pollMs = interval === "1m" ? 5000 : 15000;
    const poll = window.setInterval(() => {
      loadChart(false);
    }, pollMs);

    return () => {
      cancelled = true;
      requestIdRef.current += 1;
      window.clearInterval(poll);
      chartManagerRef.current?.destroy();
      chartManagerRef.current = null;
    };
  }, [market, interval, activeInterval.lookbackMs]);

  return (
    <div className="flex h-[calc(100vh-7rem)] min-h-[520px] flex-col bg-background">
      <div className="flex items-center justify-between border-b border-border px-3 py-1.5">
        <div className="flex items-center gap-1">
          {INTERVALS.map((item) => (
            <Button
              key={item.value}
              type="button"
              variant={interval === item.value ? "secondary" : "outline"}
              size="sm"
              onClick={() => setChartInterval(item.value)}
              className={cn(
                "min-w-[2.25rem] px-2",
                interval === item.value && "text-foreground"
              )}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
          {activeInterval.label} candles
        </span>
      </div>
      <div ref={chartRef} className="min-h-0 flex-1 w-full" />
    </div>
  );
}
