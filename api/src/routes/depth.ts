import { Router } from "express";
import { RedisManager } from "../RedisManager";
import { CLEAR_ORDERBOOK, GET_DEPTH } from "../types";

export const depthRouter = Router();

depthRouter.get("/", async (req, res) => {
    const { symbol } = req.query;
    const response = await RedisManager.getInstance().sendAndAwait({
        type: GET_DEPTH,
        data: {
            market: symbol as string
        }
    });

    res.json(response.payload);
});

depthRouter.post("/clear", async (req, res) => {
    const market = (req.body?.market as string) || (req.body?.symbol as string) || "TATA_INR";
    const response = await RedisManager.getInstance().sendAndAwait({
        type: CLEAR_ORDERBOOK,
        data: { market },
    });
    res.json(response.payload);
});
