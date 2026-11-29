
"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { MonitorCheck } from "@/lib/types";

export function ResponseTimeChart({
  checks,
}: {
  checks: MonitorCheck[];
}) {
  const data = checks
    .filter((check) => check.responseTimeMs !== null)
    .sort(
      (a, b) =>
        new Date(a.checkedAt).getTime() -
        new Date(b.checkedAt).getTime()
    )
    .map((check) => ({
      time: new Date(check.checkedAt).toLocaleTimeString("en", {
        hour: "numeric",
        minute: "2-digit",
      }),
      responseTime: check.responseTimeMs,
      checkedAt: check.checkedAt,
    }));

  return (
    <section className="rounded-lg border border-border bg-card">
      <div className="border-b border-border px-5 py-4">
        <h2 className="title-3">Response time</h2>
        <p className="caption-5 mt-1 text-muted-foreground">
          Response time across recorded health checks.
        </p>
      </div>

      <div className="p-5">
        {data.length === 0 ? (
          <div className="flex h-[280px] flex-col items-center justify-center text-center">
            <p className="body-5">No response time data yet</p>
            <p className="caption-5 mt-2 text-muted-foreground">
              Chart data will appear after health checks are recorded.
            </p>
          </div>
        ) : (
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                  vertical={false}
                />

                <XAxis
                  dataKey="time"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={30}
                />

                <YAxis
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value) => `${value}ms`}
                />

                <Tooltip
                  contentStyle={{
                    backgroundColor: "#181818",
                    border: "1px solid #313131",
                    borderRadius: "8px",
                    color: "#ffffff",
                    fontSize: "12px",
                  }}
                  labelStyle={{ color: "#9b9b9b" }}
                  formatter={(value) => [
                    `${value} ms`,
                    "Response time",
                  ]}
                  labelFormatter={(_, payload) => {
                    const checkedAt = payload?.[0]?.payload?.checkedAt;

                    return checkedAt
                      ? new Date(checkedAt).toLocaleString()
                      : "";
                  }}
                />

                <Area
                  type="monotone"
                  dataKey="responseTime"
                  stroke="#22c55e"
                  strokeWidth={2}
                  fill="#22c55e"
                  fillOpacity={0.1}
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </section>
  );
}
