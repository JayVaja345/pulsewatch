
import { monitorWorker } from "./workers/monitor.worker.js";
import { processPendingOutboxEvents } from "./services/outbox-processor.service.js";
import { redis } from "./lib/redis.js";
import { prisma } from "./lib/prisma.js";

console.log("PulseWatch worker is running...");

monitorWorker.on("completed", (job) => {
    console.log(`Job ${job.id} completed successfully`);
});

monitorWorker.on("failed", (job, error) => {
    console.error(`Job ${job?.id} failed:`, error.message);
});

let isProcessingOutbox = false;
let isShuttingDown = false;

let outboxPollPromise: Promise<void> | null = null;

async function pollOutbox() {
    if (isProcessingOutbox || isShuttingDown) return;

    isProcessingOutbox = true;

    outboxPollPromise = (async () => {
        try {
            await processPendingOutboxEvents();
        } catch (error) {
            console.error("Outbox polling failed:", error);
        } finally {
            isProcessingOutbox = false;
            outboxPollPromise = null;
        }
    })();

    await outboxPollPromise;
}

// Check immediately when the worker starts
void pollOutbox();

// Check for pending events every 5 seconds
const outboxInterval = setInterval(() => {
    void pollOutbox();
}, 5000);

// Graceful shutdown
let shutdownPromise: Promise<void> | null = null;

async function shutdown(signal: string) {
    if (shutdownPromise) return shutdownPromise;

    isShuttingDown = true;

    shutdownPromise = (async () => {
        console.log(`\n${signal} received. Shutting down worker...`);

        try {
            // 1. Stop future Outbox polling
            clearInterval(outboxInterval);

            // 2. Wait for an ongoing Outbox poll to finish
            if (outboxPollPromise) {
                await outboxPollPromise;
            }

            // 3. Stop BullMQ and wait for active jobs
            await monitorWorker.close();

            // 4. Close Redis connection
            await redis.quit();

            // 5. Disconnect Prisma
            await prisma.$disconnect();

            console.log("PulseWatch worker shut down successfully.");
        } catch (error) {
            console.error("Error during worker shutdown:", error);
            process.exitCode = 1;
        }
    })();

    return shutdownPromise;
}

process.on("SIGINT", () => {
    void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
});
