
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, X, LoaderCircle } from "lucide-react";

import { updateMonitor } from "@/lib/api";
import type { Monitor } from "@/lib/types";

const intervals = [
  { label: "30 seconds", value: 30 },
  { label: "1 minute", value: 60 },
  { label: "5 minutes", value: 300 },
  { label: "10 minutes", value: 600 },
  { label: "30 minutes", value: 1800 },
  { label: "1 hour", value: 3600 },
];

export function EditMonitorDialog({
  monitor,
}: {
  monitor: Monitor;
}) {
  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState(monitor.name);
  const [url, setUrl] = useState(monitor.url);
  const [interval, setInterval] = useState(
    String(monitor.checkIntervalSeconds)
  );
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function resetForm() {
    setName(monitor.name);
    setUrl(monitor.url);
    setInterval(String(monitor.checkIntervalSeconds));
    setError("");
  }

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();
    setError("");

    const trimmedName = name.trim();
    const trimmedUrl = url.trim();

    if (!trimmedName) {
      setError("Please enter a monitor name.");
      return;
    }

    try {
      const parsedUrl = new URL(trimmedUrl);

      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        setError("URL must use HTTP or HTTPS.");
        return;
      }
    } catch {
      setError("Please enter a valid URL.");
      return;
    }

    setIsSubmitting(true);

    try {
      await updateMonitor(monitor.id, {
        name: trimmedName,
        url: trimmedUrl,
        checkIntervalSeconds: Number(interval),
      });

      setIsOpen(false);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          resetForm();
          setIsOpen(true);
        }}
        className="inline-flex h-10 items-center gap-2 rounded-md border border-border px-4 text-sm transition-colors duration-300 hover:bg-surface-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <Pencil size={15} />
        Edit monitor
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !isSubmitting) {
              setIsOpen(false);
              resetForm();
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-monitor-title"
            className="w-full max-w-md rounded-lg border border-border bg-card p-6 shadow-2xl"
          >
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h2 id="edit-monitor-title" className="title-2">
                  Edit monitor
                </h2>
                <p className="body-6 mt-1 text-muted-foreground">
                  Update your monitoring settings.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  resetForm();
                }}
                disabled={isSubmitting}
                aria-label="Close dialog"
                className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-surface-secondary hover:text-foreground disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label htmlFor="edit-monitor-name" className="body-5">
                  Monitor name
                </label>
                <input
                  id="edit-monitor-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={100}
                  disabled={isSubmitting}
                  className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-foreground disabled:opacity-50"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="edit-monitor-url" className="body-5">
                  Website URL
                </label>
                <input
                  id="edit-monitor-url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  required
                  disabled={isSubmitting}
                  className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-foreground disabled:opacity-50"
                />
                <p className="caption-5 text-muted-foreground">
                  The URL must use HTTP or HTTPS.
                </p>
              </div>

              <div className="space-y-2">
                <label htmlFor="edit-monitor-interval" className="body-5">
                  Check interval
                </label>
                <select
                  id="edit-monitor-interval"
                  value={interval}
                  onChange={(e) => setInterval(e.target.value)}
                  disabled={isSubmitting}
                  className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm outline-none transition-colors focus:border-foreground disabled:opacity-50"
                >
                  {intervals.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-md border border-status-down/40 bg-status-down/10 px-3 py-2 text-sm text-status-down"
                >
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-3 border-t border-border pt-5">
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    resetForm();
                  }}
                  disabled={isSubmitting}
                  className="h-10 rounded-md border border-border px-4 text-sm transition-colors hover:bg-surface-secondary disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-white px-4 text-sm font-medium text-black transition-colors hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting && (
                    <LoaderCircle
                      size={16}
                      className="animate-spin"
                    />
                  )}
                  {isSubmitting ? "Saving..." : "Save changes"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
