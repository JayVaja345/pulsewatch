
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Clock3 } from "lucide-react";

import {
  MotionHeader,
  MotionDiv,
  MotionSection,
  MotionProvider,
  AnimatePresence,
  sectionVariants,
  cardVariants,
  headerVariants,
  hoverSpring,
  ease,
} from "@/components/monitors/motion-wrapper";

import {
  getMonitor,
  getMonitorChecksPage,
  getMonitorStats,
} from "@/lib/api";

import { CheckHistory } from "@/components/monitors/check-history";

import type {
  Monitor,
  MonitorCheck,
  PaginatedResponse,
  MonitorStats,
} from "@/lib/types";

import { EditMonitorDialog } from "@/components/monitors/edit-monitor-dialog";
import { ResponseTimeChart } from "@/components/dashboard/response-time-chart";
import { MonitorActions } from "@/components/monitors/monitor-actions";

import {
  MonitorStatusProvider,
  MonitorLiveStatusBadge,
  MonitorCurrentStatus,
} from "@/components/monitors/monitor-status-provider";

const staggerContainer = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.08,
    },
  },
};

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(date));
}

function MetricCard({
  label,
  value,
  description,
}: {
  label: string;
  value: ReactNode;
  description: string;
}) {
  return (
    <MotionDiv
      variants={cardVariants}
      whileHover={{
        y: -5,
        transition: hoverSpring,
      }}
      className="group rounded-lg border border-border bg-card p-5 transition-colors duration-300 hover:border-[#454545]"
    >
      <p className="caption-5 text-muted-foreground transition-colors duration-300 group-hover:text-foreground">
        {label}
      </p>

      <div className="heading-4 mt-3 tabular-nums">
        {value}
      </div>

      <p className="caption-5 mt-2 text-muted-foreground">
        {description}
      </p>
    </MotionDiv>
  );
}

async function MonitorDetailsContent({
  id,
}: {
  id: string;
}) {
  let stats: MonitorStats[];
  let monitor: Monitor;
  let checks: MonitorCheck[];
  let checksResult: PaginatedResponse<MonitorCheck>;

  try {
    [monitor, checksResult, stats] = await Promise.all([
      getMonitor(id),
      getMonitorChecksPage(id, 1, 10),
      getMonitorStats(id),
    ]);

    checks = checksResult.data;
  } catch (error) {
    console.error("Failed to load monitor details:", error);

    return (
      <MotionProvider>
        <main className="min-h-screen px-6 py-10 md:px-10">
          <MotionDiv
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, ease }}
          >
            <Link
              href="/monitors"
              className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft size={16} />
              Back to monitors
            </Link>
          </MotionDiv>

          <MotionDiv
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease }}
            className="rounded-lg border border-status-down/40 bg-card p-6"
          >
            <h2 className="title-3">
              Unable to load monitor
            </h2>

            <p className="body-6 mt-2 text-muted-foreground">
              The monitor could not be found or the backend request failed.
            </p>
          </MotionDiv>
        </main>
      </MotionProvider>
    );
  }

  const latestCheck = checks[0];

  const successfulChecks = checks.filter(
    (check) => check.isUp
  ).length;

  const successRate =
    checks.length > 0
      ? ((successfulChecks / checks.length) * 100).toFixed(1)
      : null;

  const uptime24h = stats.find((item) => item.period === "24h");
  const uptime7d = stats.find((item) => item.period === "7d");
  const uptime30d = stats.find((item) => item.period === "30d");

  const uptimePeriods = [
    { label: "LAST 24 HOURS", data: uptime24h },
    { label: "LAST 7 DAYS", data: uptime7d },
    { label: "LAST 30 DAYS", data: uptime30d },
  ];

  return (
    <MonitorStatusProvider
      initialStatus={monitor.status}
      initialIsActive={monitor.isActive}
    >
      <MotionProvider>
        <main className="min-h-screen">
          {/* Monitor header */}
          <MotionHeader
            variants={headerVariants}
            initial="hidden"
            animate="visible"
            className="border-b border-border px-6 py-6 md:px-10"
          >
            <MotionDiv
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45, delay: 0.15, ease }}
            >
              <Link
                href="/monitors"
                className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                <ArrowLeft size={16} />
                Back to monitors
              </Link>
            </MotionDiv>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="heading-5">
                    {monitor.name}
                  </h1>

                  <MotionDiv
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{
                      type: "spring",
                      stiffness: 260,
                      damping: 16,
                      delay: 0.25,
                    }}
                  >
                    <MonitorLiveStatusBadge />
                  </MotionDiv>
                </div>

                <MotionDiv
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.2, ease }}
                >
                  <a
                    href={monitor.url}
                    target="_blank"
                    rel="noreferrer"
                    className="body-6 mt-2 inline-block break-all text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {monitor.url}
                  </a>
                </MotionDiv>
              </div>

              <MotionDiv
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.2, ease }}
                className="flex flex-wrap items-center gap-4"
              >
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock3 size={16} />
                  Every {monitor.checkIntervalSeconds} seconds
                </div>

                <EditMonitorDialog monitor={monitor} />
                <MonitorActions monitorId={monitor.id} />
              </MotionDiv>
            </div>
          </MotionHeader>

          {/* Page content */}
          <div className="mx-auto max-w-[1440px] space-y-8 px-6 py-8 md:px-10">

            {/* Monitor overview */}
            <MotionSection
              variants={sectionVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
            >
              <h2 className="title-3 mb-4">
                Monitor overview
              </h2>

              <MotionDiv
                variants={staggerContainer}
                initial="hidden"
                animate="visible"
                className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
              >
                <MetricCard
                  label="CURRENT STATUS"
                  value={<MonitorCurrentStatus />}
                  description="Latest reported monitor status"
                />

                <MetricCard
                  label="LATEST RESPONSE"
                  value={
                    latestCheck?.responseTimeMs != null
                      ? `${latestCheck.responseTimeMs} ms`
                      : "—"
                  }
                  description="Most recent recorded check"
                />

                <MetricCard
                  label="LAST 10 CHECKS SUCCESS RATE"
                  value={
                    successRate != null
                      ? `${successRate}%`
                      : "—"
                  }
                  description={`Based on ${checks.length} returned checks`}
                />

                <MetricCard
                  label="TOTAL CHECKS"
                  value={String(checksResult.pagination.total)}
                  description="Total recorded checks"
                />
              </MotionDiv>

              <MotionDiv
                initial={{ opacity: 0, y: 28, scale: 0.985 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.75, delay: 0.12, ease }}
                className="mt-5 overflow-hidden rounded-lg"
              >
                <ResponseTimeChart checks={checks} />
              </MotionDiv>
            </MotionSection>

            {/* Uptime statistics */}
            <MotionSection
              variants={sectionVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
            >
              <h2 className="title-3 mb-4">
                Uptime statistics
              </h2>

              <MotionDiv
                variants={staggerContainer}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.15 }}
                className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
              >
                <AnimatePresence initial={false}>
                  {uptimePeriods.map(({ label, data }) => (
                    <MotionDiv
                      key={label}
                      variants={cardVariants}
                      whileHover={{
                        y: -5,
                        transition: hoverSpring,
                      }}
                      className="rounded-lg border border-border bg-card p-5 transition-colors duration-300 hover:border-[#454545]"
                    >
                      <p className="caption-5 text-muted-foreground">
                        {label}
                      </p>

                      <p className="heading-4 mt-3 tabular-nums">
                        {data?.uptimePercentage != null
                          ? `${data.uptimePercentage}%`
                          : "—"}
                      </p>

                      <p className="caption-5 mt-2 text-muted-foreground">
                        {data
                          ? `${data.totalChecks} checks · ${data.successfulChecks} successful · ${data.failedChecks} failed · ${
                              data.averageResponseTimeMs != null
                                ? `${data.averageResponseTimeMs.toFixed(2)} ms average`
                                : "No response data"
                            }`
                          : "No check data available"}
                      </p>
                    </MotionDiv>
                  ))}
                </AnimatePresence>
              </MotionDiv>
            </MotionSection>

            {/* Check history */}
            <MotionSection
              variants={sectionVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.08 }}
            >
              <CheckHistory
                monitorId={monitor.id}
                initialChecks={checks}
                initialPagination={checksResult.pagination}
              />
            </MotionSection>

            {/* Monitor information */}
            <MotionSection
              variants={sectionVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
              whileHover={{
                y: -3,
                transition: hoverSpring,
              }}
              className="rounded-lg border border-border bg-card p-5 transition-colors duration-300 hover:border-[#454545]"
            >
              <h2 className="title-3">
                Monitor information
              </h2>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="caption-5 text-muted-foreground">
                    Created
                  </p>

                  <p className="body-5 mt-1">
                    {formatDate(monitor.createdAt)}
                  </p>
                </div>

                <div>
                  <p className="caption-5 text-muted-foreground">
                    Last updated
                  </p>

                  <p className="body-5 mt-1">
                    {formatDate(monitor.updatedAt)}
                  </p>
                </div>

                <div>
                  <p className="caption-5 text-muted-foreground">
                    Check interval
                  </p>

                  <p className="body-5 mt-1">
                    {monitor.checkIntervalSeconds} seconds
                  </p>
                </div>

                <div>
                  <p className="caption-5 text-muted-foreground">
                    Monitor ID
                  </p>

                  <p className="body-6 mt-1 break-all font-mono text-muted-foreground">
                    {monitor.id}
                  </p>
                </div>
              </div>
            </MotionSection>

          </div>
        </main>
      </MotionProvider>
    </MonitorStatusProvider>
  );
}

async function MonitorDetailsLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <MonitorDetailsContent id={id} />;
}

export default function MonitorDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="px-6 py-12 text-muted-foreground">
          Loading monitor details...
        </div>
      }
    >
      <MonitorDetailsLoader params={params} />
    </Suspense>
  );
}
