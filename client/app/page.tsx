
import {
  Activity,
  XCircle,
  ArrowUpRight,
} from "lucide-react";
import Link from "next/link";

import { connection } from "next/server";
import { ResponseTimeChart } from "@/components/dashboard/response-time-chart";
import { MonitoringScene } from "@/components/dashboard/monitoring-scene";
import { getMonitors, getMonitorChecks } from "@/lib/api";
import { AutoRefresh } from "@/components/dashboard/auto-refresh";

import type {
  Monitor,
  MonitorStatus,
  MonitorCheck,
} from "@/lib/types";

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(date));
}

function StatusBadge({
  status,
  isActive,
}: {
  status: MonitorStatus;
  isActive: boolean;
}) {
  if (!isActive) {
    return (
      <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
        <span className="size-1.5 rounded-full bg-muted-foreground" />
        Paused
      </span>
    );
  }

  const config = {
    UP: {
      label: "Operational",
      color: "text-status-up",
      dot: "bg-status-up",
    },
    DOWN: {
      label: "Down",
      color: "text-status-down",
      dot: "bg-status-down",
    },
    PENDING: {
      label: "Pending",
      color: "text-status-pending",
      dot: "bg-status-pending",
    },
  }[status];

  return (
    <span className={`inline-flex items-center gap-2 text-xs ${config.color}`}>
      <span className={`size-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}

function MonitorTable({ monitors }: { monitors: Monitor[] }) {
  if (monitors.length === 0) {
    return (
      <div className="px-5 py-16 text-center">
        <Activity
          className="mx-auto mb-3 text-muted-foreground"
          size={24}
        />

        <h3 className="title-3">No monitors yet</h3>

        <p className="body-6 mt-2 text-muted-foreground">
          Add your first monitor to start tracking availability.
        </p>

        <Link
          href="/monitors"
          className="mt-4 inline-flex text-sm underline underline-offset-4"
        >
          View monitors
        </Link>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] text-left">
        <thead>
          <tr className="border-b border-border bg-[#111111]">
            {["MONITOR", "STATUS", "INTERVAL", "UPDATED", ""].map(
              (heading, index) => (
                <th
                  key={index}
                  className="px-5 py-3 caption-4 font-medium text-muted-foreground"
                >
                  {heading}
                </th>
              )
            )}
          </tr>
        </thead>

        <tbody>
          {monitors.map((monitor) => (
            <tr
              key={monitor.id}
              className="border-b border-border last:border-0 transition-colors duration-300 hover:bg-[#202020]"
            >
              <td className="px-5 py-4">
                <Link
                  href={`/monitors/${monitor.id}`}
                  className="body-5 font-medium hover:text-muted-foreground focus-visible:outline-none focus-visible:underline"
                >
                  {monitor.name}
                </Link>

                <p className="caption-5 mt-1 max-w-[320px] truncate text-muted-foreground">
                  {monitor.url}
                </p>
              </td>

              <td className="px-5 py-4">
                <StatusBadge
                  status={monitor.status}
                  isActive={monitor.isActive}
                />
              </td>

              <td className="px-5 py-4 text-sm tabular-nums text-muted-foreground">
                {monitor.checkIntervalSeconds}s
              </td>

              <td className="px-5 py-4 text-sm text-muted-foreground">
                {formatDate(monitor.updatedAt)}
              </td>

              <td className="px-5 py-4 text-right">
                <Link
                  href={`/monitors/${monitor.id}`}
                  aria-label={`View ${monitor.name}`}
                  className="inline-flex text-muted-foreground transition-colors hover:text-foreground"
                >
                  <ArrowUpRight size={17} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RecentActivity({
  checks,
  monitors,
}: {
  checks: MonitorCheck[];
  monitors: Monitor[];
}) {
  return (
    <section className="border border-border bg-[#111111]">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <h2 className="title-3">Event log</h2>
        <Activity size={17} className="text-muted-foreground" />
      </div>

      {checks.length === 0 ? (
        <p className="px-5 py-10 text-center body-6 text-muted-foreground">
          No check history available yet.
        </p>
      ) : (
        <div className="divide-y divide-border">
          {checks.map((check) => {
            const monitor = monitors.find(
              (item) => item.id === check.monitorId
            );

            return (
              <div
                key={check.id}
                className="flex items-start gap-3 px-5 py-4"
              >
                <span
                  className={`mt-1.5 size-2 shrink-0 rounded-full ${
                    check.isUp ? "bg-status-up" : "bg-status-down"
                  }`}
                />

                <div className="min-w-0 flex-1">
                  <p className="body-5 truncate">
                    <span className="font-medium">
                      {monitor?.name ?? "Unknown monitor"}
                    </span>

                    <span className="text-muted-foreground">
                      {" "}
                      {check.isUp ? "check passed" : "check failed"}
                    </span>
                  </p>

                  <p className="caption-5 mt-1 text-muted-foreground">
                    {check.error
                      ? check.error
                      : `HTTP ${check.statusCode ?? "—"} · ${
                          check.responseTimeMs ?? "—"
                        } ms`}
                  </p>
                </div>

                <span className="caption-5 shrink-0 text-muted-foreground">
                  {formatDate(check.checkedAt)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default async function Home() {
  let monitors: Monitor[];

  await connection();

  try {
    monitors = await getMonitors();
  } catch (error) {
    console.error("Failed to load monitors:", error);

    return (
      <div className="min-h-screen bg-[#080808]">
        <header className="flex min-h-20 items-center border-b border-border px-6 md:px-10">
          <h1 className="heading-5">Overview</h1>
        </header>

        <div className="mx-auto max-w-[1440px] px-6 py-12 md:px-10">
          <div className="border border-status-down/40 bg-card p-6">
            <div className="flex items-center gap-3">
              <XCircle className="text-status-down" size={20} />
              <h2 className="title-3">Unable to load monitors</h2>
            </div>

            <p className="body-6 mt-2 text-muted-foreground">
              Check that your backend is running on port 5000, then refresh
              this page.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const checkResults = await Promise.allSettled(
    monitors.map((monitor) => getMonitorChecks(monitor.id))
  );

  const checks: MonitorCheck[] = checkResults
    .filter(
      (result): result is PromiseFulfilledResult<MonitorCheck[]> =>
        result.status === "fulfilled"
    )
    .flatMap((result) => result.value)
    .sort(
      (a, b) =>
        new Date(a.checkedAt).getTime() -
        new Date(b.checkedAt).getTime()
    );

  const recentChecks = [...checks].reverse().slice(0, 5);

  const total = monitors.length;

  const operational = monitors.filter(
    (monitor) => monitor.isActive && monitor.status === "UP"
  ).length;

  const down = monitors.filter(
    (monitor) => monitor.isActive && monitor.status === "DOWN"
  ).length;

  const paused = monitors.filter(
    (monitor) => !monitor.isActive
  ).length;

  const pending = monitors.filter(
    (monitor) => monitor.isActive && monitor.status === "PENDING"
  ).length;

  return (
    <div className="min-h-screen bg-[#080808]">
      <AutoRefresh />

      <header className="flex min-h-20 items-center justify-between gap-4 border-b border-[#292929] bg-[#080808] px-6 md:px-10">
        <h1 className="heading-5">Overview</h1>

        <span className="inline-flex shrink-0 items-center gap-2 caption-5 text-status-up">
          <span className="size-1.5 rounded-full bg-status-up shadow-[0_0_8px_#22c55e]" />
          API CONNECTED
        </span>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-6 px-6 py-7 md:px-10">
        <section>
          <h2 className="heading-4">Control center</h2>

          <p className="body-6 mt-1 text-muted-foreground">
            Infrastructure health and endpoint performance.
          </p>
        </section>

        <section className="overflow-hidden border border-[#303030] bg-[#080d0a]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#303030] px-5 py-4">
            <h2 className="title-3">Live topology</h2>

            <span className="inline-flex items-center gap-2 caption-5 text-status-up">
              <span className="size-1.5 rounded-full bg-status-up" />
              LIVE
            </span>
          </div>

          <div className="grid lg:grid-cols-[1.5fr_0.8fr]">
            <MonitoringScene monitors={monitors} />

            <div className="flex flex-col justify-center border-t border-[#303030] p-6 lg:border-l lg:border-t-0">
              <p className="caption-5 text-muted-foreground">
                REGISTERED ENDPOINTS
              </p>

              <p className="mt-2 text-5xl font-semibold tabular-nums">
                {total}
              </p>

              <div className="mt-8 space-y-4">
                {[
                  {
                    label: "Operational",
                    value: operational,
                    color: "#22c55e",
                  },
                  {
                    label: "Down",
                    value: down,
                    color: "#ef4444",
                  },
                  {
                    label: "Pending",
                    value: pending,
                    color: "#eab308",
                  },
                  {
                    label: "Paused",
                    value: paused,
                    color: "#737373",
                  },
                ].map((item) => (
                  <div key={item.label}>
                    <div className="mb-2 flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        {item.label}
                      </span>

                      <span className="tabular-nums">{item.value}</span>
                    </div>

                    <div className="h-1 bg-[#292929]">
                      <div
                        className="h-full transition-all duration-500"
                        style={{
                          width:
                            total > 0
                              ? `${(item.value / total) * 100}%`
                              : "0%",
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 border-t border-[#303030] pt-4">
                <p className="caption-5 text-muted-foreground">
                  Status based on current monitor responses
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="overflow-hidden border border-border bg-[#101010] p-4 sm:p-5">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="title-3">Response time</h2>
              <p className="caption-5 mt-1 text-muted-foreground">
                Recent monitor check performance
              </p>
            </div>

            <Activity size={18} className="shrink-0 text-status-up" />
          </div>

          <ResponseTimeChart checks={checks} />
        </section>

        <section className="overflow-hidden border border-border bg-[#101010]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
            <h2 className="title-3">Monitors</h2>

            <Link
              href="/monitors"
              className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              View all <ArrowUpRight size={15} />
            </Link>
          </div>

          <MonitorTable monitors={monitors} />

          <div className="border-t border-border px-5 py-3">
            <p className="caption-5 text-muted-foreground">
              {total} endpoints tracked · {pending} awaiting first check
            </p>
          </div>
        </section>

        <RecentActivity
          checks={recentChecks}
          monitors={monitors}
        />
      </main>
    </div>
  );
}
