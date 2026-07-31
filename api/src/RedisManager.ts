
import { RedisClientType, createClient } from "redis";
import { MessageFromOrderbook } from "./types";
import { MessageToEngine } from "./types/to";

export class RedisManager {
    private client: RedisClientType;
    private publisher: RedisClientType;
    private static instance: RedisManager;

    private constructor() {
        this.client = createClient({ url: "redis://localhost:6380" });
        this.client.connect();
        this.publisher = createClient({ url: "redis://localhost:6380" });
        this.publisher.connect();
    }

    public static getInstance() {
        if (!this.instance)  {
            this.instance = new RedisManager();
        }
        return this.instance;
    }

    public sendAndAwait(message: MessageToEngine) {
        return new Promise<MessageFromOrderbook>((resolve) => {
            const id = this.getRandomClientId();
            this.client.subscribe(id, (message) => {
                this.client.unsubscribe(id);
                resolve(JSON.parse(message));
            });
            this.publisher.lPush("messages", JSON.stringify({ clientId: id, message }));
        });
    }

    public getRandomClientId() {
        return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    }

    private static MM_ENABLED_KEY = "mm:enabled";

    public async isMmEnabled(): Promise<boolean> {
        const val = await this.publisher.get(RedisManager.MM_ENABLED_KEY);
        return val !== "0";
    }

    public async setMmEnabled(enabled: boolean): Promise<void> {
        await this.publisher.set(RedisManager.MM_ENABLED_KEY, enabled ? "1" : "0");
    }

}