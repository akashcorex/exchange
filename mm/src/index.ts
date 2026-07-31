import axios from "axios";
import { createClient, RedisClientType } from "redis";

const BASE_URL = "http://localhost:3000";
const TOTAL_BIDS = 15;
const TOTAL_ASK = 15;
const MARKET = "TATA_INR";
const USER_ID = "5";
const REDIS_URL = "redis://localhost:6380";
const MM_ENABLED_KEY = "mm:enabled";

type OpenOrder = {
    orderId: string;
    side: "buy" | "sell";
    price: string;
};

let redisClient: RedisClientType | null = null;

async function getRedis() {
    if (!redisClient) {
        redisClient = createClient({ url: REDIS_URL });
        await redisClient.connect();
    }
    return redisClient;
}

async function isMmEnabled() {
    const redis = await getRedis();
    const val = await redis.get(MM_ENABLED_KEY);
    return val !== "0";
}

async function postOrder(payload: {
    market: string;
    price: string;
    quantity: string;
    side: "buy" | "sell";
    userId: string;
}) {
    const { data } = await axios.post(`${BASE_URL}/api/v1/order`, payload);
    return Boolean(data.orderId);
}

async function cancelOneBuyOrder() {
    const { data } = await axios.get(`${BASE_URL}/api/v1/order/open?userId=${USER_ID}&market=${MARKET}`);
    const buyOrders = (data as OpenOrder[])
        .filter((o) => o.side === "buy")
        .sort((a, b) => Number(b.price) - Number(a.price));

    const order = buyOrders[0];
    if (!order) {
        return false;
    }

    await axios.delete(`${BASE_URL}/api/v1/order`, {
        data: {
            orderId: order.orderId,
            market: MARKET,
        },
    });
    return true;
}

async function main() {
    if (!(await isMmEnabled())) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        main();
        return;
    }

    try {
        const price = 1000 + Math.random() * 10;
        const openOrders = await axios.get(`${BASE_URL}/api/v1/order/open?userId=${USER_ID}&market=${MARKET}`);

        const totalBids = openOrders.data.filter((o: OpenOrder) => o.side === "buy").length;
        const totalAsks = openOrders.data.filter((o: OpenOrder) => o.side === "sell").length;

        const cancelledBids = await cancelBidsMoreThan(openOrders.data, price);
        const cancelledAsks = await cancelAsksLessThan(openOrders.data, price);

        let bidsToAdd = TOTAL_BIDS - totalBids + cancelledBids;
        let asksToAdd = TOTAL_ASK - totalAsks + cancelledAsks;

        while (bidsToAdd > 0 || asksToAdd > 0) {
            if (!(await isMmEnabled())) {
                break;
            }

            if (bidsToAdd > 0) {
                const placed = await postOrder({
                    market: MARKET,
                    price: (price - Math.random() * 1).toFixed(1).toString(),
                    quantity: "1",
                    side: "buy",
                    userId: USER_ID,
                });

                if (placed) {
                    bidsToAdd--;
                } else if (await cancelOneBuyOrder()) {
                    continue;
                } else {
                    bidsToAdd = 0;
                }
            }

            if (asksToAdd > 0) {
                const placed = await postOrder({
                    market: MARKET,
                    price: (price + Math.random() * 1).toFixed(1).toString(),
                    quantity: "1",
                    side: "sell",
                    userId: USER_ID,
                });

                if (placed) {
                    asksToAdd--;
                } else {
                    asksToAdd = 0;
                }
            }
        }
    } catch (err: any) {
        if (err?.code === "ECONNREFUSED") {
            console.log("API not ready, retrying in 2s...");
            await new Promise((resolve) => setTimeout(resolve, 2000));
        }
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
    main();
}

async function cancelBidsMoreThan(openOrders: OpenOrder[], price: number) {
    let promises: Promise<unknown>[] = [];
    openOrders.map(o => {
        if (o.side === "buy" && (Number(o.price) > price || Math.random() < 0.1)) {
            promises.push(axios.delete(`${BASE_URL}/api/v1/order`, {
                data: {
                    orderId: o.orderId,
                    market: MARKET
                }
            }));
        }
    });
    await Promise.all(promises);
    return promises.length;
}

async function cancelAsksLessThan(openOrders: OpenOrder[], price: number) {
    let promises: Promise<unknown>[] = [];
    openOrders.map(o => {
        if (o.side === "sell" && (Number(o.price) < price || Math.random() < 0.5)) {
            promises.push(axios.delete(`${BASE_URL}/api/v1/order`, {
                data: {
                    orderId: o.orderId,
                    market: MARKET
                }
            }));
        }
    });

    await Promise.all(promises);
    return promises.length;
}

main();
