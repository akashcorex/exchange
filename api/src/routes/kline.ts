import { Router } from "express";
import { prisma } from "../prisma";

export const klineRouter = Router();

type KlineRow = {
  bucket: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number | null;
};

klineRouter.get("/", async (req, res) => {
  const { interval, startTime, endTime } = req.query;

  if (!startTime || !endTime) {
    return res.status(400).send("startTime and endTime are required");
  }

  const start = new Date(Number(startTime) * 1000);
  const end = new Date(Number(endTime) * 1000);

  try {
    let rows: KlineRow[];

    if (interval === "1m") {
      rows = await prisma.$queryRawUnsafe<KlineRow[]>(
        `
        SELECT
          time_bucket('1 minute', time) AS bucket,
          first(price, time) AS open,
          max(price) AS high,
          min(price) AS low,
          last(price, time) AS close,
          sum(volume) AS volume
        FROM tata_prices
        WHERE time >= $1 AND time <= $2
        GROUP BY bucket
        ORDER BY bucket
        `,
        start,
        end
      );
    } else if (interval === "1h") {
      rows = await prisma.$queryRawUnsafe<KlineRow[]>(
        `SELECT bucket, open, high, low, close, volume FROM klines_1h WHERE bucket >= $1 AND bucket <= $2 ORDER BY bucket`,
        start,
        end
      );
    } else {
      return res.status(400).send("Invalid interval");
    }

    res.json(
      rows.map((x) => ({
        close: x.close,
        end: x.bucket,
        high: x.high,
        low: x.low,
        open: x.open,
        volume: x.volume,
      }))
    );
  } catch (err) {
    console.log(err);
    res.status(500).send(err);
  }
});
