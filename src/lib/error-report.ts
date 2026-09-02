export interface ClientErrorInfo {
  message: string;
  source?: string;
  stack?: string;
  url?: string;
}

export function reportClientError(info: ClientErrorInfo): void {
  if (typeof window === "undefined") return;
  try {
    void fetch("/api/telemetry/error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: String(info.message).slice(0, 1000),
        source: info.source?.slice(0, 500),
        stack: info.stack?.slice(0, 10_000),
        url: info.url ?? window.location.href,
      }),
    }).catch(() => {});
  } catch {
    // Reporting must never break the app.
  }
}

export function installGlobalErrorHandlers(): () => void {
  function onError(event: ErrorEvent) {
    reportClientError({
      message: event.message || "Unknown window error",
      source: event.filename,
      stack: event.error instanceof Error ? event.error.stack : undefined,
      url: window.location.href,
    });
  }
  function onRejection(event: PromiseRejectionEvent) {
    const reason = event.reason;
    reportClientError({
      message:
        reason instanceof Error ? reason.message : String(reason ?? "Rejection"),
      stack: reason instanceof Error ? reason.stack : undefined,
      url: window.location.href,
    });
  }
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);
  return () => {
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", onRejection);
  };
}