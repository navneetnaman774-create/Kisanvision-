import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Clock,
  CloudSun,
  Loader2,
  LocateFixed,
  MapPin,
  Mic,
  RefreshCw,
  RotateCcw,
  Send,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import type {
  AdvisorMessage,
  FarmLocation,
  SupportedLanguage,
} from "../types/kisan";
import type { OpenMeteoWeatherBundle } from "../lib/climateEngine";
import {
  CROP_LABELS,
  SOIL_LABELS,
  getLocationLabel,
  getRegionalCropsForState,
} from "../data/indiaLocations";
import {
  TRANSLATIONS,
  getLocaleCode,
  getSpeechLocale,
} from "../i18n/translations";
import {
  blobToBase64,
  readOfflineCache,
  useVoicePlayback,
  writeOfflineCache,
} from "../lib/media";
import { callProtectedApi } from "../lib/apiClient";
import {
  buildAdvisorContextPayload,
  buildOfflineAdvisorAnswer,
  getCachedAdvisorAnswer,
  saveCachedAdvisorAnswer,
} from "../lib/advisorFallback";

interface VoiceAdvisorViewProps {
  language: SupportedLanguage;
  location: FarmLocation;
  cropKey: string;
  soilKey: string;
  acreage: number;
  liveWeather: OpenMeteoWeatherBundle | null;
  isOffline: boolean;
  onOpenLocationPicker: () => void;
  onUseLiveGps: () => void;
  locatingGps: boolean;
  prefilledPrompt: string | null;
  onConsumePrefill: () => void;
  soilHealthSummary?: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

function getBrowserSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const CHAT_CACHE_KEY = "kisanvision_advisor_chat_v2";
const COOLDOWN_SECONDS = 5;
const ERROR_RETRY_SECONDS = 30;

export function VoiceAdvisorView({
  language,
  location,
  cropKey,
  soilKey,
  acreage,
  liveWeather,
  isOffline,
  onOpenLocationPicker,
  onUseLiveGps,
  locatingGps,
  prefilledPrompt,
  onConsumePrefill,
  soilHealthSummary,
}: VoiceAdvisorViewProps) {
  const t = TRANSLATIONS[language];
  const voice = useVoicePlayback();

  const locationDisplay = getLocationLabel(location, language);
  const regionalCrops = useMemo(
    () => getRegionalCropsForState(location.stateCode, language),
    [location.stateCode, language]
  );
  const activeCropLabel =
    CROP_LABELS[cropKey]?.[language] ?? regionalCrops[0]?.label ?? cropKey;
  const activeSoilLabel =
    SOIL_LABELS[soilKey]?.[language] ?? SOIL_LABELS.alluvial[language];

  const [messages, setMessages] = useState<AdvisorMessage[]>(() =>
    readOfflineCache<AdvisorMessage[]>(CHAT_CACHE_KEY, [])
  );
  const [messagesLang, setMessagesLang] = useState<SupportedLanguage>(language);
  const [translatedCache, setTranslatedCache] = useState<
    Partial<Record<SupportedLanguage, AdvisorMessage[]>>
  >({});
  const [translating, setTranslating] = useState<boolean>(false);

  const [input, setInput] = useState<string>("");
  const [sending, setSending] = useState<boolean>(false);
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(0);
  const [listening, setListening] = useState<boolean>(false);
  const [transcribing, setTranscribing] = useState<boolean>(false);

  const [simpleError, setSimpleError] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<"cache" | "fallback" | null>(
    null
  );
  const [busyFallback, setBusyFallback] = useState<boolean>(false);
  const [retryCountdown, setRetryCountdown] = useState<number>(0);
  const [lastFailedQuestion, setLastFailedQuestion] = useState<string | null>(
    null
  );

  // Voice locale automatically tracks selected language: hi-IN for Hindi & HI-EN, en-IN for English
  const [autoVoiceReply, setAutoVoiceReply] = useState<boolean>(true);
  const speechLocale = getSpeechLocale(language);

  const speechSupported = useMemo(() => {
    if (typeof window === "undefined") return true;
    return Boolean(
      getBrowserSpeechRecognitionCtor() || navigator.mediaDevices?.getUserMedia
    );
  }, []);

  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const speechResultReceivedRef = useRef<boolean>(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const latestBotMessage = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "model") return messages[i];
    }
    return null;
  }, [messages]);

  useEffect(() => {
    writeOfflineCache(CHAT_CACHE_KEY, messages.slice(-24));
  }, [messages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending, listening]);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const id = window.setInterval(
      () => setCooldownSeconds((p) => (p <= 1 ? 0 : p - 1)),
      1000
    );
    return () => window.clearInterval(id);
  }, [cooldownSeconds]);

  useEffect(() => {
    if (retryCountdown <= 0) return;
    const id = window.setInterval(
      () => setRetryCountdown((p) => (p <= 1 ? 0 : p - 1)),
      1000
    );
    return () => window.clearInterval(id);
  }, [retryCountdown]);

  // Cleanup active mic recognition / recorder on unmount
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore
      }
      try {
        if (mediaRecorderRef.current?.state === "recording") {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // Ignore
      }
    };
  }, []);

  // Debounced (1s) re-translation of existing chat when user switches language, using cached versions first
  useEffect(() => {
    if (messages.length === 0 || messagesLang === language) return;

    const cachedVersion = translatedCache[language];
    if (cachedVersion && cachedVersion.length === messages.length) {
      setMessages(cachedVersion);
      setMessagesLang(language);
      return;
    }

    if (isOffline) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      setTranslating(true);
      voice.stop();

      callProtectedApi<{ translated?: AdvisorMessage[] }>(
        "/api/translate-content",
        {
          method: "POST",
          isAiEndpoint: true,
          body: {
            type: "messages",
            payload: messages,
            targetLanguage: language,
          },
        }
      )
        .then((data) => {
          if (
            !cancelled &&
            Array.isArray(data.translated) &&
            data.translated.length > 0
          ) {
            setTranslatedCache((prev) => ({
              ...prev,
              [messagesLang]: messages,
              [language]: data.translated,
            }));
            setMessages(data.translated);
            setMessagesLang(language);
          }
        })
        .catch(() => {
          // Keep saved messages cleanly on busy/quota failure without raw error
        })
        .finally(() => {
          if (!cancelled) setTranslating(false);
        });
    }, 1000);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  function formatNowTime(): string {
    return new Date().toLocaleTimeString(getLocaleCode(language), {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  async function sendQuestion(
    questionText: string,
    opts: { skipCooldown?: boolean; isRetry?: boolean; bypassCache?: boolean } = {}
  ) {
    const trimmed = questionText.trim();
    if (!trimmed) {
      setSimpleError(t.voiceUnclearRetry);
      return;
    }
    if (sending) return;
    if (!opts.skipCooldown && cooldownSeconds > 0) return;

    setSimpleError(null);
    setBusyFallback(false);
    setRetryCountdown(0);
    setStatusNote(null);

    const farmCtx = {
      location,
      cropKey,
      soilKey,
      acreage,
      liveWeather,
    };

    const userMsg: AdvisorMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
      timestamp: formatNowTime(),
    };

    const nextHistory = opts.isRetry ? messages : [...messages, userMsg];
    if (!opts.isRetry) {
      setMessages(nextHistory);
      setTranslatedCache({});
    }
    setMessagesLang(language);
    setInput("");

    // 1. Check localStorage cache (key = question + location + language) before calling AI API
    if (!opts.bypassCache) {
      const cachedReply = getCachedAdvisorAnswer(trimmed, location, language);
      if (cachedReply) {
        const botMsg: AdvisorMessage = {
          id: `m-${Date.now() + 1}`,
          role: "model",
          text: cachedReply,
          timestamp: formatNowTime(),
        };
        setMessages((prev) => [...prev, botMsg]);
        setTranslatedCache({});
        setMessagesLang(language);
        setStatusNote("cache");
        if (autoVoiceReply) {
          void voice.speak(botMsg.id, botMsg.text, language, speechLocale);
        }
        return;
      }
    }

    // 2. Offline rule-based fallback when network is unavailable
    if (isOffline) {
      const offlineReply = buildOfflineAdvisorAnswer(
        trimmed,
        farmCtx,
        language
      );
      const botMsg: AdvisorMessage = {
        id: `m-${Date.now() + 1}`,
        role: "model",
        text: offlineReply,
        timestamp: formatNowTime(),
      };
      setMessages((prev) => [...prev, botMsg]);
      setTranslatedCache({});
      setMessagesLang(language);
      setStatusNote("fallback");
      if (autoVoiceReply) {
        void voice.speak(botMsg.id, botMsg.text, language, speechLocale);
      }
      return;
    }

    // 3. Call Gemini via shared protected queue (2s/4s/8s backoff + 15s timeout + 5s cooldown)
    setSending(true);
    try {
      const locationContext = buildAdvisorContextPayload(farmCtx, language);
      const json = await callProtectedApi<{ reply?: string }>(
        "/api/advisor-chat",
        {
          method: "POST",
          isAiEndpoint: true,
          skipCooldownWait: opts.skipCooldown,
          timeoutMs: 15000,
          body: {
            messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
            language,
            locationContext: {
              ...locationContext,
              soilHealthSummary: soilHealthSummary || "",
            },
            fieldContext: `${locationContext.locationLabel} | Crop: ${locationContext.crop} | Soil: ${locationContext.soil}${soilHealthSummary ? ` | Soil Card: ${soilHealthSummary}` : ""} | Area: ${locationContext.acreage} acres | Weather: ${locationContext.weatherSummary}`,
          },
        }
      );

      if (!json.reply || !json.reply.trim()) {
        throw new Error("EMPTY_REPLY");
      }

      const cleanReply = json.reply.trim();
      saveCachedAdvisorAnswer(trimmed, location, language, cleanReply);

      const botMsg: AdvisorMessage = {
        id: `m-${Date.now() + 1}`,
        role: "model",
        text: cleanReply,
        timestamp: formatNowTime(),
      };
      setMessages((prev) => [...prev, botMsg]);
      setTranslatedCache({});
      setMessagesLang(language);
      setLastFailedQuestion(null);

      if (autoVoiceReply) {
        void voice.speak(botMsg.id, botMsg.text, language, speechLocale);
      }
    } catch {
      // Friendly fallback: deliver rule-based localized advice immediately + show 30s Retry banner (NEVER raw quota error)
      const fallbackReply = buildOfflineAdvisorAnswer(
        trimmed,
        farmCtx,
        language
      );
      const botMsg: AdvisorMessage = {
        id: `m-${Date.now() + 1}`,
        role: "model",
        text: fallbackReply,
        timestamp: formatNowTime(),
      };
      setMessages((prev) => [...prev, botMsg]);
      setTranslatedCache({});
      setMessagesLang(language);
      setStatusNote("fallback");
      setLastFailedQuestion(trimmed);
      setBusyFallback(true);
      setRetryCountdown(ERROR_RETRY_SECONDS);

      if (autoVoiceReply) {
        void voice.speak(botMsg.id, botMsg.text, language, speechLocale);
      }
    } finally {
      setSending(false);
      setCooldownSeconds(COOLDOWN_SECONDS);
    }
  }

  useEffect(() => {
    if (prefilledPrompt) {
      const prompt = prefilledPrompt;
      onConsumePrefill();
      void sendQuestion(prompt, { skipCooldown: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefilledPrompt]);

  async function checkMicPermissionBlocked(): Promise<boolean> {
    try {
      if (navigator.permissions?.query) {
        const perm = await navigator.permissions.query({
          name: "microphone" as PermissionName,
        });
        return perm.state === "denied";
      }
    } catch {
      // Safari / browsers without permissions API for microphone proceed to direct prompt
    }
    return false;
  }

  async function toggleVoiceInput() {
    setSimpleError(null);
    voice.stop();

    if (sending || transcribing) return;

    // Stop if already listening
    if (listening) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore
        }
      }
      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }
      setListening(false);
      return;
    }

    // Check explicit microphone block first
    if (await checkMicPermissionBlocked()) {
      setSimpleError(t.micDeniedError);
      return;
    }

    // Path A: Native browser SpeechRecognition (hi-IN for hi/hinglish, en-IN for en — instant, 0 API quota!)
    const SpeechRecCtor = getBrowserSpeechRecognitionCtor();
    if (SpeechRecCtor) {
      try {
        const recognition = new SpeechRecCtor();
        recognition.lang = speechLocale;
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        recognition.continuous = false;
        speechResultReceivedRef.current = false;

        recognition.onresult = (event) => {
          const transcript = (event.results?.[0]?.[0]?.transcript ?? "").trim();
          speechResultReceivedRef.current = true;
          setListening(false);
          if (!transcript) {
            setSimpleError(t.voiceUnclearRetry);
            return;
          }
          setInput(transcript);
          void sendQuestion(transcript, { skipCooldown: true });
        };

        recognition.onerror = (event) => {
          setListening(false);
          if (
            event.error === "not-allowed" ||
            event.error === "service-not-allowed"
          ) {
            setSimpleError(t.micDeniedError);
          } else if (
            event.error === "no-speech" ||
            event.error === "audio-capture" ||
            event.error === "aborted"
          ) {
            setSimpleError(t.voiceUnclearRetry);
          } else {
            setSimpleError(t.voiceUnclearRetry);
          }
        };

        recognition.onend = () => {
          setListening(false);
          recognitionRef.current = null;
          if (!speechResultReceivedRef.current) {
            setSimpleError((prev) => prev || t.voiceUnclearRetry);
          }
        };

        recognitionRef.current = recognition;
        setListening(true);
        recognition.start();
        return;
      } catch {
        setListening(false);
        // Fall through to MediaRecorder below
      }
    }

    // Path B: MediaRecorder + Gemini /api/transcribe fallback (only when online)
    if (!navigator.mediaDevices?.getUserMedia) {
      setSimpleError(t.micUnsupportedError);
      return;
    }
    if (isOffline) {
      setSimpleError(t.speechFallbackInputHint);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
          ? "audio/mp4"
          : "";
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const audioBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        if (audioBlob.size < 400) {
          setSimpleError(t.voiceUnclearRetry);
          return;
        }
        setTranscribing(true);
        try {
          const base64 = await blobToBase64(audioBlob);
          const data = await callProtectedApi<{ transcript?: string }>(
            "/api/transcribe",
            {
              method: "POST",
              isAiEndpoint: true,
              timeoutMs: 15000,
              body: {
                audioBase64: base64,
                mimeType: audioBlob.type || "audio/webm",
                language,
                locale: speechLocale,
              },
            }
          );
          const heard = (data.transcript ?? "").trim();
          if (!heard) {
            setSimpleError(t.voiceUnclearRetry);
            return;
          }
          await sendQuestion(heard, { skipCooldown: true });
        } catch {
          setSimpleError(t.voiceUnclearRetry);
        } finally {
          setTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setListening(true);
    } catch {
      setSimpleError(t.micDeniedError);
    }
  }

  function handleReplayLatest() {
    if (voice.hasLastSpoken) {
      voice.replay();
      return;
    }
    if (latestBotMessage) {
      void voice.speak(
        latestBotMessage.id,
        latestBotMessage.text,
        language,
        speechLocale
      );
    }
  }

  const todayRainProb = liveWeather?.daily?.[0]
    ? Math.round(liveWeather.daily[0].precipProbPercent)
    : null;

  return (
    <div className="space-y-5">
      {/* Header & Voice Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#141F17] [text-wrap:balance]">
            {t.advisorHeading}
          </h1>
          <p className="text-sm text-[#4A5A4F] mt-1">
            {t.advisorSubtitle} ·{" "}
            <span className="font-mono text-xs font-semibold text-[#15693F]">
              {speechLocale === "hi-IN" ? t.voiceLocaleHi : t.voiceLocaleEn}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (autoVoiceReply) voice.stop();
              setAutoVoiceReply((v) => !v);
            }}
            className={`min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              autoVoiceReply
                ? "bg-[#F1FAF4] text-[#15693F] border-[#BFE0CB]"
                : "bg-white text-[#4A5A4F] border-[#DCE7DF]"
            }`}
          >
            {autoVoiceReply ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
            {autoVoiceReply ? t.autoVoiceOn : t.autoVoiceOff}
          </button>

          {voice.isSpeaking && (
            <button
              type="button"
              onClick={voice.stop}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#B91C1C] rounded-xl hover:bg-[#991B1B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              {t.stopSpeakingBtn}
            </button>
          )}

          {(voice.hasLastSpoken || latestBotMessage) && (
            <button
              type="button"
              onClick={handleReplayLatest}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#15693F] bg-white border border-[#BFE0CB] rounded-xl hover:bg-[#F1FAF4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.replayLastBtn}
            </button>
          )}

          {messages.length > 0 && (
            <button
              type="button"
              title={t.clearChatTooltip}
              onClick={() => {
                voice.stop();
                setMessages([]);
                setTranslatedCache({});
                setSimpleError(null);
                setBusyFallback(false);
                setStatusNote(null);
                setLastFailedQuestion(null);
              }}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#5E7064] bg-white border border-[#DCE7DF] rounded-xl hover:text-[#B91C1C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t.clearChatBtn}
            </button>
          )}
        </div>
      </div>

      {/* Live Shared Farm Location + Weather Context Strip (sent in every advisor query) */}
      <section className="bg-white border border-[#DCE7DF] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#3F5346] min-w-0">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#141F17]">
            <MapPin className="w-4 h-4 text-[#15693F] shrink-0" />
            {locationDisplay}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {activeCropLabel} ({activeSoilLabel}, {acreage} {t.acresLabel})
          </span>
          {liveWeather && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-[#15693F]">
                <CloudSun className="w-4 h-4 shrink-0" />
                {Math.round(liveWeather.current.tempC)}°C ·{" "}
                {Math.round(liveWeather.current.humidityPercent)}%
                {todayRainProb !== null ? ` · ${todayRainProb}%` : ""}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onUseLiveGps}
            disabled={locatingGps || isOffline}
            title={t.liveGpsTooltip}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#15693F] bg-[#F1FAF4] border border-[#BFE0CB] rounded-lg hover:bg-[#E2F4E8] disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {locatingGps ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <LocateFixed className="w-3.5 h-3.5" />
            )}
            {t.useLiveLocationShort}
          </button>
          <button
            type="button"
            onClick={onOpenLocationPicker}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#3F5346] bg-white border border-[#DCE7DF] rounded-lg hover:bg-[#F7FCF9] whitespace-nowrap cursor-pointer"
          >
            {t.changeLocation}
          </button>
        </div>
      </section>

      {/* Main Conversation Card */}
      <section className="bg-white border border-[#DCE7DF] rounded-xl flex flex-col min-h-[480px]">
        {translating && (
          <div className="mx-5 mt-4 flex items-center gap-2 text-xs font-semibold text-[#15693F] bg-[#F2FAF5] border border-[#D4EBD9] rounded-lg px-3 py-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>{t.translatingReplies}</span>
          </div>
        )}

        {statusNote === "cache" && (
          <div className="mx-5 mt-4 text-xs font-medium text-[#15693F] bg-[#F2FAF5] border border-[#D4EBD9] rounded-lg px-3 py-2">
            {t.cachedAnswerNote}
          </div>
        )}

        {statusNote === "fallback" && !busyFallback && (
          <div className="mx-5 mt-4 text-xs font-medium text-[#92400E] bg-[#FFFBEB] border border-[#F3D8A8] rounded-lg px-3 py-2">
            {t.offlineFallbackNote}
          </div>
        )}

        <div className="flex-1 p-5 sm:p-6 space-y-5 overflow-y-auto max-h-[520px]">
          {messages.length === 0 ? (
            <div className="py-4 max-w-2xl space-y-4">
              <p className="text-base font-semibold text-[#141F17]">
                {t.advisorEmptyTitle}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {t.samplePrompts.map((prompt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={sending || cooldownSeconds > 0}
                    onClick={() => sendQuestion(prompt)}
                    className="text-left p-4 rounded-xl border border-[#DCE7DF] bg-[#F7FCF9] hover:border-[#15693F] hover:bg-[#ECF8F0] disabled:opacity-50 transition-colors text-sm font-medium text-[#141F17] leading-relaxed cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === "user";
              const isThisSpeaking = voice.activeKey === msg.id;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isUser ? "items-end" : "items-start"
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs text-[#5E7064] mb-1">
                    <span className="font-semibold text-[#2C3B31]">
                      {isUser ? t.farmerLabel : t.advisorBotLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {msg.timestamp}
                    </span>
                  </div>
                  <div
                    className={`max-w-2xl rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? "bg-[#15693F] text-white"
                        : "bg-[#F2FAF5] border border-[#D4EBD9] text-[#141F17]"
                    }`}
                  >
                    {msg.text}
                  </div>
                  {!isUser && (
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          voice.speak(msg.id, msg.text, language, speechLocale)
                        }
                        disabled={voice.loadingKey === msg.id}
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#15693F] bg-[#F1FAF4] border border-[#C6DFD1] rounded-lg hover:bg-[#E4F4EA] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {voice.loadingKey === msg.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : isThisSpeaking ? (
                          <Square className="w-3.5 h-3.5 fill-current" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                        {isThisSpeaking ? t.stopSpeakingBtn : t.listenReplyBtn}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}

          {listening && (
            <div
              role="status"
              className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-sm font-semibold text-[#B91C1C]"
            >
              <Mic className="w-4 h-4 animate-pulse" />
              <span>{t.listeningStatus}</span>
            </div>
          )}

          {(sending || transcribing) && (
            <div
              role="status"
              className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#F2FAF5] border border-[#C6DFD1] text-sm font-semibold text-[#15693F]"
            >
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>
                {transcribing ? t.micListeningBtn : t.thinkingStatus}
              </span>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Friendly Busy Banner with 30s Countdown & Retry Button (NEVER raw quota errors) */}
        {busyFallback && (
          <div
            role="alert"
            className="mx-5 mb-3 p-3.5 rounded-xl bg-[#FFFBEB] border border-[#F59E0B] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs sm:text-sm font-semibold text-[#92400E]">
                  {t.advisorBusyFallback}
                </p>
                {retryCountdown > 0 && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold tabular-nums text-[#B45309]">
                    <Clock className="w-3.5 h-3.5" />
                    {t.tryAgainInPrefix} {retryCountdown}s
                  </p>
                )}
              </div>
            </div>

            {lastFailedQuestion && (
              <button
                type="button"
                disabled={retryCountdown > 0 || sending || isOffline}
                onClick={() =>
                  sendQuestion(lastFailedQuestion, {
                    skipCooldown: true,
                    isRetry: true,
                    bypassCache: true,
                  })
                }
                className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#B45309] rounded-lg hover:bg-[#92400E] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {retryCountdown > 0
                  ? `${t.retryBtn} (${retryCountdown}s)`
                  : t.retryBtn}
              </button>
            )}
          </div>
        )}

        {!speechSupported && (
          <div className="mx-5 mb-3 p-3 rounded-xl bg-[#F7FCF9] border border-[#DCE7DF] text-xs text-[#3F5346]">
            {t.speechFallbackInputHint}
          </div>
        )}

        {(simpleError || voice.error) && (
          <div
            role="alert"
            className="mx-5 mb-3 flex items-start gap-2.5 p-3 rounded-xl bg-[#FFFBEB] border border-[#F3D8A8] text-xs text-[#92400E]"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{simpleError || voice.error}</span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion(input);
          }}
          className="p-4 border-t border-[#EBF2ED] bg-[#F7FCF9] rounded-b-xl flex flex-wrap sm:flex-nowrap items-center gap-2.5"
        >
          <button
            type="button"
            title={t.micBtnTooltip}
            onClick={toggleVoiceInput}
            disabled={
              !speechSupported ||
              transcribing ||
              sending ||
              (!listening && cooldownSeconds > 0)
            }
            className={`min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              listening
                ? "bg-[#B91C1C] text-white border-[#B91C1C]"
                : "bg-white text-[#15693F] border-[#BFE0CB] hover:bg-[#ECF8F0]"
            }`}
          >
            {transcribing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                {t.micListeningBtn}
              </>
            ) : listening ? (
              <>
                <Square className="w-4 h-4 fill-current" />
                {t.micStopAskBtn}
              </>
            ) : (
              <>
                <Mic className="w-5 h-5" />
                {t.micSpeakBtn}
              </>
            )}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
            placeholder={t.advisorInputPlaceholder}
            className="flex-1 min-w-[180px] min-h-[48px] px-4 py-2.5 text-sm bg-white border border-[#CFE0D5] rounded-xl text-[#141F17] placeholder:text-[#849689] focus:outline-none focus:ring-2 focus:ring-[#15693F]/25 focus:border-[#15693F] disabled:opacity-60"
          />

          <button
            type="submit"
            title={t.sendBtnTooltip}
            disabled={!input.trim() || sending || transcribing || cooldownSeconds > 0}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {sending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {t.thinkingStatus}
              </>
            ) : cooldownSeconds > 0 ? (
              <>
                <Clock className="w-4 h-4" />
                <span className="font-mono tabular-nums">
                  {t.scanCooldownPrefix} {cooldownSeconds}s
                </span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                {t.sendBtn}
              </>
            )}
          </button>
        </form>
      </section>
    </div>
  );
}
