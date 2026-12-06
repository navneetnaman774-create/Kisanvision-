import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Calendar,
  Droplets,
  Info,
  Loader2,
  MapPin,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldAlert,
  Sparkles,
  Sprout,
  Square,
  Volume2,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  FarmLocation,
  FarmSeason,
  FasalSalahResult,
  SavedSoilProfile,
  SupportedLanguage,
  WaterAvailability,
} from "../types/kisan";
import type { OpenMeteoWeatherBundle } from "../lib/climateEngine";
import {
  SOIL_LABELS,
  getLocationLabel,
} from "../data/indiaLocations";
import {
  TRANSLATIONS,
  formatNum,
  translateRisk,
  translateSeason,
  translateWater,
} from "../i18n/translations";
import {
  ApiClientError,
  callProtectedApi,
  getAiCooldownRemainingSeconds,
} from "../lib/apiClient";
import {
  readOfflineCache,
  useVoicePlayback,
  writeOfflineCache,
} from "../lib/media";
import {
  buildOfflineFasalSalah,
  detectCurrentSeason,
} from "../lib/farmFallbacks";
import { enqueueOfflineAction } from "../lib/offlineQueue";

const FASAL_CACHE_PREFIX = "kisanvision_fasal_cache_v1_";

interface FasalSalahViewProps {
  language: SupportedLanguage;
  location: FarmLocation;
  soilKey: string;
  onSoilKeyChange: (soilKey: string) => void;
  acreage: number;
  onAcreageChange: (acres: number) => void;
  liveWeather: OpenMeteoWeatherBundle | null;
  savedSoilProfile: SavedSoilProfile | null;
  isOffline: boolean;
  onOpenLocationPicker: () => void;
}

export function FasalSalahView({
  language,
  location,
  soilKey,
  onSoilKeyChange,
  acreage,
  onAcreageChange,
  liveWeather,
  savedSoilProfile,
  isOffline,
  onOpenLocationPicker,
}: FasalSalahViewProps) {
  const t = TRANSLATIONS[language];
  const voice = useVoicePlayback();

  const [season, setSeason] = useState<FarmSeason>(() => detectCurrentSeason());
  const [waterAvailability, setWaterAvailability] =
    useState<WaterAvailability>("tube-well");

  const [result, setResult] = useState<FasalSalahResult | null>(() =>
    buildOfflineFasalSalah({
      location,
      soilKey,
      season: detectCurrentSeason(),
      waterAvailability: "tube-well",
      acreage,
      language,
    })
  );
  const [resultLang, setResultLang] = useState<SupportedLanguage>(language);
  const [isOfflineResult, setIsOfflineResult] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [translating, setTranslating] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldownSec, setCooldownSec] = useState<number>(0);
  const [retryCountdown, setRetryCountdown] = useState<number>(0);

  const translatedCacheRef = useRef<
    Partial<Record<SupportedLanguage, FasalSalahResult>>
  >({});

  const cacheKey = `${FASAL_CACHE_PREFIX}${location.stateCode}_${location.district}_${soilKey}_${season}_${waterAvailability}_${language}`;
  const locationLabel = getLocationLabel(location, language);

  // Cooldown & retry countdown timers
  useEffect(() => {
    if (cooldownSec <= 0) return;
    const id = setInterval(() => {
      setCooldownSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [cooldownSec]);

  useEffect(() => {
    if (retryCountdown <= 0) return;
    const id = setInterval(() => {
      setRetryCountdown((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [retryCountdown]);

  // Load cached result or update offline preview when inputs change (zero auto API calls)
  useEffect(() => {
    const cached = readOfflineCache<FasalSalahResult | null>(cacheKey, null);
    if (cached && Array.isArray(cached.crops) && cached.crops.length > 0) {
      setResult(cached);
      setResultLang(language);
      setIsOfflineResult(false);
      translatedCacheRef.current = { [language]: cached };
      return;
    }
    const local = buildOfflineFasalSalah({
      location,
      soilKey,
      season,
      waterAvailability,
      acreage,
      language,
    });
    setResult(local);
    setResultLang(language);
    setIsOfflineResult(true);
    translatedCacheRef.current = { [language]: local };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.stateCode, location.district, soilKey, season, waterAvailability]);

  // Re-translate existing result seamlessly when user switches language
  useEffect(() => {
    if (!result || resultLang === language) return;

    // If it was an offline rule-based result, rebuild instantly in the new language (0 API calls)
    if (isOfflineResult) {
      const rebuilt = buildOfflineFasalSalah({
        location,
        soilKey,
        season,
        waterAvailability,
        acreage,
        language,
      });
      setResult(rebuilt);
      setResultLang(language);
      translatedCacheRef.current[language] = rebuilt;
      return;
    }

    // Check in-memory or localStorage translation cache
    const memCached = translatedCacheRef.current[language];
    if (memCached) {
      setResult(memCached);
      setResultLang(language);
      return;
    }
    const stored = readOfflineCache<FasalSalahResult | null>(cacheKey, null);
    if (stored) {
      translatedCacheRef.current[language] = stored;
      setResult(stored);
      setResultLang(language);
      return;
    }

    if (isOffline) {
      const rebuilt = buildOfflineFasalSalah({
        location,
        soilKey,
        season,
        waterAvailability,
        acreage,
        language,
      });
      setResult(rebuilt);
      setResultLang(language);
      return;
    }

    let cancelled = false;
    setTranslating(true);
    callProtectedApi<{ translated?: FasalSalahResult }>("/api/translate-content", {
      method: "POST",
      isAiEndpoint: true,
      body: {
        type: "fasal",
        payload: result,
        targetLanguage: language,
      },
    })
      .then((res) => {
        if (cancelled || !res.translated) return;
        translatedCacheRef.current[language] = res.translated;
        writeOfflineCache(cacheKey, res.translated);
        setResult(res.translated);
        setResultLang(language);
      })
      .catch(() => {
        if (cancelled) return;
        const rebuilt = buildOfflineFasalSalah({
          location,
          soilKey,
          season,
          waterAvailability,
          acreage,
          language,
        });
        setResult(rebuilt);
        setResultLang(language);
      })
      .finally(() => {
        if (!cancelled) setTranslating(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  async function handleGenerateAiPlan(skipCooldown = false) {
    setNotice(null);
    voice.stop();

    const weatherSummary = liveWeather
      ? `${Math.round(liveWeather.current.tempC)}°C, ${Math.round(
          liveWeather.current.humidityPercent
        )}% humidity, rain ${liveWeather.current.precipMm}mm`
      : "";

    if (isOffline) {
      const fallback = buildOfflineFasalSalah({
        location,
        soilKey,
        season,
        waterAvailability,
        acreage,
        language,
      });
      setResult(fallback);
      setResultLang(language);
      setIsOfflineResult(true);
      enqueueOfflineAction("fasal_refresh", `${location.district} (${season})`, {
        season,
        waterAvailability,
        soilKey,
      });
      setNotice(t.fasalQueuedNote);
      return;
    }

    setLoading(true);
    try {
      const data = await callProtectedApi<{ result?: FasalSalahResult }>(
        "/api/fasal-salah",
        {
          method: "POST",
          isAiEndpoint: true,
          skipCooldownWait: skipCooldown,
          body: {
            locationName: `${location.district}, ${location.stateName}`,
            latitude: location.latitude,
            longitude: location.longitude,
            soilType: SOIL_LABELS[soilKey]?.en ?? soilKey,
            soilHealthSummary: savedSoilProfile?.summary ?? "",
            season,
            waterAvailability,
            acreage,
            weatherSummary,
            language,
          },
        }
      );

      if (data.result && Array.isArray(data.result.crops) && data.result.crops.length > 0) {
        setResult(data.result);
        setResultLang(language);
        setIsOfflineResult(false);
        translatedCacheRef.current = { [language]: data.result };
        writeOfflineCache(cacheKey, data.result);
        setRetryCountdown(0);
      } else {
        throw new Error("EMPTY");
      }
    } catch (err) {
      const fallback = buildOfflineFasalSalah({
        location,
        soilKey,
        season,
        waterAvailability,
        acreage,
        language,
      });
      setResult(fallback);
      setResultLang(language);
      setIsOfflineResult(true);
      setNotice(t.serverBusyFallback);
      const retrySec =
        err instanceof ApiClientError ? err.retryAfterSeconds : 30;
      setRetryCountdown(retrySec);
    } finally {
      setLoading(false);
      setCooldownSec(Math.max(5, getAiCooldownRemainingSeconds()));
    }
  }

  const chartData = useMemo(() => {
    if (!result) return [];
    return result.crops.map((c) => ({
      name: c.cropName.split("(")[0].trim().slice(0, 16),
      cost: Math.max(0, Number(c.approxCostPerAcreInr) || 0),
      profit: Math.max(0, Number(c.expectedProfitPerAcreInr) || 0),
    }));
  }, [result]);

  const whatsappHref = useMemo(() => {
    if (!result) return "#";
    const lines = [
      `*${t.brandName} — ${t.fasalHeading}*`,
      `${locationLabel} | ${translateSeason(season, language)} | ${translateWater(waterAvailability, language)}`,
      "",
      ...result.crops.map(
        (c, i) =>
          `${i + 1}. *${c.cropName}*: ${c.expectedYieldPerAcre}, Profit ₹${formatNum(
            c.expectedProfitPerAcreInr,
            language
          )}/acre (${c.sowingWindow})`
      ),
      "",
      t.aiSafetyNote,
    ];
    return `https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`;
  }, [result, t, locationLabel, season, waterAvailability, language]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#141F17] [text-wrap:balance]">
            {t.fasalHeading}
          </h1>
          <p className="text-sm text-[#4A5A4F] mt-1">{t.fasalSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={onOpenLocationPicker}
          className="inline-flex items-center gap-2 min-h-[42px] px-3.5 py-2 text-xs font-semibold text-[#15693F] bg-white border border-[#CFE0D5] rounded-xl hover:bg-[#F1FAF4] cursor-pointer w-fit shrink-0"
        >
          <MapPin className="w-4 h-4 shrink-0" />
          <span className="truncate max-w-[220px]">{locationLabel}</span>
          {savedSoilProfile && (
            <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#EBF7EF] text-[#15693F] border border-[#BFE0CB]">
              {t.soilProfileActiveBadge}
            </span>
          )}
        </button>
      </div>

      {/* Inputs Card */}
      <section className="bg-white border border-[#DCE7DF] rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Soil Type */}
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#2C3B31]">
              {t.soilProfileLabel}
            </span>
            <select
              value={soilKey}
              onChange={(e) => onSoilKeyChange(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7FCF9] border border-[#CFE0D5] rounded-xl text-[#141F17] focus:outline-none focus:ring-2 focus:ring-[#15693F]/25"
            >
              {Object.entries(SOIL_LABELS).map(([k, lbl]) => (
                <option key={k} value={k}>
                  {lbl[language]}
                </option>
              ))}
            </select>
          </label>

          {/* Season */}
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#2C3B31] flex items-center justify-between gap-1">
              <span>{t.seasonLabel}</span>
              <span className="text-[10px] font-normal text-[#15693F]">
                {t.seasonAutoNote}
              </span>
            </span>
            <select
              value={season}
              onChange={(e) => setSeason(e.target.value as FarmSeason)}
              className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7FCF9] border border-[#CFE0D5] rounded-xl text-[#141F17] focus:outline-none focus:ring-2 focus:ring-[#15693F]/25"
            >
              <option value="Kharif">{t.seasonKharif}</option>
              <option value="Rabi">{t.seasonRabi}</option>
              <option value="Zaid">{t.seasonZaid}</option>
            </select>
          </label>

          {/* Water Availability */}
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#2C3B31]">
              {t.waterLabel}
            </span>
            <select
              value={waterAvailability}
              onChange={(e) =>
                setWaterAvailability(e.target.value as WaterAvailability)
              }
              className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7FCF9] border border-[#CFE0D5] rounded-xl text-[#141F17] focus:outline-none focus:ring-2 focus:ring-[#15693F]/25"
            >
              <option value="rain-fed">{t.waterRainFed}</option>
              <option value="tube-well">{t.waterTubeWell}</option>
              <option value="canal">{t.waterCanal}</option>
            </select>
          </label>

          {/* Farm Size */}
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#2C3B31]">
              {t.farmSizeLabel}
            </span>
            <input
              type="number"
              min={0.5}
              max={500}
              step={0.5}
              value={acreage}
              onChange={(e) =>
                onAcreageChange(Math.max(0.5, Number(e.target.value) || 1))
              }
              className="w-full min-h-[44px] px-3 py-2 text-sm font-mono tabular-nums bg-[#F7FCF9] border border-[#CFE0D5] rounded-xl text-[#141F17] focus:outline-none focus:ring-2 focus:ring-[#15693F]/25"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EBF2ED]">
          <p className="text-xs text-[#4A5A4F] flex items-center gap-1.5">
            <Droplets className="w-4 h-4 text-[#15693F] shrink-0" />
            <span>
              {isOfflineResult
                ? t.fasalOfflineFallbackNote
                : `${t.liveContextSendingNote} ${locationLabel}`}
            </span>
          </p>

          <button
            type="button"
            disabled={loading || cooldownSec > 0}
            onClick={() => void handleGenerateAiPlan(false)}
            className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {t.loadingFasalBtn}
              </>
            ) : cooldownSec > 0 ? (
              <>
                <Sparkles className="w-4 h-4" />
                {t.scanCooldownPrefix} {cooldownSec}s
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                {t.getFasalSalahBtn}
              </>
            )}
          </button>
        </div>
      </section>

      {/* Friendly Notice / Retry Banner */}
      {notice && (
        <div
          role="status"
          className="bg-[#FFFBEB] border border-[#F3D8A8] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-[#92400E]"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {notice}
          </span>
          {!isOffline && (
            <button
              type="button"
              disabled={loading || retryCountdown > 0}
              onClick={() => void handleGenerateAiPlan(true)}
              className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#B45309] rounded-lg hover:bg-[#92400E] disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {retryCountdown > 0
                ? `${t.tryAgainInPrefix} ${retryCountdown}s`
                : t.retryBtn}
            </button>
          )}
        </div>
      )}

      {translating && (
        <div className="bg-[#F1FAF4] border border-[#BFE0CB] rounded-xl px-4 py-2.5 flex items-center gap-2 text-xs font-semibold text-[#15693F]">
          <Loader2 className="w-4 h-4 animate-spin" />
          {t.translatingReport}
        </div>
      )}

      {/* Results Section */}
      {result && result.crops.length > 0 && (
        <div className="space-y-6">
          {/* Action Bar: Voice Listen / Stop / Replay + WhatsApp Share */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#141F17] flex items-center gap-2">
              <Sprout className="w-5 h-5 text-[#15693F]" />
              {t.fasalTopCropsTitle}
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  void voice.speak("fasal-summary", result.voiceSummary, language)
                }
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] cursor-pointer"
              >
                {voice.activeKey === "fasal-summary" ? (
                  <>
                    <Square className="w-4 h-4" />
                    {t.stopAudioBtn}
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4" />
                    {t.listenResultBtn}
                  </>
                )}
              </button>

              {voice.hasLastSpoken && (
                <button
                  type="button"
                  onClick={voice.replay}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-[#15693F] bg-[#F1FAF4] border border-[#BFE0CB] rounded-xl hover:bg-[#E2F4E8] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  {t.replayAudioBtn}
                </button>
              )}

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#141F17] bg-white border border-[#CFE0D5] rounded-xl hover:bg-[#F2FAF5]"
              >
                <Share2 className="w-4 h-4 text-[#15693F]" />
                {t.whatsappShareBtn}
              </a>
            </div>
          </div>

          {/* Top 3 Crop Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {result.crops.map((crop, idx) => {
              const riskTone =
                crop.riskLevel === "High"
                  ? "text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]"
                  : crop.riskLevel === "Moderate"
                    ? "text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]"
                    : "text-[#15693F] bg-[#EAF7EF] border-[#BFE0CB]";
              const farmTotalProfit = Math.round(
                crop.expectedProfitPerAcreInr * acreage
              );

              return (
                <article
                  key={`${crop.cropName}-${idx}`}
                  className="bg-white border border-[#DCE7DF] rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-mono font-semibold text-[#15693F]">
                          #{idx + 1}
                        </span>
                        <h3 className="text-lg font-semibold text-[#141F17] leading-snug">
                          {crop.cropName}
                        </h3>
                      </div>
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-lg border shrink-0 ${riskTone}`}
                      >
                        {t.colRiskLevel}: {translateRisk(crop.riskLevel, language)}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-[#F7FCF9] border border-[#E2EFE6]">
                      <p className="text-xs text-[#4A5A4F]">
                        {t.colNetProfit} ({t.perAcreLabel})
                      </p>
                      <p className="text-2xl font-mono font-bold tabular-nums text-[#15693F] mt-0.5">
                        ₹{formatNum(crop.expectedProfitPerAcreInr, language)}
                      </p>
                      <p className="text-xs text-[#4A5A4F] mt-1">
                        {t.totalForFarmPrefix} {acreage} {t.acresLabel}:{" "}
                        <strong className="font-mono text-[#141F17]">
                          ₹{formatNum(farmTotalProfit, language)}
                        </strong>
                      </p>
                    </div>

                    <dl className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded-lg bg-[#FAFCFB] border border-[#EBF2ED]">
                        <dt className="text-[#5E7064]">{t.colExpectedYield}</dt>
                        <dd className="font-semibold text-[#141F17] mt-0.5">
                          {crop.expectedYieldPerAcre}
                        </dd>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#FAFCFB] border border-[#EBF2ED]">
                        <dt className="text-[#5E7064]">{t.colApproxCost}</dt>
                        <dd className="font-mono font-semibold text-[#141F17] mt-0.5">
                          ₹{formatNum(crop.approxCostPerAcreInr, language)}
                        </dd>
                      </div>
                    </dl>

                    <div className="text-xs text-[#2C3B31] space-y-1">
                      <p className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#15693F] shrink-0" />
                        <span>
                          <strong>{t.sowingLabel}:</strong> {crop.sowingWindow}
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
                        <span>
                          <strong>{t.harvestLabel}:</strong> {crop.harvestWindow}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#EBF2ED] text-xs text-[#2C3B31]">
                    <p className="font-semibold text-[#15693F] mb-1">
                      {t.whyThisCropLabel}:
                    </p>
                    <p className="leading-relaxed">{crop.whyThisCrop}</p>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Comparison Table + Profit Bar Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 bg-white border border-[#DCE7DF] rounded-xl overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-[#EBF2ED]">
                <h3 className="text-base font-semibold text-[#141F17]">
                  {t.fasalComparisonTitle}
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-[#F7FCF9] border-b border-[#EBF2ED] text-[#4A5A4F]">
                      <th className="py-3 px-4">{t.colCrop}</th>
                      <th className="py-3 px-3 text-right">{t.colApproxCost}</th>
                      <th className="py-3 px-3 text-right">{t.colExpectedIncome}</th>
                      <th className="py-3 px-3 text-right">{t.colNetProfit}</th>
                      <th className="py-3 px-3">{t.colRiskLevel}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBF2ED]">
                    {result.crops.map((crop, idx) => (
                      <tr key={idx} className="hover:bg-[#F9FDFA]">
                        <td className="py-3 px-4 font-semibold text-[#141F17]">
                          {crop.cropName}
                          <span className="block text-[11px] font-normal text-[#5E7064]">
                            {crop.expectedYieldPerAcre}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums">
                          ₹{formatNum(crop.approxCostPerAcreInr, language)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums">
                          ₹{formatNum(crop.expectedIncomePerAcreInr, language)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-[#15693F]">
                          ₹{formatNum(crop.expectedProfitPerAcreInr, language)}
                        </td>
                        <td className="py-3 px-3 font-semibold">
                          {translateRisk(crop.riskLevel, language)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="lg:col-span-5 bg-white border border-[#DCE7DF] rounded-xl p-5 space-y-3">
              <div>
                <h3 className="text-base font-semibold text-[#141F17]">
                  {t.fasalChartTitle}
                </h3>
                <p className="text-xs text-[#5E7064]">{t.fasalChartSubtitle}</p>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{ top: 8, right: 8, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#EBF2ED" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: "#4A5A4F" }}
                    />
                    <YAxis tick={{ fontSize: 11, fill: "#4A5A4F" }} />
                    <Tooltip
                      formatter={(val) =>
                        `₹${formatNum(Number(val ?? 0), language)}`
                      }
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar
                      dataKey="cost"
                      name={t.colApproxCost}
                      fill="#D97706"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="profit"
                      name={t.colNetProfit}
                      fill="#15693F"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Mandatory Safety Disclaimer */}
          <div className="bg-[#F7FCF9] border border-[#CFE0D5] rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-[#2C3B31]">
            <ShieldAlert className="w-4 h-4 text-[#15693F] shrink-0 mt-0.5" />
            <span>{t.aiSafetyNote}</span>
          </div>
        </div>
      )}

      {/* Subtle info footer if voice error */}
      {voice.error && (
        <p className="text-xs text-[#B45309] flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5" />
          {voice.error}
        </p>
      )}
    </div>
  );
}
