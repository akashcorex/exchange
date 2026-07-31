"use client";

import { useState } from "react";
import { SwapUI } from "@/app/components/SwapUI";
import { TradeView } from "@/app/components/TradeView";
import { Depth } from "@/app/components/depth/Depth";

import { DEFAULT_MARKET } from "../constants";

export { DEFAULT_MARKET };

export function TradeTerminal({ market = DEFAULT_MARKET }: { market?: string }) {
  const [orderPrice, setOrderPrice] = useState("");
  const [orderSide, setOrderSide] = useState<"buy" | "sell">("buy");
  const [depthRefresh, setDepthRefresh] = useState(0);

  return (
    <main className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-[1440px] flex-col bg-background">
      <div className="grid flex-1 grid-cols-1 xl:grid-cols-[1fr_260px_260px]">
        <div className="border-r border-border">
          <TradeView market={market} />
        </div>
        <Depth
          market={market}
          refreshToken={depthRefresh}
          onSelectPrice={(price, side) => {
            setOrderPrice(price);
            setOrderSide(side);
          }}
        />
        <SwapUI
          market={market}
          price={orderPrice}
          onPriceChange={setOrderPrice}
          side={orderSide}
          onSideChange={setOrderSide}
          onOrderPlaced={() => setDepthRefresh((n) => n + 1)}
        />
      </div>
    </main>
  );
}
