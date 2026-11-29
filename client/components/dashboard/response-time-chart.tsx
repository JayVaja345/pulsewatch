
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
  const recentChecks = checks
    .filter((check) => check.responseTimeMs !== null)
    .slice(-30);

  // Group checks recorded in the same minute.
  const groupedChecks = new Map<
    string,
    {
      total: number;
      count: number;
      timestamp: number;
    }
  >();

  recentChecks.forEach((check) => {
    const date = new Date(check.checkedAt);

    const minuteKey = [
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      date.getHours(),
      date.getMinutes(),
    ].join("-");

    const existing = groupedChecks.get(minuteKey);

    if (existing) {
      existing.total += check.responseTimeMs ?? 0;
      existing.count += 1;
    } else {
      groupedChecks.set(minuteKey, {
        total: check.responseTimeMs ?? 0,
        count: 1,
        timestamp: date.getTime(),
      });
    }
  });

  const chartData = Array.from(groupedChecks.values()).map((item) => ({
    time: new Date(item.timestamp).toLocaleTimeString("en", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    response: Math.round(item.total / item.count),
  }));

  const average = recentChecks.length
    ? Math.round(
        recentChecks.reduce(
          (sum, check) => sum + (check.responseTimeMs ?? 0),
          0
        ) / recentChecks.length
      )
    : null;

  return (
    <div>
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className="heading-5 tabular-nums">
            {average === null ? "—" : `${average} ms`}
          </p>

          <p className="caption-5 mt-1 text-muted-foreground">
            Average response
          </p>
        </div>

        <p className="caption-5 text-muted-foreground">
          Last {recentChecks.length} checks
        </p>
      </div>

      {chartData.length === 0 ? (
        <div className="flex h-64 items-center justify-center">
          <p className="body-6 text-muted-foreground">
            No response time data available yet.
          </p>
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
            >
              <CartesianGrid
                stroke="#313131"
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="time"
                tick={{ fill: "#9b9b9b", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickMargin={12}
                minTickGap={32}
              />

              <YAxis
                tick={{ fill: "#9b9b9b", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickMargin={8}
                tickFormatter={(value) => `${value} ms`}
              />

              <Tooltip
                contentStyle={{
                  backgroundColor: "#1f1f1f",
                  border: "1px solid #313131",
                  borderRadius: "8px",
                  color: "#ffffff",
                  fontSize: "12px",
                }}
                formatter={(value) => [`${value} ms`, "Response time"]}
              />

              <Area
                type="monotone"
                dataKey="response"
                stroke="#22c55e"
                strokeWidth={2}
                fill="#22c55e"
                fillOpacity={0.08}
                activeDot={{ r: 4, fill: "#22c55e" }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
