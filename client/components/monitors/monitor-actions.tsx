"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Pause, Play, Trash2 } from "lucide-react";

import {
  pauseMonitor,
  resumeMonitor,
  deleteMonitor,
  getMonitor,
} from "@/lib/api";

import { useMonitorStatus } from "@/components/monitors/monitor-status-provider";

export function MonitorActions({
  monitorId,
}: {
  monitorId: string;
}) {
  const router = useRouter();

  const { isActive, updateMonitorStatus } = useMonitorStatus();

  const [isLoading, setIsLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

   async function waitForMonitorState(expectedIsActive: boolean) {
    // Poll up to ~5s until the backend reflects the change.
    for (let i = 0; i < 10; i++) {
      const monitor = await getMonitor(monitorId);
      if (monitor.isActive === expectedIsActive) return monitor;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    throw new Error("Monitor update is taking longer than expected.");
  }

  async function handleToggle() {
    if (isLoading) return;

    const nextIsActive = !isActive;

    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      if (nextIsActive) {
        await resumeMonitor(monitorId);
      } else {
        await pauseMonitor(monitorId);
      }

      // Don't trust the PATCH response, wait for the real saved state.
      const updatedMonitor = await waitForMonitorState(nextIsActive);

      updateMonitorStatus(updatedMonitor.isActive, updatedMonitor.status);

      router.refresh();

      setSuccess(
        updatedMonitor.isActive
          ? "Monitor resumed successfully."
          : "Monitor paused successfully."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Monitor action failed."
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDelete() {
    setIsLoading(true);
    setError("");

    try {
      await deleteMonitor(monitorId);
      router.push("/monitors");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to delete monitor."
      );
      setIsLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleToggle}
          disabled={isLoading}
          className="inline-flex h-10 items-center gap-2 rounded-md border border-border px-4 text-sm transition-colors hover:bg-surface-secondary disabled:opacity-50"
        >
          {isLoading ? (
            <LoaderCircle size={15} className="animate-spin" />
          ) : isActive ? (
            <Pause size={15} />
          ) : (
            <Play size={15} />
          )}

          {isLoading
            ? isActive
              ? "Pausing..."
              : "Resuming..."
            : isActive
              ? "Pause monitor"
              : "Resume monitor"}
        </button>

        <button
          type="button"
          onClick={() => {
            setError("");
            setSuccess("");
            setShowDeleteConfirm(true);
          }}
          disabled={isLoading}
          className="inline-flex h-10 items-center gap-2 rounded-md border border-status-down/40 px-4 text-sm text-status-down transition-colors hover:bg-status-down/10 disabled:opacity-50"
        >
          <Trash2 size={15} />
          Delete
        </button>
      </div>

      {success && (
        <p role="status" className="caption-5 text-status-up">
          {success}
        </p>
      )}

      {error && (
        <p role="alert" className="caption-5 text-status-down">
          {error}
        </p>
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-monitor-title"
            className="w-full max-w-sm rounded-lg border border-border bg-card p-6 shadow-2xl"
          >
            <h2 id="delete-monitor-title" className="title-3">
              Delete monitor?
            </h2>

            <p className="body-6 mt-2 text-muted-foreground">
              This will permanently delete this monitor and its associated
              monitoring history. This action cannot be undone.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => setShowDeleteConfirm(false)}
                className="h-10 rounded-md border border-border px-4 text-sm hover:bg-surface-secondary disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={isLoading}
                onClick={handleDelete}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-status-down px-4 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                {isLoading && (
                  <LoaderCircle size={15} className="animate-spin" />
                )}
                Delete monitor
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}