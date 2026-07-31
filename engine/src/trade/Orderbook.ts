import { BASE_CURRENCY } from "./Engine";

export interface Order {
    price: number;
    quantity: number;
    orderId: string;
    filled: number;
    side: "buy" | "sell";
    userId: string;
}

export interface Fill {
    price: string;
    qty: number;
    tradeId: number;
    otherUserId: string;
    markerOrderId: string;
}

export class Orderbook {
    bids: Order[];
    asks: Order[];
    baseAsset: string;
    quoteAsset: string = BASE_CURRENCY;
    lastTradeId: number;
    currentPrice: number;
    openPrice: number;
    high: number;
    low: number;
    volume: number;
    quoteVolume: number;
    tradeCount: number;

    constructor(
        baseAsset: string,
        bids: Order[],
        asks: Order[],
        lastTradeId: number,
        currentPrice: number,
        stats?: {
            openPrice?: number;
            high?: number;
            low?: number;
            volume?: number;
            quoteVolume?: number;
            tradeCount?: number;
        }
    ) {
        this.bids = bids;
        this.asks = asks;
        this.baseAsset = baseAsset;
        this.lastTradeId = lastTradeId || 0;
        this.currentPrice = currentPrice || 0;
        this.openPrice = stats?.openPrice ?? (currentPrice || 0);
        this.high = stats?.high ?? (currentPrice || 0);
        this.low = stats?.low ?? (currentPrice || 0);
        this.volume = stats?.volume ?? 0;
        this.quoteVolume = stats?.quoteVolume ?? 0;
        this.tradeCount = stats?.tradeCount ?? 0;
    }

    ticker() {
        return `${this.baseAsset}_${this.quoteAsset}`;
    }

    getSnapshot() {
        return {
            baseAsset: this.baseAsset,
            bids: this.bids,
            asks: this.asks,
            lastTradeId: this.lastTradeId,
            currentPrice: this.currentPrice,
            openPrice: this.openPrice,
            high: this.high,
            low: this.low,
            volume: this.volume,
            quoteVolume: this.quoteVolume,
            tradeCount: this.tradeCount,
        }
    }

    getTicker() {
        const symbol = `${this.baseAsset}_${this.quoteAsset}`;
        const lastPrice = this.currentPrice;
        const firstPrice = this.openPrice;
        const priceChange = this.tradeCount > 0 ? lastPrice - firstPrice : 0;
        const priceChangePercent =
            this.tradeCount > 0 && firstPrice > 0 ? (priceChange / firstPrice) * 100 : 0;

        return {
            symbol,
            lastPrice: lastPrice.toString(),
            firstPrice: firstPrice.toString(),
            high: this.high.toString(),
            low: this.low.toString(),
            priceChange: priceChange.toString(),
            priceChangePercent: priceChangePercent.toString(),
            volume: this.volume.toString(),
            quoteVolume: this.quoteVolume.toString(),
            trades: this.tradeCount.toString(),
        };
    }

    private recordTrade(price: number, qty: number) {
        if (this.tradeCount === 0) {
            this.openPrice = price;
            this.high = price;
            this.low = price;
        } else {
            this.high = Math.max(this.high, price);
            this.low = Math.min(this.low, price);
        }
        this.currentPrice = price;
        this.volume += qty;
        this.quoteVolume += qty * price;
        this.tradeCount += 1;
    }

    //TODO: Add self trade prevention
    addOrder(order: Order): {
        executedQty: number,
        fills: Fill[]
    } {
        if (order.side === "buy") {
            const {executedQty, fills} = this.matchBid(order); 
            order.filled = executedQty;
            if (executedQty === order.quantity) {
                return {
                    executedQty,
                    fills
                }
            }
            this.bids.push(order);
            return {
                executedQty,
                fills
            }
        } else {
            const {executedQty, fills} = this.matchAsk(order);
            order.filled = executedQty;
            if (executedQty === order.quantity) {
                return {
                    executedQty,
                    fills
                }
            }
            this.asks.push(order);
            return {
                executedQty,
                fills
            }
        }
    }

    matchBid(order: Order): {fills: Fill[], executedQty: number} {
        const fills: Fill[] = [];
        let executedQty = 0;

        this.asks.sort((a, b) => a.price - b.price);

        for (let i = 0; i < this.asks.length; i++) {
            const ask = this.asks[i];
            const available = ask.quantity - ask.filled;
            if (available <= 0) continue;

            if (ask.price <= order.price && executedQty < order.quantity) {
                const filledQty = Math.min(order.quantity - executedQty, available);
                executedQty += filledQty;
                ask.filled += filledQty;
                fills.push({
                    price: ask.price.toString(),
                    qty: filledQty,
                    tradeId: this.lastTradeId++,
                    otherUserId: ask.userId,
                    markerOrderId: ask.orderId
                });
                this.recordTrade(ask.price, filledQty);
            }
        }
        for (let i = 0; i < this.asks.length; i++) {
            if (this.asks[i].filled === this.asks[i].quantity) {
                this.asks.splice(i, 1);
                i--;
            }
        }
        return {
            fills,
            executedQty
        };
    }

    matchAsk(order: Order): {fills: Fill[], executedQty: number} {
        const fills: Fill[] = [];
        let executedQty = 0;

        this.bids.sort((a, b) => b.price - a.price);
        
        for (let i = 0; i < this.bids.length; i++) {
            const bid = this.bids[i];
            const available = bid.quantity - bid.filled;
            if (available <= 0) continue;

            if (bid.price >= order.price && executedQty < order.quantity) {
                const filledQty = Math.min(order.quantity - executedQty, available);
                executedQty += filledQty;
                bid.filled += filledQty;
                fills.push({
                    price: bid.price.toString(),
                    qty: filledQty,
                    tradeId: this.lastTradeId++,
                    otherUserId: bid.userId,
                    markerOrderId: bid.orderId
                });
                this.recordTrade(bid.price, filledQty);
            }
        }
        for (let i = 0; i < this.bids.length; i++) {
            if (this.bids[i].filled === this.bids[i].quantity) {
                this.bids.splice(i, 1);
                i--;
            }
        }
        return {
            fills,
            executedQty
        };
    }

    //TODO: Can you make this faster? Can you compute this during order matches?
    getDepth() {
        const bids: [string, string][] = [];
        const asks: [string, string][] = [];

        const bidsObj: {[key: string]: number} = {};
        const asksObj: {[key: string]: number} = {};

        for (let i = 0; i < this.bids.length; i++) {
            const order = this.bids[i];
            const remaining = order.quantity - order.filled;
            if (remaining <= 0) continue;
            const priceKey = String(order.price);
            bidsObj[priceKey] = (bidsObj[priceKey] || 0) + remaining;
        }

        for (let i = 0; i < this.asks.length; i++) {
            const order = this.asks[i];
            const remaining = order.quantity - order.filled;
            if (remaining <= 0) continue;
            const priceKey = String(order.price);
            asksObj[priceKey] = (asksObj[priceKey] || 0) + remaining;
        }

        for (const priceKey in bidsObj) {
            bids.push([priceKey, bidsObj[priceKey].toString()]);
        }

        for (const priceKey in asksObj) {
            asks.push([priceKey, asksObj[priceKey].toString()]);
        }

        bids.sort((a, b) => Number(b[0]) - Number(a[0]));
        asks.sort((a, b) => Number(a[0]) - Number(b[0]));

        return {
            bids,
            asks,
            currentPrice: this.currentPrice > 0 ? this.currentPrice.toString() : "",
        };
    }

    getOpenOrders(userId: string): Order[] {
        const asks = this.asks.filter(x => x.userId === userId);
        const bids = this.bids.filter(x => x.userId === userId);
        return [...asks, ...bids];
    }

    cancelBid(order: Order) {
        const index = this.bids.findIndex(x => x.orderId === order.orderId);
        if (index !== -1) {
            const price = this.bids[index].price;
            this.bids.splice(index, 1);
            return price
        }
    }

    cancelAsk(order: Order) {
        const index = this.asks.findIndex(x => x.orderId === order.orderId);
        if (index !== -1) {
            const price = this.asks[index].price;
            this.asks.splice(index, 1);
            return price
        }
    }

}
