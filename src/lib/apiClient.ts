/**
 * Shared API client for all KisanVision AI & external API requests:
 * - Sequential request queue so two AI calls never overlap
 * - Retry with exponential backoff (2s, 4s, 8s — max 3 retries) on 429 / quota / transient 5xx
 * - 5-second cooldown after each AI API call to prevent accidental rapid-fire quota burn
 * - Never leaks raw "API quota reached" messages to UI components
 */

export const AI_COOLDOWN_MS = 5000;
const RETRY_DELAYS_MS = [2000, 4000, 8000];

export class ApiClientError extends Error {
  status: number;
  code: string;
  isQuotaOrBusy: boolean;
  retryAfterSeconds: number;

  constructor(
    message: string,
    opts: {
      status?: number;
      code?: string;
      isQuotaOrBusy?: boolean;
      retryAfterSeconds?: number;
    } = {}
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = opts.status ?? 500;
    this.code = opts.code ?? "REQUEST_FAILED";
    this.isQuotaOrBusy = opts.isQuotaOrBusy ?? false;
    this.retryAfterSeconds = opts.retryAfterSeconds ?? 30;
  }
}

let aiQueueTail: Promise<void> = Promise.resolve();
let lastAiCallEndedAt = 0;

function isRetryableStatusOrMessage(status: number, msg: string): boolean {
  const lower = msg.toLowerCase();
  return (
    status === 429 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    status === 0 ||
    lower.includes("quota") ||
    lower.includes("rate limit") ||
    lower.includes("resource_exhausted") ||
    lower.includes("too many requests") ||
    lower.includes("temporarily")
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function getAiCooldownRemainingSeconds(): number {
  const remainingMs = AI_COOLDOWN_MS - (Date.now() - lastAiCallEndedAt);
  return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
}

export interface ApiFetchOptions {
  method?: "GET" | "POST";
  body?: unknown;
  /** True for Gemini/AI routes — serialized via global queue + 5s cooldown. */
  isAiEndpoint?: boolean;
  /** Maximum retries on 429 / quota / 5xx (defaults to 3: waits 2s, 4s, 8s). */
  maxRetries?: number;
  /** Skip waiting for cooldown when user explicitly hits Retry after a 30s countdown. */
  skipCooldownWait?: boolean;
  /** Request timeout in milliseconds (defaults to 15000ms = 15s). */
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 15000;

async function executeWithBackoff<T>(
  url: string,
  opts: ApiFetchOptions
): Promise<T> {
  const maxRetries = Math.min(opts.maxRetries ?? 3, RETRY_DELAYS_MS.length);
  const method = opts.method ?? (opts.body !== undefined ? "POST" : "GET");
  const isAi = opts.isAiEndpoint ?? url.startsWith("/api/");
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  let lastError: ApiClientError | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const headers: Record<string, string> = {};
      if (opts.body !== undefined) {
        headers["Content-Type"] = "application/json";
      }
      if (isAi && url.startsWith("/api/")) {
        // Tell server.ts that client handles the 2s/4s/8s exponential backoff so delays do not multiply
        headers["X-Client-Managed-Retry"] = "1";
      }

      const res = await fetch(url, {
        method,
        headers,
        signal: controller.signal,
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      });

      const contentType = res.headers.get("content-type") || "";
      const payload = contentType.includes("application/json")
        ? ((await res.json()) as Record<string, unknown>)
        : {};

      clearTimeout(timeoutId);

      if (res.ok) {
        return payload as T;
      }

      const rawMsg =
        typeof payload.error === "string"
          ? payload.error
          : `HTTP ${res.status}`;
      const retryable = isRetryableStatusOrMessage(res.status, rawMsg);
      const code =
        typeof payload.code === "string"
          ? payload.code
          : retryable
            ? "QUOTA_EXCEEDED"
            : "UPSTREAM_ERROR";
      const retryAfterSeconds =
        typeof payload.retryAfterSeconds === "number"
          ? payload.retryAfterSeconds
          : 30;

      lastError = new ApiClientError(rawMsg, {
        status: res.status,
        code,
        isQuotaOrBusy: retryable,
        retryAfterSeconds,
      });

      // Do not retry client validation / auth / not-found errors
      if (!retryable || res.status === 400 || res.status === 403 || res.status === 404) {
        throw lastError;
      }

      if (attempt < maxRetries) {
        await sleep(RETRY_DELAYS_MS[attempt]);
      }
    } catch (err) {
      clearTimeout(timeoutId);
      if (err instanceof ApiClientError) {
        lastError = err;
        if (
          !err.isQuotaOrBusy ||
          err.status === 400 ||
          err.status === 403 ||
          err.status === 404
        ) {
          throw err;
        }
      } else {
        const isAbort =
          err instanceof Error &&
          (err.name === "AbortError" || err.message.toLowerCase().includes("abort"));
        lastError = new ApiClientError(
          isAbort
            ? "Request timed out"
            : err instanceof Error
              ? err.message
              : "Network error",
          {
            status: isAbort ? 408 : 0,
            code: isAbort ? "TIMEOUT" : "NETWORK_ERROR",
            isQuotaOrBusy: true,
            retryAfterSeconds: 30,
          }
        );
      }

      if (attempt < maxRetries) {
        await sleep(RETRY_DELAYS_MS[attempt]);
      }
    }
  }

  throw (
    lastError ??
    new ApiClientError("Server busy", {
      status: 429,
      code: "QUOTA_EXCEEDED",
      isQuotaOrBusy: true,
      retryAfterSeconds: 30,
    })
  );
}

/**
 * Queued + Backoff-Protected API call.
 * All AI endpoints are queued strictly one-at-a-time with a 5-second spacing cooldown.
 */
export function callProtectedApi<T>(
  url: string,
  opts: ApiFetchOptions = {}
): Promise<T> {
  const isAi = opts.isAiEndpoint ?? url.startsWith("/api/");

  if (!isAi) {
    // Direct free APIs (e.g. Open-Meteo) still get exponential backoff without blocking AI queue
    return executeWithBackoff<T>(url, { ...opts, isAiEndpoint: false });
  }

  const runTask = async (): Promise<T> => {
    if (!opts.skipCooldownWait && lastAiCallEndedAt > 0) {
      const waitMs = AI_COOLDOWN_MS - (Date.now() - lastAiCallEndedAt);
      if (waitMs > 0) {
        await sleep(waitMs);
      }
    }
    try {
      return await executeWithBackoff<T>(url, { ...opts, isAiEndpoint: true });
    } finally {
      lastAiCallEndedAt = Date.now();
    }
  };

  const resultPromise = aiQueueTail.then(runTask, runTask);
  aiQueueTail = resultPromise.then(
    () => undefined,
    () => undefined
  );
  return resultPromise;
}
