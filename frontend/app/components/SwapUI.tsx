"use client";

import { useState } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getDepth } from "../utils/httpClient";
import { marketParts } from "@/lib/utils";

const BASE_URL = "http://localhost:3000/api/v1";
const AVAILABLE_INR = 10_000_000;
const AVAILABLE_TATA = 10_000_000;

type SwapUIProps = {
  market: string;
  price?: string;
  onPriceChange?: (price: string) => void;
  side?: "buy" | "sell";
  onSideChange?: (side: "buy" | "sell") => void;
  onOrderPlaced?: () => void;
};

export function SwapUI({
  market,
  price: priceProp = "",
  onPriceChange,
  side: sideProp = "buy",
  onSideChange,
  onOrderPlaced,
}: SwapUIProps) {
  const [localPrice, setLocalPrice] = useState("");
  const [localSide, setLocalSide] = useState<"buy" | "sell">("buy");
  const price = onPriceChange ? priceProp : localPrice;
  const setPrice = onPriceChange ?? setLocalPrice;
  const side = onSideChange ? sideProp : localSide;
  const setSide = onSideChange ?? setLocalSide;

  const [quantity, setQuantity] = useState("");
  const [orderType, setOrderType] = useState<"limit" | "market">("limit");
  const [postOnly, setPostOnly] = useState(false);
  const [ioc, setIoc] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { quote, base } = marketParts(market);
  const isBuy = side === "buy";

  async function submitOrder() {
    setSubmitting(true);
    try {
      let orderPrice = price;

      if (orderType === "market") {
        const depth = await getDepth(market);
        if (isBuy) {
          // Use highest ask so the order can sweep all ask levels.
          orderPrice = depth.asks[depth.asks.length - 1]?.[0] ?? "";
        } else {
          // Use lowest bid so the order can sweep all bid levels.
          orderPrice = depth.bids[depth.bids.length - 1]?.[0] ?? "";
        }

        if (!orderPrice) {
          alert(`No ${isBuy ? "asks" : "bids"} available for a market order.`);
          return;
        }
      }

      const { data } = await axios.post(`${BASE_URL}/order`, {
        market,
        price: orderPrice,
        quantity,
        side,
        userId: "1",
      });
      if (data.orderId) {
        onOrderPlaced?.();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="h-full rounded-none border-y-0 border-r-0 border-l">
      <CardHeader className="border-b border-border py-2">
        <CardTitle>Order</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 pt-3">
        <div className="grid grid-cols-2 gap-1">
          <Button
            type="button"
            variant={isBuy ? "buy" : "outline"}
            size="sm"
            onClick={() => setSide("buy")}
          >
            Buy
          </Button>
          <Button
            type="button"
            variant={!isBuy ? "sell" : "outline"}
            size="sm"
            onClick={() => setSide("sell")}
          >
            Sell
          </Button>
        </div>

        <Tabs value={orderType} onValueChange={(v) => setOrderType(v as "limit" | "market")}>
          <TabsList className="grid w-full grid-cols-2 bg-transparent">
            <TabsTrigger value="limit">Limit</TabsTrigger>
            <TabsTrigger value="market">Market</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Available</span>
          <span className="tabular-nums text-foreground">
            {isBuy
              ? `${AVAILABLE_INR.toLocaleString()} ${quote || "INR"}`
              : `${AVAILABLE_TATA.toLocaleString()} ${base || "TATA"}`}
          </span>
        </div>

        {orderType === "limit" && (
          <div className="space-y-1">
            <label className="text-[11px] text-muted-foreground">Price ({quote})</label>
            <Input
              type="number"
              placeholder="0.00"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="text-right tabular-nums"
            />
          </div>
        )}

        <div className="space-y-1">
          <label className="text-[11px] text-muted-foreground">Qty ({base})</label>
          <Input
            type="number"
            placeholder="0.00"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="text-right tabular-nums"
          />
        </div>

        <Button
          variant={isBuy ? "buy" : "sell"}
          size="lg"
          className="w-full"
          disabled={submitting || !quantity || (orderType === "limit" && !price)}
          onClick={submitOrder}
        >
          {submitting ? "…" : isBuy ? "Buy" : "Sell"} {base}
        </Button>

        <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
          <label className="flex items-center gap-2">
            <Checkbox checked={postOnly} onCheckedChange={(v) => setPostOnly(v === true)} />
            Post Only
          </label>
          <label className="flex items-center gap-2">
            <Checkbox checked={ioc} onCheckedChange={(v) => setIoc(v === true)} />
            IOC
          </label>
        </div>
      </CardContent>
    </Card>
  );
}
