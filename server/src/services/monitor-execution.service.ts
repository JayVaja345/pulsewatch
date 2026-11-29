
import { prisma } from "../lib/prisma.js";
import { checkMonitor } from "./monitor-checker.service.js";

export async function executeMonitorCheck(
    monitorId: string,
    fencingToken: bigint,
    signal?: AbortSignal,
) {
    // 1. Find the monitor
    const monitor = await prisma.monitor.findUnique({
        where: { id: monitorId },
    });

    if (!monitor) {
        throw new Error("Monitor not found");
    }

    if (!monitor.isActive) {
        console.log(`Monitor ${monitorId} is paused. Skipping check.`);
        return null;
    }

    // 2. Perform the HTTP check
    const result = await checkMonitor(monitor.url, 5000, signal);

    if (signal?.aborted) {
        throw new Error(
            "Monitor check cancelled because lock ownership was lost",
        );
    }

    // 3. Verify fencing token and save atomically
    const savedCheck = await prisma.$transaction(async (tx) => {
        const ownership = await tx.monitor.updateMany({
            where: {
                id: monitorId,
                isActive: true,
                lastFencingToken: {
                    lt: fencingToken,
                },
            },
            data: {
                lastFencingToken: fencingToken,
                status: result.isUp ? "UP" : "DOWN",
            },
        });

        // A newer worker has already written, or monitor is inactive.
        if (ownership.count === 0) {
            return null;
        }

        return tx.monitorCheck.create({
            data: {
                monitorId: monitor.id,
                isUp: result.isUp,
                statusCode: result.statusCode,
                responseTimeMs: result.responseTimeMs,
                error: result.error,
            },
        });
    });

    if (!savedCheck) {
        console.log(
            `Monitor ${monitorId}: stale fencing token ${fencingToken}. Result discarded.`,
        );
        return null;
    }

    return savedCheck;
}
