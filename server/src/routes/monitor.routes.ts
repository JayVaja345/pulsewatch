
import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { createMonitorSchema, updateMonitorSchema } from "../schemas/monitor.schema.js";
import {
  scheduleMonitorCheck,
  scheduleRecurringMonitorCheck,
  removeRecurringMonitorCheck,
} from "../services/monitor-scheduler.service.js";

const router = Router();


router.get("/", async (req, res, next) => {
  try {
    const page = Math.max(1, Math.floor(Number(req.query.page) || 1));
    const limit = Math.min(
      100,
      Math.max(1, Math.floor(Number(req.query.limit) || 10))
    );

    const skip = (page - 1) * limit;

    const [monitors, total] = await Promise.all([
      prisma.monitor.findMany({
        skip,
        take: limit,
        orderBy: {
          createdAt: "desc",
        },
      }),
      prisma.monitor.count(),
    ]);

    res.status(200).json({
      success: true,
      data: monitors.map((monitor) => ({
        ...monitor,
        lastFencingToken: monitor.lastFencingToken.toString(),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
});



router.post("/", async (req, res, next) => {
  const result = createMonitorSchema.safeParse(req.body);

  if (!result.success) {
    res.status(400).json({
      success: false,
      message: "Invalid monitor data",
      errors: result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  try {
    const monitor = await prisma.$transaction(async (tx) => {
      // 1. Create the monitor
      const newMonitor = await tx.monitor.create({
        data: result.data,
      });

      // 2. Create an event requesting monitor scheduling
      await tx.outboxEvent.create({
        data: {
          eventType: "MONITOR_CREATED",
          payload: {
            monitorId: newMonitor.id,
          },
        },
      });

      return newMonitor;
    });

    // await scheduleMonitorCheck(monitor.id);
    // await scheduleRecurringMonitorCheck(
    //   monitor.id,
    //   monitor.checkIntervalSeconds,
    // );

    res.status(201).json({
      success: true,
      message: "Monitor created successfully",
      data: {
        ...monitor,
        lastFencingToken: monitor.lastFencingToken.toString(),
      },
    });
  } catch (error) {
    next(error);
  }
});


router.get("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    const monitor = await prisma.monitor.findUnique({
      where: { id },
    });

    if (!monitor) {
      return res.status(404).json({
        success: false,
        message: "Monitor not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        ...monitor,
        lastFencingToken: monitor.lastFencingToken.toString(),
      },
    });
  } catch (error) {
    next(error);
  }
});


router.get("/:id/checks", async (req, res, next) => {
  try {
    const { id } = req.params;

    // 1. Check whether the monitor exists
    const monitor = await prisma.monitor.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!monitor) {
      return res.status(404).json({
        success: false,
        message: "Monitor not found",
      });
    }

    // 2. Read pagination parameters
    const page = Math.max(1, Math.floor(Number(req.query.page) || 1));
    const limit = Math.min(
      100,
      Math.max(1, Math.floor(Number(req.query.limit) || 10))
    );

    const skip = (page - 1) * limit;

    // 3. Fetch history and total count
    const [checks, total] = await Promise.all([
      prisma.monitorCheck.findMany({
        where: { monitorId: id },
        skip,
        take: limit,
        orderBy: { checkedAt: "desc" },
      }),
      prisma.monitorCheck.count({
        where: { monitorId: id },
      }),
    ]);

    // 4. Return response
    return res.status(200).json({
      success: true,
      data: checks,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
});



router.delete("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    // 1. Check whether monitor exists
    const monitor = await prisma.monitor.findUnique({
      where: { id },
    });

    if (!monitor) {
      return res.status(404).json({
        success: false,
        message: "Monitor not found",
      });
    }

    // 2. Remove its recurring scheduler
    await removeRecurringMonitorCheck(id);

    // 3. Delete the monitor
    // Associated MonitorCheck records are deleted
    // automatically because of onDelete: Cascade.
    await prisma.monitor.delete({
      where: { id },
    });

    return res.status(200).json({
      success: true,
      message: "Monitor deleted successfully",
    });
  } catch (error) {
    next(error);
  }
});



router.patch("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    // 1. Validate incoming data
    const result = updateMonitorSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid monitor data",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    // 2. Check whether monitor exists
    const existingMonitor = await prisma.monitor.findUnique({
      where: { id },
    });

    if (!existingMonitor) {
      return res.status(404).json({
        success: false,
        message: "Monitor not found",
      });
    }

    // 3. Update monitor in database
    const updatedMonitor = await prisma.monitor.update({
      where: { id },
      data: result.data,
    });

    // 4. Update recurring schedule if interval changed
    if (
      result.data.checkIntervalSeconds !== undefined &&
      result.data.checkIntervalSeconds !== existingMonitor.checkIntervalSeconds &&
      updatedMonitor.isActive
    ) {
      await scheduleRecurringMonitorCheck(
        id,
        updatedMonitor.checkIntervalSeconds,
      );
    }

    // 5. Send response
    return res.status(200).json({
      success: true,
      message: "Monitor updated successfully",
      data: {
        ...updatedMonitor,
        lastFencingToken: updatedMonitor.lastFencingToken.toString(),
      },
    });
  } catch (error) {
    next(error);
  }
});



router.patch("/:id/pause", async (req, res, next) => {
  try {
    const { id } = req.params;

    const monitor = await prisma.monitor.findUnique({
      where: { id },
    });

    if (!monitor) {
      return res.status(404).json({
        message: "Monitor not found",
      });
    }

    await prisma.monitor.update({
      where: { id },
      data: { isActive: false },
    });

    await removeRecurringMonitorCheck(id);

    return res.status(200).json({
      message: "Monitor paused successfully",
    });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/resume", async (req, res, next) => {
  try {
    const { id } = req.params;

    const monitor = await prisma.monitor.findUnique({
      where: { id },
    });

    if (!monitor) {
      return res.status(404).json({
        message: "Monitor not found",
      });
    }

    const updatedMonitor = await prisma.monitor.update({
      where: { id },
      data: { isActive: true },
    });

    await scheduleMonitorCheck(
      id,
      `resume-${id}-${updatedMonitor.updatedAt.getTime()}`,
    );

    await scheduleRecurringMonitorCheck(
      id,
      updatedMonitor.checkIntervalSeconds,
    );

    return res.status(200).json({
      message: "Monitor resumed successfully",
    });
  } catch (error) {
    next(error);
  }
});

export default router;


router.get("/:id/stats", async (req, res, next) => {
  try {
    const { id } = req.params;

    // 1. Check whether monitor exists
    const monitor = await prisma.monitor.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!monitor) {
      return res.status(404).json({
        success: false,
        message: "Monitor not found",
      });
    }

    // 2. Define time periods
    const now = new Date();

    const periods = [
      { key: "24h", duration: 24 * 60 * 60 * 1000 },
      { key: "7d", duration: 7 * 24 * 60 * 60 * 1000 },
      { key: "30d", duration: 30 * 24 * 60 * 60 * 1000 },
    ] as const;

    // 3. Calculate statistics for each period
    const statistics = await Promise.all(
      periods.map(async ({ key, duration }) => {
        const startDate = new Date(now.getTime() - duration);

        const where = {
          monitorId: id,
          checkedAt: {
            gte: startDate,
            lte: now,
          },
        };

        const [totalChecks, successfulChecks, failedChecks, responseTime] =
          await Promise.all([
            prisma.monitorCheck.count({
              where,
            }),

            prisma.monitorCheck.count({
              where: {
                ...where,
                isUp: true,
              },
            }),

            prisma.monitorCheck.count({
              where: {
                ...where,
                isUp: false,
              },
            }),

            prisma.monitorCheck.aggregate({
              where: {
                ...where,
                isUp: true,
              },
              _avg: {
                responseTimeMs: true,
              },
            }),
          ]);

        const uptimePercentage =
          totalChecks > 0
            ? Number(
              ((successfulChecks / totalChecks) * 100).toFixed(2)
            )
            : null;

        return {
          period: key,
          uptimePercentage,
          totalChecks,
          successfulChecks,
          failedChecks,
          averageResponseTimeMs:
            responseTime._avg.responseTimeMs !== null
              ? Number(responseTime._avg.responseTimeMs.toFixed(2))
              : null,
        };
      })
    );

    // 4. Return statistics
    return res.status(200).json({
      success: true,
      data: statistics,
    });
  } catch (error) {
    next(error);
  }
});
