import { GoogleGenAI } from "@google/genai";

let cachedAi = null;
let cachedTtsAi = null;
let cachedApiKey;

function getRequiredApiKey() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error("GEMINI_API_KEY is not configured on the server.");
    err.status = 403;
    throw err;
  }
  return apiKey;
}

export function getAiClient() {
  const apiKey = getRequiredApiKey();
  if (!cachedAi || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    cachedTtsAi = null;
  }
  return cachedAi;
}

export function getTtsAiClient() {
  const apiKey = getRequiredApiKey();
  if (!cachedTtsAi || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedTtsAi = new GoogleGenAI({
      apiKey,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedTtsAi;
}

export function getHeader(req, name) {
  const val = req.headers[name.toLowerCase()];
  if (Array.isArray(val)) return val[0] ?? "";
  return typeof val === "string" ? val : "";
}

export function getQueryParam(req, name) {
  const fromQuery = req.query?.[name];
  if (Array.isArray(fromQuery)) return fromQuery[0] ?? "";
  if (typeof fromQuery === "string") return fromQuery;

  if (req.url) {
    try {
      const parsed = new URL(req.url, "http://localhost");
      return parsed.searchParams.get(name) ?? "";
    } catch {
      return "";
    }
  }
  return "";
}

export function getJsonBody(req) {
  if (!req.body) return {};
  if (typeof req.body === "string") {
    try {
      const parsed = JSON.parse(req.body);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  if (typeof req.body === "object") {
    return req.body;
  }
  return {};
}

export function enforceMethod(req, res, allowed) {
  if (req.method === "OPTIONS") {
    res.setHeader?.("Allow", `${allowed}, OPTIONS`);
    res.status(204).end?.();
    return false;
  }
  if (req.method !== allowed) {
    res.setHeader?.("Allow", allowed);
    res.status(405).json({ error: `Method ${req.method ?? "UNKNOWN"} not allowed.` });
    return false;
  }
  return true;
}

export function languageInstruction(lang) {
  if (lang === "hi") {
    return "STRICT LANGUAGE RULE: Write EVERY human-readable field in PURE HINDI using Devanagari script ONLY (देवनागरी लिपि). Do NOT use English words or Roman Hindi except for the Latin scientificName field.";
  }
  if (lang === "hinglish") {
    return "STRICT LANGUAGE RULE: Write EVERY human-readable field in natural ROMAN HINDI (Hinglish, Hindi written using English A-Z letters ONLY, zero Devanagari script). Keep scientificName in Latin.";
  }
  return "STRICT LANGUAGE RULE: Write EVERY human-readable field in simple, clear, everyday English suitable for farmers. Keep scientificName in Latin.";
}

function isQuotaOrRateLimitError(error, status, rawMessage) {
  const lower = rawMessage.toLowerCase();
  const errCode = String(error?.code ?? "").toLowerCase();
  return (
    status === 429 ||
    lower.includes("resource_exhausted") ||
    lower.includes("quota") ||
    lower.includes("rate limit") ||
    lower.includes("too many requests") ||
    errCode.includes("429")
  );
}

export function getApiErrorDetails(error) {
  const status =
    typeof error?.status === "number" && error.status >= 400 && error.status < 600
      ? error.status
      : typeof error?.code === "number" && error.code >= 400 && error.code < 600
        ? error.code
        : 500;
  const rawMessage =
    error?.message || "Unexpected server error while calling Gemini API.";
  if (
    rawMessage.includes("API_KEY_INVALID") ||
    rawMessage.includes("API key not valid") ||
    rawMessage.includes("GEMINI_API_KEY is not configured") ||
    status === 403
  ) {
    return {
      status: 403,
      code: "API_KEY_INVALID",
      message:
        "Gemini API key is missing or invalid. Please configure GEMINI_API_KEY in your environment variables.",
    };
  }
  if (isQuotaOrRateLimitError(error, status, rawMessage)) {
    return {
      status: 429,
      code: "QUOTA_EXCEEDED",
      retryAfterSeconds: 30,
      message: "API quota reached temporarily. Please wait a moment and try again.",
    };
  }
  return { status, code: "UPSTREAM_ERROR", message: rawMessage };
}

export function sendApiError(res, error) {
  const details = getApiErrorDetails(error);
  res.status(details.status).json({
    error: details.message,
    code: details.code,
    retryAfterSeconds: details.retryAfterSeconds,
  });
}

// Exponential backoff on 429 / quota / rate limit / transient 5xx: 2s, 4s, 8s (max 3 retries)
const RETRY_DELAYS_MS = [2000, 4000, 8000];

export function getRetriesForRequest(req, defaultRetries = 3) {
  return getHeader(req, "x-client-managed-retry") === "1" ? 0 : defaultRetries;
}

export async function withRetry(fn, maxRetries = 3) {
  let lastError;
  const retries = Math.min(Math.max(0, maxRetries), RETRY_DELAYS_MS.length);
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const details = getApiErrorDetails(err);
      if (details.status === 400 || details.status === 403 || details.status === 404) {
        throw err;
      }
      if (attempt < retries) {
        const delayMs = RETRY_DELAYS_MS[attempt] ?? 2000 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }
  throw lastError;
}
