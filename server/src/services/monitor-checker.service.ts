
export type MonitorCheckResult = {
  isUp: boolean;
  statusCode: number | null;
  responseTimeMs: number;
  error: string | null;
};

export async function checkMonitor(
  url: string,
  timeoutMs = 5000,
  signal?: AbortSignal,
): Promise<MonitorCheckResult> {
  const startTime = performance.now();

  try {
    const response = await fetch(url, {
      method: "GET",
      signal: signal
        ? AbortSignal.any([
          signal,
          AbortSignal.timeout(timeoutMs),
        ])
        : AbortSignal.timeout(timeoutMs),
      redirect: "manual",
    });

    const responseTimeMs = Math.round(performance.now() - startTime);

    return {
      isUp: response.status >= 200 && response.status < 400,
      statusCode: response.status,
      responseTimeMs,
      error: null,
    };
  } catch (error) {

    if (signal?.aborted) {
      throw error;
    }

    const responseTimeMs = Math.round(performance.now() - startTime);

    return {
      isUp: false,
      statusCode: null,
      responseTimeMs,
      error:
        error instanceof Error
          ? error.message
          : "Unknown monitoring error",
    };
  }
}
