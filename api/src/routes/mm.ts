import { Router } from "express";
import { RedisManager } from "../RedisManager";

export const MM_USER_ID = "5";
export const MM_MARKET = "TATA_INR";

export const mmRouter = Router();

mmRouter.get("/status", async (_req, res) => {
    const enabled = await RedisManager.getInstance().isMmEnabled();
    res.json({ enabled, userId: MM_USER_ID, market: MM_MARKET });
});

mmRouter.post("/stop", async (_req, res) => {
    await RedisManager.getInstance().setMmEnabled(false);
    res.json({ enabled: false });
});

mmRouter.post("/start", async (_req, res) => {
    await RedisManager.getInstance().setMmEnabled(true);
    res.json({ enabled: true });
});
