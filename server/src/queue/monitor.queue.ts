import { Queue } from "bullmq";
import { redis } from "../lib/redis.js";

export const monitorQueue = new Queue("monitor-checks", {
    connection: redis,
});