
"use client";

import { useState } from "react";
import { getMonitorChecksPage } from "@/lib/api";
import type {
  MonitorCheck,
  PaginationMeta,
} from "@/lib/types";

interface CheckHistoryProps {
  monitorId: string;
  initialChecks: MonitorCheck[];
  initialPagination: PaginationMeta;
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(date));
}

export function CheckHistory({
  monitorId,
  initialChecks,
  initialPagination,
}: CheckHistoryProps) {
  const [checks, setChecks] = useState(initialChecks);
  const [pagination, setPagination] = useState(initialPagination);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function changePage(page: number) {
    if (
      loading ||
      page < 1 ||
      page > pagination.totalPages ||
      page === pagination.page
    ) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await getMonitorChecksPage(
        monitorId,
        page,
        pagination.limit
      );

      setChecks(result.data);
      setPagination(result.pagination);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load check history."
      );
    } finally {
      setLoading(false);
    }
  }

  const timelineChecks = [...checks].reverse();

  return (
    <section className="rounded-lg border border-border bg-card">
      <div className="border-b border-border p-5">
        <div>
          <h2 className="title-3">Check History</h2>
          <p className="caption-2 mt-1 text-muted-foreground">
            Recent monitoring results
          </p>
        </div>

        <div className="mt-5">
          <div className="mb-3 flex items-center justify-between">
            <p className="caption-2 text-muted-foreground">
              Status timeline
            </p>

            <div className="flex items-center gap-4">
              <span className="flex items-center gap-2 caption-2 text-muted-foreground">
                <span className="h-2 w-2 rounded-sm bg-green-500" />
                Operational
              </span>

              <span className="flex items-center gap-2 caption-2 text-muted-foreground">
                <span className="h-2 w-2 rounded-sm bg-red-500" />
                Failed
              </span>
            </div>
          </div>

          {timelineChecks.length > 0 ? (
            <div
              className="flex gap-1"
              aria-label="Check status timeline"
            >
              {timelineChecks.map((check) => (
                <div
                  key={check.id}
                  title={`${check.isUp ? "Operational" : "Failed"} · ${formatDate(check.checkedAt)}`}
                  aria-label={`${check.isUp ? "Operational" : "Failed"} at ${formatDate(check.checkedAt)}`}
                  className={`h-9 min-w-0 flex-1 rounded-sm transition-opacity hover:opacity-70 ${
                    check.isUp ? "bg-green-500" : "bg-red-500"
                  }`}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-md border border-border px-4 py-8 text-center">
              <p className="text-sm text-muted-foreground">
                No check data available for this page.
              </p>
            </div>
          )}

          <div className="mt-2 flex justify-between">
            <span className="caption-3 text-muted-foreground">
              Oldest check
            </span>
            <span className="caption-3 text-muted-foreground">
              Newest check
            </span>
          </div>

          <p className="caption-3 mt-3 text-muted-foreground">
            Showing {checks.length} checks from this page
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between border-b border-border p-4">
        <h3 className="title-4">Recent results</h3>

        <span className="caption-2 text-muted-foreground">
          {pagination.total} total checks
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="border-b border-border">
            <tr className="caption-2 text-muted-foreground">
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Status code</th>
              <th className="px-4 py-3 font-medium">Response time</th>
              <th className="px-4 py-3 font-medium">Checked at</th>
            </tr>
          </thead>

          <tbody>
            {checks.map((check) => (
              <tr
                key={check.id}
                className="border-b border-border last:border-0"
              >
                <td className="px-4 py-3">
                  <span
                    className={
                      check.isUp
                        ? "text-green-500"
                        : "text-red-500"
                    }
                  >
                    {check.isUp ? "Operational" : "Failed"}
                  </span>
                </td>

                <td className="px-4 py-3 text-sm text-muted-foreground">
                  {check.statusCode ?? "—"}
                </td>

                <td className="px-4 py-3 font-mono text-sm">
                  {check.responseTimeMs != null
                    ? `${check.responseTimeMs} ms`
                    : "—"}
                </td>

                <td className="px-4 py-3 text-sm text-muted-foreground">
                  {formatDate(check.checkedAt)}
                </td>
              </tr>
            ))}

            {checks.length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-8 text-center text-sm text-muted-foreground"
                >
                  No check history available.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {error && (
        <p className="px-4 pt-3 text-sm text-red-500">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between gap-4 p-4">
        <p className="text-sm text-muted-foreground">
          Page {pagination.page} of {Math.max(pagination.totalPages, 1)}
        </p>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => changePage(pagination.page - 1)}
            disabled={loading || pagination.page <= 1}
            className="rounded-md border border-border px-3 py-2 text-sm transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>

          <button
            type="button"
            onClick={() => changePage(pagination.page + 1)}
            disabled={
              loading || pagination.page >= pagination.totalPages
            }
            className="rounded-md border border-border px-3 py-2 text-sm transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? "Loading..." : "Next"}
          </button>
        </div>
      </div>
    </section>
  );
}
