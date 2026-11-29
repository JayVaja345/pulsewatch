
import { prisma } from "./lib/prisma.js";
import {
    scheduleRecurringMonitorCheck,
} from "./services/monitor-scheduler.service.js";

async function updateTestMonitorIntervals() {
    try {
        const monitors = await prisma.monitor.findMany({
            where: {
                name: {
                    startsWith: "Load Test -",
                },
            },
        });

        for (const monitor of monitors) {
            await scheduleRecurringMonitorCheck(monitor.id, 30);

            console.log(
                `Updated ${monitor.name} to 30 seconds`,
            );
        }

        console.log(`Updated ${monitors.length} monitors.`);
    } finally {
        await prisma.$disconnect();
    }
}

updateTestMonitorIntervals();
