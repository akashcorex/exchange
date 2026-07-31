import { Router } from "express";
import { RedisManager } from "../RedisManager";
import { GET_TICKER } from "../types";

export const tickersRouter = Router();

tickersRouter.get("/", async (req, res) => {
    const response = await RedisManager.getInstance().sendAndAwait({
        type: GET_TICKER,
        data: {},
    });
    res.json(response.payload);
});
