
import { Activity, ArrowUpRight, Radio } from "lucide-react";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";

import { getMonitors } from "@/lib/api";
import type { Monitor } from "@/lib/types";

import { AddMonitorDialog } from "@/components/monitors/add-monitor-dialog";
import { StatusBadge } from "@/components/dashboard/status-badge";

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(date));
}

function MonitorList({ monitors }: { monitors: Monitor[] }) {
  if (monitors.length === 0) {
    return (
      <div className="flex flex-col items-center px-6 py-20 text-center">
        <div className="mb-5 flex size-14 items-center justify-center rounded-xl border border-border bg-surface-secondary">
          <Activity size={24} className="text-muted-foreground" />
        </div>

        <h3 className="title-3">No monitors yet</h3>

        <p className="body-6 mt-2 max-w-sm text-muted-foreground">
          Your monitoring workspace is empty. Add your first monitor to start
          tracking service availability.
        </p>

        <div className="mt-6">
          <AddMonitorDialog />
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border bg-[#111111]">
              <th className="px-6 py-4 caption-4 font-medium text-muted-foreground">
                MONITOR
              </th>

              <th className="px-5 py-4 caption-4 font-medium text-muted-foreground">
                STATUS
              </th>

              <th className="px-5 py-4 caption-4 font-medium text-muted-foreground">
                CHECK INTERVAL
              </th>

              <th className="px-5 py-4 caption-4 font-medium text-muted-foreground">
                LAST UPDATED
              </th>

              <th className="w-12 px-5 py-4" />
            </tr>
          </thead>

          <tbody>
            {monitors.map((monitor) => (
              <tr
                key={monitor.id}
                className="group border-b border-border last:border-0 transition-colors duration-300 hover:bg-[#202020]"
              >
                <td className="max-w-[420px] px-6 py-5">
                  <Link
                    href={`/monitors/${monitor.id}`}
                    className="block w-fit body-5 font-medium transition-colors hover:text-status-up focus-visible:outline-none focus-visible:underline"
                  >
                    {monitor.name}
                  </Link>

                  <p className="caption-5 mt-1.5 truncate text-muted-foreground">
                    {monitor.url}
                  </p>
                </td>

                <td className="px-5 py-5">
                  <StatusBadge
                    status={monitor.status}
                    isActive={monitor.isActive}
                  />
                </td>

                <td className="px-5 py-5">
                  <span className="text-sm tabular-nums text-muted-foreground">
                    Every {monitor.checkIntervalSeconds}s
                  </span>
                </td>

                <td className="px-5 py-5">
                  <span className="text-sm text-muted-foreground">
                    {formatDate(monitor.updatedAt)}
                  </span>
                </td>

                <td className="px-5 py-5 text-right">
                  <Link
                    href={`/monitors/${monitor.id}`}
                    aria-label={`View ${monitor.name}`}
                    className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-all duration-300 hover:bg-accent hover:text-foreground group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ArrowUpRight size={16} />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile monitor cards */}
      <div className="divide-y divide-border md:hidden">
        {monitors.map((monitor) => (
          <Link
            key={monitor.id}
            href={`/monitors/${monitor.id}`}
            className="block p-5 transition-colors hover:bg-surface-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="body-5 truncate font-medium">
                  {monitor.name}
                </p>

                <p className="caption-5 mt-1.5 break-all text-muted-foreground">
                  {monitor.url}
                </p>
              </div>

              <ArrowUpRight
                size={17}
                className="mt-1 shrink-0 text-muted-foreground"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <StatusBadge
                status={monitor.status}
                isActive={monitor.isActive}
              />

              <span className="caption-5 text-muted-foreground">
                Every {monitor.checkIntervalSeconds}s
              </span>
            </div>

            <p className="caption-5 mt-3 text-muted-foreground">
              Updated {formatDate(monitor.updatedAt)}
            </p>
          </Link>
        ))}
      </div>
    </>
  );
}

async function MonitorsContent() {
  let monitors: Monitor[];

  await connection();

  try {
    monitors = await getMonitors();
  } catch (error) {
    console.error("Failed to load monitors:", error);

    return (
      <main className="min-h-screen bg-[#080808]">
        <header className="border-b border-border px-6 py-7 md:px-10">
          <h1 className="heading-5">Monitors</h1>
          <p className="body-6 mt-1 text-muted-foreground">
            Manage and monitor your services.
          </p>
        </header>

        <div className="mx-auto max-w-[1440px] px-6 py-12 md:px-10">
          <section className="border border-status-down/40 bg-card p-6">
            <div className="flex items-center gap-3">
              <Activity size={20} className="text-status-down" />
              <h2 className="title-3">Unable to load monitors</h2>
            </div>

            <p className="body-6 mt-2 text-muted-foreground">
              Check that your backend is running, then refresh this page.
            </p>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#080808]">
      {/* Page header */}
      <header className="border-b border-border px-6 py-7 md:px-10">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-5">
          <div>
            <h1 className="heading-4">Monitors</h1>

            <p className="body-6 mt-1.5 text-muted-foreground">
              Manage and monitor your services.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 border border-border bg-[#111111] px-3 py-2">
              <Radio size={14} className="text-status-up" />

              <span className="text-sm tabular-nums">
                {monitors.length}
              </span>

              <span className="caption-5 text-muted-foreground">
                {monitors.length === 1 ? "Monitor" : "Monitors"}
              </span>
            </div>

            <AddMonitorDialog />
          </div>
        </div>
      </header>

      {/* Monitor list */}
      <div className="mx-auto max-w-[1440px] px-6 py-8 md:px-10">
        <section className="overflow-hidden border border-border bg-[#101010]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-5 md:px-6">
            <div>
              <h2 className="title-3">All monitors</h2>

              <p className="caption-5 mt-1.5 text-muted-foreground">
                Your registered services and their current health.
              </p>
            </div>

            <span className="caption-5 text-muted-foreground">
              {monitors.length} total
            </span>
          </div>

          <MonitorList monitors={monitors} />

          {monitors.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-[#0d0d0d] px-5 py-3.5 md:px-6">
              <p className="caption-5 text-muted-foreground">
                Showing all registered monitors
              </p>

              <p className="caption-5 tabular-nums text-muted-foreground">
                {monitors.length}{" "}
                {monitors.length === 1 ? "service" : "services"}
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default function MonitorsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#080808] px-6 py-12 text-sm text-muted-foreground">
          Loading monitors...
        </div>
      }
    >
      <MonitorsContent />
    </Suspense>
  );
}
