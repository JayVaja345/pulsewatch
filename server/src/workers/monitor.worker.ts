import { Worker } from "bullmq";
import { redis } from "../lib/redis.js";
import { executeMonitorCheck } from "../services/monitor-execution.service.js";
import {
    acquireMonitorLock,
    renewMonitorLock,
    releaseMonitorLock,
} from "../services/monitor-lock.service.js";

export const monitorWorker = new Worker(
    "monitor-checks",
    async (job) => {
        const { monitorId } = job.data;

        const lock = await acquireMonitorLock(monitorId);

        if (!lock) {
            console.log(`Monitor ${monitorId} is already being checked. Skipping.`);
            return null;
        }

        const { lockToken, fencingToken } = lock;

        console.log(`Acquired lock for ${monitorId} with fencing token ${fencingToken}`);

        if (!lockToken) {
            console.log(`Monitor ${monitorId} is already being checked. Skipping.`);
            return null;
        }

        const abortController = new AbortController();

        let heartbeatPromise: Promise<void> | null = null;

        const heartbeat = setInterval(() => {
            // Prevent multiple renewal requests from running simultaneously.
            if (heartbeatPromise) return;

            heartbeatPromise = renewMonitorLock(monitorId, lockToken)
                .then((result) => {
                    if (result !== 1) {
                        console.error(
                            `Lock ownership lost for monitor ${monitorId}. Aborting check.`,
                        );

                        clearInterval(heartbeat);
                        abortController.abort();
                    } else {
                        console.log(`Lock renewed for monitor ${monitorId}`);
                    }
                })
                .catch((error) => {
                    console.error(
                        `Lock renewal failed for monitor ${monitorId}. Aborting check:`,
                        error,
                    );

                    clearInterval(heartbeat);
                    abortController.abort();
                })
                .finally(() => {
                    heartbeatPromise = null;
                });
        }, 5_000);

        try {
            console.log(`Checking monitor: ${monitorId}`);

            const result = await executeMonitorCheck(
                monitorId,
                fencingToken,
                abortController.signal,
            );

            if (abortController.signal.aborted) {
                throw new Error(
                    `Monitor ${monitorId} check cancelled because lock ownership was lost`,
                );
            }

            console.log(`Monitor check completed: ${monitorId}`);

            return result;
        } finally {
            clearInterval(heartbeat);

            // Wait for any ongoing renewal before releasing the lock.
            if (heartbeatPromise) {
                await heartbeatPromise;
            }

            await releaseMonitorLock(monitorId, lockToken);
        }
    },
    {
        connection: redis,
        concurrency: 3,
    },
);

