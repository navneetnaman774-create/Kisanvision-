import type { GoogleGenAI } from "@google/genai";

export type SupportedLang = "en" | "hi" | "hinglish";

export interface ApiRequest {
  method?: string;
  url?: string;
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
  headers: Record<string, string | string[] | undefined>;
}

export interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => unknown;
  setHeader?: (name: string, value: string | string[]) => unknown;
  end?: (chunk?: unknown) => unknown;
}

export function getAiClient(): GoogleGenAI;
export function getTtsAiClient(): GoogleGenAI;
export function getHeader(req: ApiRequest, name: string): string;
export function getQueryParam(req: ApiRequest, name: string): string;
export function getJsonBody<T extends Record<string, unknown>>(
  req: ApiRequest
): Partial<T>;
export function enforceMethod(
  req: ApiRequest,
  res: ApiResponse,
  allowed: "GET" | "POST"
): boolean;
export function languageInstruction(lang: string): string;
export function getApiErrorDetails(error: unknown): {
  status: number;
  message: string;
  code: string;
  retryAfterSeconds?: number;
};
export function sendApiError(res: ApiResponse, error: unknown): void;
export function getRetriesForRequest(
  req: ApiRequest,
  defaultRetries?: number
): number;
export function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries?: number
): Promise<T>;
