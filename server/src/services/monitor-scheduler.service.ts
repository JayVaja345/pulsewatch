import { monitorQueue } from "../queue/monitor.queue.js";

export async function scheduleMonitorCheck(
    monitorId: string,
    eventId: string,
) {
    const job = await monitorQueue.add(
        "check-website",
        { monitorId },
        {
            jobId: `outbox-${eventId}-immediate`,
            attempts: 3,
            backoff: {
                type: "exponential",
                delay: 5000,
            },
        },
    );

    return job;
}

export async function scheduleRecurringMonitorCheck(
    monitorId: string,
    intervalSeconds: number,
) {
    const job = await monitorQueue.upsertJobScheduler(
        `monitor-${monitorId}`,
        {
            every: intervalSeconds * 1000,
        },
        {
            name: "check-website",
            data: { monitorId },
            opts: {
                attempts: 3,
                backoff: {
                    type: "exponential",
                    delay: 5000,
                },
            },
        },
    );

    return job;
}

export async function removeRecurringMonitorCheck(monitorId: string) {
    return monitorQueue.removeJobScheduler(`monitor-${monitorId}`);
}