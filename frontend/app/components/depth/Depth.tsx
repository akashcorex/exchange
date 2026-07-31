"use client";

import { useCallback, useEffect, useState } from "react";
import { getDepth } from "../../utils/httpClient";
import { SignalingManager } from "../../utils/SignalingManager";
import { AskTable } from "./AskTable";
import { BidTable } from "./BidTable";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type DepthProps = {
  market: string;
  refreshToken?: number;
  onSelectPrice?: (price: string, side: "buy" | "sell") => void;
};

export function Depth({ market, refreshToken = 0, onSelectPrice }: DepthProps) {
  const [bids, setBids] = useState<[string, string][]>([]);
  const [asks, setAsks] = useState<[string, string][]>([]);
  const [price, setPrice] = useState<string>("");

  const loadDepth = useCallback(() => {
    getDepth(market)
      .then((d) => {
        setBids(d.bids);
        setAsks(d.asks);
        if (d.currentPrice) {
          setPrice(d.currentPrice);
        }
      })
      .catch(() => {
        setBids([]);
        setAsks([]);
      });
  }, [market]);

  useEffect(() => {
    SignalingManager.getInstance().registerCallback(
      "depth",
      (data: { bids?: [string, string][]; asks?: [string, string][] }) => {
        setBids((originalBids) => mergeDepthLevels(originalBids, data.bids ?? [], "bid"));
        setAsks((originalAsks) => mergeDepthLevels(originalAsks, data.asks ?? [], "ask"));
      },
      `DEPTH-${market}`
    );

    SignalingManager.getInstance().registerCallback(
      "trade",
      (data: { price?: string }) => {
        if (data.price) {
          setPrice(data.price);
        }
      },
      `TRADE-${market}`
    );

    SignalingManager.getInstance().registerCallback(
      "ticker",
      (data: { lastPrice?: string }) => {
        if (data.lastPrice) {
          setPrice(data.lastPrice);
        }
      },
      `DEPTH-TICKER-${market}`
    );

    SignalingManager.getInstance().sendMessage({ method: "SUBSCRIBE", params: [`depth@${market}`] });
    SignalingManager.getInstance().sendMessage({ method: "SUBSCRIBE", params: [`trade@${market}`] });
    SignalingManager.getInstance().sendMessage({ method: "SUBSCRIBE", params: [`ticker@${market}`] });

    loadDepth();

    return () => {
      SignalingManager.getInstance().sendMessage({ method: "UNSUBSCRIBE", params: [`depth@${market}`] });
      SignalingManager.getInstance().sendMessage({ method: "UNSUBSCRIBE", params: [`trade@${market}`] });
      SignalingManager.getInstance().sendMessage({ method: "UNSUBSCRIBE", params: [`ticker@${market}`] });
      SignalingManager.getInstance().deRegisterCallback("depth", `DEPTH-${market}`);
      SignalingManager.getInstance().deRegisterCallback("trade", `TRADE-${market}`);
      SignalingManager.getInstance().deRegisterCallback("ticker", `DEPTH-TICKER-${market}`);
    };
  }, [market, loadDepth]);

  useEffect(() => {
    if (refreshToken > 0) {
      loadDepth();
    }
  }, [refreshToken, loadDepth]);

  useEffect(() => {
    const onClear = () => loadDepth();
    window.addEventListener("orderbook-cleared", onClear);
    return () => window.removeEventListener("orderbook-cleared", onClear);
  }, [loadDepth]);

  return (
    <Card className="h-full rounded-none border-y-0 border-l border-r-0">
      <CardHeader className="border-b border-border py-2">
        <CardTitle>Order book</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <DepthHeader />
        <div className="h-[780px] overflow-y-auto">
          <div className="px-2 pb-2">
            {asks.length > 0 && (
              <AskTable
                asks={asks}
                onSelectPrice={(p) => onSelectPrice?.(p, "buy")}
              />
            )}
            <div className="border-y border-border py-1.5 text-center text-xs tabular-nums text-foreground">
              {price || "—"}
            </div>
            {bids.length > 0 && (
              <BidTable
                bids={bids}
                onSelectPrice={(p) => onSelectPrice?.(p, "sell")}
              />
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function DepthHeader() {
  return (
    <div className="grid grid-cols-3 px-2 py-1.5 text-[11px] text-muted-foreground">
      <span>Price</span>
      <span className="text-right">Size</span>
      <span className="text-right">Total</span>
    </div>
  );
}

function samePrice(a: string, b: string) {
  return String(Number(a)) === String(Number(b));
}

function mergeDepthLevels(
  original: [string, string][],
  updates: [string, string][],
  side: "bid" | "ask"
): [string, string][] {
  const next = [...original];

  for (const [price, qty] of updates) {
    const idx = next.findIndex(([p]) => samePrice(p, price));
    if (idx !== -1) {
      if (Number(qty) === 0) next.splice(idx, 1);
      else next[idx] = [price, qty];
    } else if (Number(qty) !== 0) {
      next.push([price, qty]);
    }
  }

  next.sort((a, b) =>
    side === "bid" ? Number(b[0]) - Number(a[0]) : Number(a[0]) - Number(b[0])
  );

  return next;
}
