"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import type { MonitorStatus } from "@/lib/types";

type MonitorStatusContextType = {
  status: MonitorStatus;
  isActive: boolean;
  updateMonitorStatus: (
    nextIsActive: boolean,
    nextStatus: MonitorStatus
  ) => void;
};

const MonitorStatusContext =
  createContext<MonitorStatusContextType | null>(null);

export function MonitorStatusProvider({
  initialStatus,
  initialIsActive,
  children,
}: {
  initialStatus: MonitorStatus;
  initialIsActive: boolean;
  children: ReactNode;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [isActive, setIsActive] = useState(initialIsActive);

  // Sync with fresh server data after router.refresh()
  useEffect(() => {
    setStatus(initialStatus);
    setIsActive(initialIsActive);
  }, [initialStatus, initialIsActive]);

  function updateMonitorStatus(
    nextIsActive: boolean,
    nextStatus: MonitorStatus
  ) {
    setIsActive(nextIsActive);
    setStatus(nextStatus);
  }

  return (
    <MonitorStatusContext.Provider
      value={{ status, isActive, updateMonitorStatus }}
    >
      {children}
    </MonitorStatusContext.Provider>
  );
}

export function useMonitorStatus() {
  const context = useContext(MonitorStatusContext);

  if (!context) {
    throw new Error(
      "useMonitorStatus must be used inside MonitorStatusProvider"
    );
  }

  return context;
}

export function MonitorLiveStatusBadge() {
  const { status, isActive } = useMonitorStatus();

  if (!isActive) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
        <span className="size-2 rounded-full bg-muted-foreground" />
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
    <span className={`inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs ${config.color}`}>
      <span className={`size-2 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}

export function MonitorCurrentStatus() {
  const { status, isActive } = useMonitorStatus();

  if (!isActive) return <>Paused</>;

  return (
    <>
      {status === "UP"
        ? "Operational"
        : status === "DOWN"
          ? "Down"
          : "Pending"}
    </>
  );
}