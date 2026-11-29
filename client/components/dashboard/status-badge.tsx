
import type { MonitorStatus } from "@/lib/types";

export function StatusBadge({
  status,
  isActive,
}: {
  status: MonitorStatus;
  isActive: boolean;
}) {
  if (!isActive) {
    return (
      <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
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
    <span
      className={`inline-flex items-center gap-2 text-xs font-medium ${config.color}`}
    >
      <span className={`size-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}
