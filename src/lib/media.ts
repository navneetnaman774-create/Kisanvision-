import { useCallback, useEffect, useRef, useState } from "react";
import type { CropDiagnosis, SupportedLanguage } from "../types/kisan";
import { TRANSLATIONS, getSpeechLocale } from "../i18n/translations";
import { callProtectedApi } from "./apiClient";

const MAX_UPLOAD_DIMENSION = 1024;
const DIAGNOSIS_CACHE_STORAGE_KEY = "kisanvision_diag_hash_cache_v1";
const MAX_CACHED_DIAGNOSES = 30;

interface CachedDiagnosisEntry {
  diagnosis: CropDiagnosis;
  savedAt: number;
}

/**
 * Resizes and compresses any uploaded/camera image to max 1024px on its longest edge
 * as JPEG before base64 encoding to reduce bandwidth and Gemini multimodal token usage.
 */
export async function fileToBase64(
  file: File
): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.readAsDataURL(file);
  });

  const compressedUrl = await resizeImageDataUrl(rawDataUrl, MAX_UPLOAD_DIMENSION, 0.82);
  const commaIdx = compressedUrl.indexOf(",");
  if (commaIdx === -1) {
    throw new Error("Could not read selected image.");
  }

  const header = compressedUrl.slice(0, commaIdx);
  const mimeMatch = header.match(/data:([^;]+);base64/);
  const finalMime = mimeMatch?.[1] || "image/jpeg";

  return {
    base64: compressedUrl.slice(commaIdx + 1),
    mimeType: finalMime,
    previewUrl: compressedUrl,
  };
}

export async function resizeImageDataUrl(
  src: string,
  maxDim = MAX_UPLOAD_DIMENSION,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const origW = img.naturalWidth || img.width;
        const origH = img.naturalHeight || img.height;
        if (!origW || !origH) {
          resolve(src);
          return;
        }
        const longest = Math.max(origW, origH);
        const scale = longest > maxDim ? maxDim / longest : 1;
        const w = Math.max(1, Math.round(origW * scale));
        const h = Math.max(1, Math.round(origH * scale));

        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

export async function urlToBase64(
  url: string
): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error("Could not load sample leaf image.");
  }
  const blob = await res.blob();
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Failed to convert sample image."));
    reader.readAsDataURL(blob);
  });

  const compressedUrl = await resizeImageDataUrl(rawDataUrl, MAX_UPLOAD_DIMENSION, 0.82);
  const commaIdx = compressedUrl.indexOf(",");
  if (commaIdx === -1) {
    throw new Error("Could not encode sample image.");
  }
  return {
    base64: compressedUrl.slice(commaIdx + 1),
    mimeType: "image/jpeg",
    previewUrl: url,
  };
}

/**
 * Computes a deterministic short hash for an image base64 payload (SHA-256 with FNV-1a fallback).
 */
export async function computeImageHash(base64: string): Promise<string> {
  try {
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const encoder = new TextEncoder();
      const buf = await crypto.subtle.digest("SHA-256", encoder.encode(base64));
      const bytes = Array.from(new Uint8Array(buf));
      return bytes
        .slice(0, 12)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
  } catch {
    // Fallback below if subtle crypto is restricted
  }

  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < base64.length; i++) {
    const ch = base64.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16)}${(h2 >>> 0).toString(16)}_${base64.length}`;
}

export function buildDiagnosisCacheKey(
  imageHash: string,
  cropHint: string,
  language: SupportedLanguage
): string {
  const normCrop = cropHint.trim().toLowerCase() || "auto";
  return `${imageHash}::${normCrop}::${language}`;
}

export function getCachedDiagnosis(
  imageHash: string,
  cropHint: string,
  language: SupportedLanguage
): CropDiagnosis | null {
  const store = readOfflineCache<Record<string, CachedDiagnosisEntry>>(
    DIAGNOSIS_CACHE_STORAGE_KEY,
    {}
  );
  const key = buildDiagnosisCacheKey(imageHash, cropHint, language);
  return store[key]?.diagnosis ?? null;
}

export function saveCachedDiagnosis(
  imageHash: string,
  cropHint: string,
  language: SupportedLanguage,
  diagnosis: CropDiagnosis
): void {
  const store = readOfflineCache<Record<string, CachedDiagnosisEntry>>(
    DIAGNOSIS_CACHE_STORAGE_KEY,
    {}
  );
  const key = buildDiagnosisCacheKey(imageHash, cropHint, language);
  store[key] = { diagnosis, savedAt: Date.now() };

  const entries = Object.entries(store);
  if (entries.length > MAX_CACHED_DIAGNOSES) {
    entries.sort((a, b) => b[1].savedAt - a[1].savedAt);
    const trimmed = Object.fromEntries(entries.slice(0, MAX_CACHED_DIAGNOSES));
    writeOfflineCache(DIAGNOSIS_CACHE_STORAGE_KEY, trimmed);
    return;
  }
  writeOfflineCache(DIAGNOSIS_CACHE_STORAGE_KEY, store);
}

export async function createCompressedThumbnail(src: string): Promise<string> {
  if (src.startsWith("/src/assets/")) {
    return src;
  }
  return resizeImageDataUrl(src, 220, 0.7);
}

export async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      const commaIdx = result.indexOf(",");
      if (commaIdx === -1) {
        reject(new Error("Failed to encode audio."));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error("Audio encoding failed."));
    reader.readAsDataURL(blob);
  });
}

export function readOfflineCache<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeOfflineCache<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota issues safely
  }
}

function pickBestVoiceForLocale(
  voices: SpeechSynthesisVoice[],
  locale: "hi-IN" | "en-IN"
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const targetLower = locale.toLowerCase();
  const langPrefix = locale === "hi-IN" ? "hi" : "en";

  const exact = voices.filter((v) => v.lang.toLowerCase() === targetLower);
  const preferredNames =
    locale === "hi-IN"
      ? ["google हिन्दी", "google hindi", "swara", "madhur", "lekha", "hemant", "kalpana"]
      : ["google english (india)", "neerja", "prabhat", "rishi", "veena", "india"];

  for (const pref of preferredNames) {
    const match = exact.find((v) => v.name.toLowerCase().includes(pref));
    if (match) return match;
  }
  if (exact.length > 0) return exact[0];

  const byPrefix = voices.filter((v) =>
    v.lang.toLowerCase().startsWith(langPrefix)
  );
  for (const pref of preferredNames) {
    const match = byPrefix.find((v) => v.name.toLowerCase().includes(pref));
    if (match) return match;
  }
  if (byPrefix.length > 0) return byPrefix[0];

  return null;
}

export function useVoicePlayback() {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasLastSpoken, setHasLastSpoken] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastSpokenRef = useRef<{
    key: string;
    text: string;
    language: SupportedLanguage;
    explicitLocale?: "hi-IN" | "en-IN";
  } | null>(null);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech cancel edge cases
      }
    }
    setActiveKey(null);
    setLoadingKey(null);
  }, []);

  useEffect(() => {
    // Pre-warm browser voice list so Hindi (hi-IN) / en-IN voices are ready immediately
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
    };
  }, []);

  const speakWithBrowser = useCallback(
    (
      key: string,
      cleanText: string,
      locale: "hi-IN" | "en-IN",
      voiceObj: SpeechSynthesisVoice | null
    ): boolean => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        return false;
      }
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(cleanText);
        utter.lang = locale;
        utter.rate = 0.95;
        utter.pitch = 1.0;
        if (voiceObj) {
          utter.voice = voiceObj;
        }
        utter.onend = () => {
          setActiveKey((cur) => (cur === key ? null : cur));
        };
        utter.onerror = () => {
          setActiveKey((cur) => (cur === key ? null : cur));
        };
        setLoadingKey(null);
        setActiveKey(key);
        window.speechSynthesis.speak(utter);
        return true;
      } catch {
        return false;
      }
    },
    []
  );

  const speak = useCallback(
    async (
      key: string,
      text: string,
      language: SupportedLanguage,
      explicitLocale?: "hi-IN" | "en-IN"
    ) => {
      if (activeKey === key) {
        stop();
        return;
      }
      stop();
      setError(null);

      const cleanText = text.replace(/[*#_`]/g, "").trim();
      if (!cleanText) return;

      lastSpokenRef.current = { key, text: cleanText, language, explicitLocale };
      setHasLastSpoken(true);

      const locale = explicitLocale ?? getSpeechLocale(language);
      const isOffline =
        typeof navigator !== "undefined" ? !navigator.onLine : false;

      // 1. Prefer instant native browser speechSynthesis when a matching hi-IN / en-IN voice is installed (0 quota, instant, works offline)
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        const voices = window.speechSynthesis.getVoices();
        const bestVoice = pickBestVoiceForLocale(voices, locale);
        if (bestVoice || isOffline) {
          const started = speakWithBrowser(key, cleanText, locale, bestVoice);
          if (started) return;
        }
      }

      if (isOffline) {
        setError(TRANSLATIONS[language].voiceBusyFallback);
        return;
      }

      // 2. Fallback to Gemini neural TTS (/api/tts) via shared queue + backoff when no native matching voice exists
      setLoadingKey(key);
      try {
        const data = await callProtectedApi<{
          audioBase64?: string;
          mimeType?: string;
        }>("/api/tts", {
          method: "POST",
          isAiEndpoint: true,
          body: { text: cleanText, language, locale },
        });
        if (!data.audioBase64) {
          throw new Error("VOICE_UNAVAILABLE");
        }
        const audio = new Audio(
          `data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`
        );
        audioRef.current = audio;
        audio.onended = () => {
          setActiveKey(null);
          audioRef.current = null;
        };
        audio.onerror = () => {
          setActiveKey(null);
          audioRef.current = null;
          // Final fallback to browser speechSynthesis
          if (!speakWithBrowser(key, cleanText, locale, null)) {
            setError(TRANSLATIONS[language].voiceBusyFallback);
          }
        };
        setLoadingKey(null);
        setActiveKey(key);
        await audio.play();
      } catch {
        setLoadingKey(null);
        setActiveKey(null);
        // Never show raw quota error — gracefully fall back to browser speechSynthesis or friendly message
        if (!speakWithBrowser(key, cleanText, locale, null)) {
          setError(TRANSLATIONS[language].voiceBusyFallback);
        }
      }
    },
    [activeKey, speakWithBrowser, stop]
  );

  const replay = useCallback(() => {
    const last = lastSpokenRef.current;
    if (!last) return;
    stop();
    setTimeout(() => {
      void speak(last.key, last.text, last.language, last.explicitLocale);
    }, 60);
  }, [speak, stop]);

  return {
    activeKey,
    loadingKey,
    error,
    isSpeaking: activeKey !== null,
    hasLastSpoken,
    speak,
    stop,
    replay,
  };
}
