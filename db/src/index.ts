import { createClient } from "redis";
import { prisma } from "./prisma";
import { scheduleKlineRefresh } from "./refreshViews";
import { DbMessage } from "./types";

async function main() {
  const redisClient = createClient({ url: "redis://localhost:6380" });
  await redisClient.connect();
  console.log("connected to redis");

  while (true) {
    const response = await redisClient.rPop("db_processor" as string);
    if (!response) {
      continue;
    }

    const data: DbMessage = JSON.parse(response);
    if (data.type === "TRADE_ADDED") {
      console.log("adding trade to db");
      await prisma.tataPrice.create({
        data: {
          time: new Date(data.data.timestamp),
          price: Number(data.data.price),
          volume: Number(data.data.quantity),
        },
      });
      scheduleKlineRefresh();
    }
  }
}

main();
