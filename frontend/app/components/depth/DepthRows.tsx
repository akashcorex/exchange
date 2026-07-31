import { cn } from "@/lib/utils";

export function AskTable({
  asks,
  onSelectPrice,
}: {
  asks: [string, string][];
  onSelectPrice?: (price: string) => void;
}) {
  let currentTotal = 0;
  const relevantAsks = asks.slice(0, 15).reverse();
  const asksWithTotal: [string, string, number][] = relevantAsks.map(([price, quantity]) => [
    price,
    quantity,
    (currentTotal += Number(quantity)),
  ]);
  const maxTotal = relevantAsks.reduce((acc, [, quantity]) => acc + Number(quantity), 0);
  asksWithTotal.reverse();

  return (
    <div>
      {asksWithTotal.map(([price, quantity, total]) => (
        <DepthRow
          key={price}
          price={price}
          quantity={quantity}
          total={total}
          maxTotal={maxTotal}
          side="ask"
          onSelect={onSelectPrice}
        />
      ))}
    </div>
  );
}

export function BidTable({
  bids,
  onSelectPrice,
}: {
  bids: [string, string][];
  onSelectPrice?: (price: string) => void;
}) {
  let currentTotal = 0;
  const relevantBids = bids.slice(0, 15);
  const bidsWithTotal: [string, string, number][] = relevantBids.map(([price, quantity]) => [
    price,
    quantity,
    (currentTotal += Number(quantity)),
  ]);
  const maxTotal = relevantBids.reduce((acc, [, quantity]) => acc + Number(quantity), 0);

  return (
    <div>
      {bidsWithTotal.map(([price, quantity, total]) => (
        <DepthRow
          key={price}
          price={price}
          quantity={quantity}
          total={total}
          maxTotal={maxTotal}
          side="bid"
          onSelect={onSelectPrice}
        />
      ))}
    </div>
  );
}

function DepthRow({
  price,
  quantity,
  total,
  maxTotal,
  side,
  onSelect,
}: {
  price: string;
  quantity: string;
  total: number;
  maxTotal: number;
  side: "bid" | "ask";
  onSelect?: (price: string) => void;
}) {
  const width = maxTotal > 0 ? (100 * total) / maxTotal : 0;

  return (
    <div
      className={cn(
        "relative overflow-hidden py-0.5",
        onSelect && "cursor-pointer hover:bg-muted/40"
      )}
      onClick={() => onSelect?.(price)}
    >
      <div
        className={cn(
          "absolute inset-y-0 left-0",
          side === "ask" ? "bg-sell/10" : "bg-buy/10"
        )}
        style={{ width: `${width}%` }}
      />
      <div className="relative grid grid-cols-3 px-1 text-[11px] tabular-nums">
        <span className={side === "ask" ? "text-sell" : "text-buy"}>{price}</span>
        <span className="text-right text-foreground">{quantity}</span>
        <span className="text-right text-muted-foreground">{total.toFixed(2)}</span>
      </div>
    </div>
  );
}
