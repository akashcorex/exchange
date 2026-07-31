"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Ticker } from "../utils/types";
import { clearOrderBook, getMmStatus, getTicker, startMmBot, stopMmBot } from "../utils/httpClient";
import { SignalingManager } from "../utils/SignalingManager";
import { cn } from "@/lib/utils";
import { DEFAULT_MARKET } from "../constants";

export function Appbar() {
  const market = DEFAULT_MARKET;
  const [ticker, setTicker] = useState<Ticker | null>(null);
  const [botEnabled, setBotEnabled] = useState(true);
  const [botBusy, setBotBusy] = useState(false);
  const change = Number(ticker?.priceChange ?? 0);
  const changePct = Number(ticker?.priceChangePercent ?? 0);
  const isUp = change >= 0;

  useEffect(() => {
    getTicker(market).then(setTicker).catch(() => setTicker(null));
    getMmStatus()
      .then((status) => setBotEnabled(status.enabled))
      .catch(() => setBotEnabled(true));

    SignalingManager.getInstance().registerCallback(
      "ticker",
      (data: Partial<Ticker>) =>
        setTicker((prev) => ({
          firstPrice: data?.firstPrice ?? prev?.firstPrice ?? "",
          high: data?.high ?? prev?.high ?? "",
          lastPrice: data?.lastPrice ?? prev?.lastPrice ?? "",
          low: data?.low ?? prev?.low ?? "",
          priceChange: data?.priceChange ?? prev?.priceChange ?? "",
          priceChangePercent: data?.priceChangePercent ?? prev?.priceChangePercent ?? "",
          quoteVolume: data?.quoteVolume ?? prev?.quoteVolume ?? "",
          symbol: data?.symbol ?? prev?.symbol ?? market,
          trades: data?.trades ?? prev?.trades ?? "",
          volume: data?.volume ?? prev?.volume ?? "",
        })),
      `TICKER-${market}`
    );
    SignalingManager.getInstance().sendMessage({ method: "SUBSCRIBE", params: [`ticker@${market}`] });

    return () => {
      SignalingManager.getInstance().deRegisterCallback("ticker", `TICKER-${market}`);
      SignalingManager.getInstance().sendMessage({ method: "UNSUBSCRIBE", params: [`ticker@${market}`] });
    };
  }, [market]);

  const handleClearOrderBook = useCallback(async () => {
    setBotBusy(true);
    try {
      await clearOrderBook(market);
      window.dispatchEvent(new Event("orderbook-cleared"));
    } finally {
      setBotBusy(false);
    }
  }, [market]);

  const handleToggleBot = useCallback(async () => {
    setBotBusy(true);
    try {
      const status = botEnabled ? await stopMmBot() : await startMmBot();
      setBotEnabled(status.enabled);
    } finally {
      setBotBusy(false);
    }
  }, [botEnabled]);

  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex h-12 max-w-[1440px] items-center justify-between gap-4 px-3">
        <div className="flex min-w-0 items-center gap-5">
          <span className="shrink-0 text-md uppercase tracking-[0.2em]">Nexus</span>
          <span className="shrink-0 text-sm text-foreground">{market}</span>
          <span className={cn("shrink-0 text-lg tabular-nums", isUp ? "text-buy" : "text-sell")}>
            {ticker?.lastPrice ?? "—"}
          </span>
          <span className={cn("shrink-0 text-sm tabular-nums", isUp ? "text-buy" : "text-sell")}>
            {isUp ? "+" : ""}
            {change.toFixed(2)} ({changePct.toFixed(2)}%)
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button variant="outline" size="sm" disabled={botBusy} onClick={handleClearOrderBook}>
            Clear order book
          </Button>
          <Button variant="outline" size="sm" disabled={botBusy} onClick={handleToggleBot}>
            {botEnabled ? "Stop bot" : "Start bot"}
          </Button>
          <Button variant="buy" size="sm">
            Deposit
          </Button>
          <Button variant="sell" size="sm">
            Withdraw
          </Button>
        </div>
      </div>
    </header>
  );
}
