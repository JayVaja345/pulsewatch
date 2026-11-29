import { prisma } from "../lib/prisma.js";
import {
    scheduleMonitorCheck,
    scheduleRecurringMonitorCheck,
} from "./monitor-scheduler.service.js";

export async function processPendingOutboxEvents() {
    const events = await prisma.outboxEvent.findMany({
        where: {
            status: "PENDING",
        },
        orderBy: {
            createdAt: "asc",
        },
        take: 10,
    });

    for (const event of events) {
        try {
            if (event.eventType !== "MONITOR_CREATED") {
                throw new Error(`Unsupported event type: ${event.eventType}`);
            }

            const payload = event.payload as { monitorId: string };

            const monitor = await prisma.monitor.findUnique({
                where: {
                    id: payload.monitorId,
                },
            });

            if (!monitor) {
                throw new Error(`Monitor not found: ${payload.monitorId}`);
            }

            if (monitor.isActive) {
                // Publish the immediate monitoring job
                await scheduleMonitorCheck(monitor.id, event.id);

                // Register recurring monitoring
                await scheduleRecurringMonitorCheck(
                    monitor.id,
                    monitor.checkIntervalSeconds,
                );
            }

            // Mark event as processed
            await prisma.outboxEvent.update({
                where: {
                    id: event.id,
                },
                data: {
                    status: "PROCESSED",
                    processedAt: new Date(),
                    lastError: null,
                },
            });

            console.log(`Outbox event processed: ${event.id}`);
        } catch (error) {
            await prisma.outboxEvent.update({
                where: {
                    id: event.id,
                },
                data: {
                    attempts: {
                        increment: 1,
                    },
                    lastError:
                        error instanceof Error
                            ? error.message
                            : "Unknown outbox processing error",
                },
            });

            console.error(`Failed to process outbox event ${event.id}:`, error);
        }
    }
}