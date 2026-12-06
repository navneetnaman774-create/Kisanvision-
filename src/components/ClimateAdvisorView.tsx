import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Clock,
  CloudRain,
  Loader2,
  MapPin,
  RefreshCw,
  Sparkles,
  Square,
  ThermometerSun,
  Volume2,
  Wind,
} from "lucide-react";
import type {
  ClimateAdvisoryResponse,
  FarmLocation,
  SupportedLanguage,
} from "../types/kisan";
import {
  SOIL_LABELS,
  getLocationLabel,
  getRegionalCropsForState,
} from "../data/indiaLocations";
import {
  TRANSLATIONS,
  formatDateTime,
  formatNum,
  formatShortDate,
  getSpeechLocale,
  translateIrrigationAction,
  translateRisk,
} from "../i18n/translations";
import {
  readOfflineCache,
  useVoicePlayback,
  writeOfflineCache,
} from "../lib/media";
import { callProtectedApi } from "../lib/apiClient";
import {
  WEATHER_CACHE_TTL_MS,
  buildRawWeatherCacheKey,
  buildRuleBasedClimateAdvisory,
  buildWeatherCacheKey,
  fetchOpenMeteoWeather,
  type OpenMeteoWeatherBundle,
} from "../lib/climateEngine";

interface ClimateAdvisorViewProps {
  language: SupportedLanguage;
  location: FarmLocation;
  isOffline: boolean;
  onOpenLocationPicker: () => void;
  sharedWeather?: OpenMeteoWeatherBundle | null;
  onWeatherUpdated?: (weather: OpenMeteoWeatherBundle) => void;
  sharedCropKey?: string;
  onCropKeyChange?: (cropKey: string) => void;
  sharedSoilKey?: string;
  onSoilKeyChange?: (soilKey: string) => void;
  sharedAcreage?: number;
  onAcreageChange?: (acreage: number) => void;
  soilHealthSummary?: string;
}

interface CachedClimateEntry {
  data: ClimateAdvisoryResponse;
  cachedAt: number;
}

interface AiTipsResult {
  tips: string[];
  preventiveNote: string;
  generatedAt: string;
}

const COOLDOWN_SECONDS = 5;
const ERROR_RETRY_SECONDS = 30;

function riskColor(level: "Low" | "Moderate" | "High"): string {
  if (level === "High") return "text-[#B91C1C]";
  if (level === "Moderate") return "text-[#B45309]";
  return "text-[#15693F]";
}

export function ClimateAdvisorView({
  language,
  location,
  isOffline,
  onOpenLocationPicker,
  sharedWeather,
  onWeatherUpdated,
  sharedCropKey,
  onCropKeyChange,
  sharedSoilKey,
  onSoilKeyChange,
  sharedAcreage,
  onAcreageChange,
  soilHealthSummary,
}: ClimateAdvisorViewProps) {
  const t = TRANSLATIONS[language];
  const voice = useVoicePlayback();

  const locationDisplay = getLocationLabel(location, language);
  const regionalCrops = useMemo(
    () => getRegionalCropsForState(location.stateCode, language),
    [location.stateCode, language]
  );

  const [cropKey, setCropKeyState] = useState<string>(
    sharedCropKey || regionalCrops[0]?.key || "paddy"
  );
  const [soilKey, setSoilKeyState] = useState<string>(
    sharedSoilKey || location.soilType || "alluvial"
  );
  const [acreage, setAcreageState] = useState<number>(sharedAcreage || 2);

  function setCropKey(next: string) {
    setCropKeyState(next);
    onCropKeyChange?.(next);
  }
  function setSoilKey(next: string) {
    setSoilKeyState(next);
    onSoilKeyChange?.(next);
  }
  function setAcreage(next: number) {
    setAcreageState(next);
    onAcreageChange?.(next);
  }

  const planCacheKey = buildWeatherCacheKey(location, cropKey, soilKey, language);
  const rawWeatherCacheKey = buildRawWeatherCacheKey(location);

  const [rawWeather, setRawWeather] = useState<OpenMeteoWeatherBundle | null>(
    () =>
      sharedWeather ??
      readOfflineCache<OpenMeteoWeatherBundle | null>(rawWeatherCacheKey, null)
  );
  const [data, setData] = useState<ClimateAdvisoryResponse | null>(() => {
    const cached = readOfflineCache<CachedClimateEntry | null>(
      planCacheKey,
      null
    );
    return cached?.data ?? null;
  });

  const [loadingWeather, setLoadingWeather] = useState<boolean>(false);
  const [weatherCooldown, setWeatherCooldown] = useState<number>(0);

  // Optional Gemini AI Tips ("Get AI Tips" button ONLY — never on page load)
  const [aiTips, setAiTips] = useState<AiTipsResult | null>(null);
  const [loadingAiTips, setLoadingAiTips] = useState<boolean>(false);
  const [aiCooldown, setAiCooldown] = useState<number>(0);

  // Friendly busy banner + 30s retry countdown (never shows raw quota errors)
  const [busyBannerSource, setBusyBannerSource] = useState<
    "weather" | "aiTips" | null
  >(null);
  const [retryCountdown, setRetryCountdown] = useState<number>(0);

  const debounceTimerRef = useRef<number | null>(null);
  const bgRefreshDoneRef = useRef<string>("");

  // Sync shared weather from App when location changes
  useEffect(() => {
    if (sharedWeather) {
      setRawWeather(sharedWeather);
    }
  }, [sharedWeather]);

  // Sync default crop & soil when farm location changes
  useEffect(() => {
    const nextCrop = regionalCrops[0]?.key ?? "paddy";
    setCropKey(nextCrop);
    setSoilKey(location.soilType || "alluvial");
    setAiTips(null);
    setBusyBannerSource(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.stateCode, location.district, location.latitude, location.longitude]);

  // Cooldown & retry countdown timers
  useEffect(() => {
    if (weatherCooldown <= 0) return;
    const id = window.setInterval(
      () => setWeatherCooldown((p) => (p <= 1 ? 0 : p - 1)),
      1000
    );
    return () => window.clearInterval(id);
  }, [weatherCooldown]);

  useEffect(() => {
    if (aiCooldown <= 0) return;
    const id = window.setInterval(
      () => setAiCooldown((p) => (p <= 1 ? 0 : p - 1)),
      1000
    );
    return () => window.clearInterval(id);
  }, [aiCooldown]);

  useEffect(() => {
    if (retryCountdown <= 0) return;
    const id = window.setInterval(
      () => setRetryCountdown((p) => (p <= 1 ? 0 : p - 1)),
      1000
    );
    return () => window.clearInterval(id);
  }, [retryCountdown]);

  // 3 & 5. Load cached data instantly; recompute local rule-based schedule on crop/soil/language/acreage change (debounced 1s, ZERO API calls!)
  useEffect(() => {
    const cachedRaw = readOfflineCache<OpenMeteoWeatherBundle | null>(
      rawWeatherCacheKey,
      null
    );
    const cachedPlan = readOfflineCache<CachedClimateEntry | null>(
      planCacheKey,
      null
    );

    const activeRaw = cachedRaw ?? rawWeather;

    if (cachedPlan?.data) {
      setData(cachedPlan.data);
    }

    if (activeRaw) {
      if (!cachedRaw) setRawWeather(activeRaw);
      // Re-run local deterministic rule engine immediately so language/crop/soil/acres updates stay instant & 0-API
      const computed = buildRuleBasedClimateAdvisory({
        weather: activeRaw,
        cropKey,
        soilKey,
        acreage,
        locationLabel: locationDisplay,
        language,
      });
      setData(computed);

      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = window.setTimeout(() => {
        writeOfflineCache<CachedClimateEntry>(planCacheKey, {
          data: computed,
          cachedAt: Date.now(),
        });

        // 5. If cached Open-Meteo weather is older than 3 hours, quietly refresh free Open-Meteo in background (NEVER Gemini)
        const fetchedMs = new Date(activeRaw.fetchedAt).getTime();
        const isStale =
          !Number.isFinite(fetchedMs) ||
          Date.now() - fetchedMs > WEATHER_CACHE_TTL_MS;
        if (
          isStale &&
          !isOffline &&
          bgRefreshDoneRef.current !== rawWeatherCacheKey
        ) {
          bgRefreshDoneRef.current = rawWeatherCacheKey;
          void fetchLiveOpenMeteo(true);
        }
      }, 1000);
    } else if (!cachedPlan?.data) {
      setData(null);
    }

    return () => {
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    rawWeatherCacheKey,
    planCacheKey,
    cropKey,
    soilKey,
    acreage,
    language,
    locationDisplay,
  ]);

  const selectedCropLabel =
    regionalCrops.find((c) => c.key === cropKey)?.label ??
    regionalCrops[0]?.label ??
    "";
  const selectedSoilLabel =
    SOIL_LABELS[soilKey]?.[language] ?? SOIL_LABELS.alluvial[language];

  // 1 & 2. Fetch live weather directly from FREE Open-Meteo API + build local rule-based irrigation plan (0 Gemini calls)
  async function fetchLiveOpenMeteo(isQuietBackground = false) {
    if (isOffline) {
      setBusyBannerSource("weather");
      return;
    }
    if (!isQuietBackground && (loadingWeather || weatherCooldown > 0)) return;

    if (!isQuietBackground) {
      setLoadingWeather(true);
      setBusyBannerSource(null);
      setRetryCountdown(0);
      voice.stop();
    }

    try {
      const freshWeather = await fetchOpenMeteoWeather(
        location.latitude,
        location.longitude
      );
      setRawWeather(freshWeather);
      onWeatherUpdated?.(freshWeather);
      writeOfflineCache(rawWeatherCacheKey, freshWeather);

      const computed = buildRuleBasedClimateAdvisory({
        weather: freshWeather,
        cropKey,
        soilKey,
        acreage,
        locationLabel: locationDisplay,
        language,
      });
      setData(computed);
      writeOfflineCache<CachedClimateEntry>(planCacheKey, {
        data: computed,
        cachedAt: Date.now(),
      });
    } catch {
      if (!isQuietBackground) {
        setBusyBannerSource("weather");
        setRetryCountdown(ERROR_RETRY_SECONDS);
      }
    } finally {
      if (!isQuietBackground) {
        setLoadingWeather(false);
        setWeatherCooldown(COOLDOWN_SECONDS);
      }
    }
  }

  // 2. Optional "Get AI Tips" button — ONLY calls Gemini when farmer taps it (queued + 2s/4s/8s backoff + 5s cooldown)
  async function handleGetAiTips(skipCooldown = false) {
    if (!data || loadingAiTips || isOffline) return;
    if (!skipCooldown && aiCooldown > 0) return;

    setLoadingAiTips(true);
    setBusyBannerSource(null);
    setRetryCountdown(0);

    try {
      const summary = data.weather.daily
        .map(
          (d) =>
            `${d.date}: ${Math.round(d.tempMin)}-${Math.round(d.tempMax)}C, rain ${Math.round(
              d.precipProbPercent
            )}% (${d.precipSumMm.toFixed(1)}mm)`
        )
        .join("; ");

      const res = await callProtectedApi<AiTipsResult>("/api/climate-ai-tips", {
        method: "POST",
        isAiEndpoint: true,
        skipCooldownWait: skipCooldown,
        body: {
          locationName: locationDisplay,
          crop: selectedCropLabel,
          soilType: selectedSoilLabel,
          soilHealthSummary: soilHealthSummary || "",
          acreage,
          weatherSummary: summary,
          language,
        },
      });
      setAiTips(res);
    } catch {
      setBusyBannerSource("aiTips");
      setRetryCountdown(ERROR_RETRY_SECONDS);
    } finally {
      setLoadingAiTips(false);
      setAiCooldown(COOLDOWN_SECONDS);
    }
  }

  const weatherAlerts = useMemo(() => {
    if (!data) return [];
    const alerts: Array<{
      id: string;
      severity: "high" | "moderate";
      kind: "rain" | "heat" | "wind" | "fungal";
      title: string;
      detail: string;
    }> = [];

    const rainDays = data.weather.daily.filter(
      (d) => d.precipProbPercent >= 50 || d.precipSumMm >= 8
    );
    if (rainDays.length > 0) {
      const peak = rainDays.reduce((a, b) =>
        b.precipSumMm > a.precipSumMm ? b : a
      );
      alerts.push({
        id: "rain-alert",
        severity: peak.precipSumMm >= 20 ? "high" : "moderate",
        kind: "rain",
        title: `${t.rainAlertTitle} (${formatShortDate(
          peak.date,
          language
        )} · ${Math.round(peak.precipProbPercent)}% · ${peak.precipSumMm.toFixed(
          1
        )} mm)`,
        detail: t.rainAlertDetail,
      });
    }

    const heatDays = data.weather.daily.filter((d) => d.tempMax >= 36);
    if (heatDays.length > 0) {
      const peakHeat = heatDays.reduce((a, b) =>
        b.tempMax > a.tempMax ? b : a
      );
      alerts.push({
        id: "heat-alert",
        severity: peakHeat.tempMax >= 40 ? "high" : "moderate",
        kind: "heat",
        title: `${t.heatAlertTitle} (${Math.round(
          peakHeat.tempMax
        )}°C · ${formatShortDate(peakHeat.date, language)})`,
        detail: t.heatAlertDetail,
      });
    }

    const windyDays = data.weather.daily.filter((d) => d.windMaxKmh >= 28);
    if (windyDays.length > 0) {
      alerts.push({
        id: "wind-alert",
        severity: "moderate",
        kind: "wind",
        title: `${t.windAlertTitle} (${Math.round(
          windyDays[0].windMaxKmh
        )} km/h)`,
        detail: t.windAlertDetail,
      });
    }

    if (data.advisory.riskLevel === "High") {
      alerts.push({
        id: "fungal-alert",
        severity: "high",
        kind: "fungal",
        title: `${t.fungalAlertTitle} (${selectedCropLabel})`,
        detail: data.advisory.fungalRiskSummary,
      });
    }

    return alerts;
  }, [data, language, selectedCropLabel, t]);

  const lastUpdatedText = data?.fetchedAt
    ? formatDateTime(data.fetchedAt, language)
    : t.cachedDataLabel;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#141F17] [text-wrap:balance]">
            {t.climateHeading}
          </h1>
          <p className="text-sm text-[#4A5A4F] mt-1">
            {locationDisplay} · {t.ruleBasedNote}
            {data?.fetchedAt ? (
              <>
                {" "}
                · {t.lastUpdatedLabel}:{" "}
                <span className="font-mono tabular-nums font-medium text-[#141F17]">
                  {formatDateTime(data.fetchedAt, language)}
                </span>
              </>
            ) : null}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenLocationPicker}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#15693F] bg-[#F1FAF4] border border-[#BFE0CB] rounded-xl hover:bg-[#E2F4E8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MapPin className="w-4 h-4" />
            {t.changeLocation}
          </button>
          <button
            type="button"
            disabled={loadingWeather || isOffline || weatherCooldown > 0}
            onClick={() => fetchLiveOpenMeteo(false)}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loadingWeather ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : weatherCooldown > 0 ? (
              <Clock className="w-4 h-4" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            {weatherCooldown > 0
              ? `${t.scanCooldownPrefix} ${weatherCooldown}s`
              : t.updateWeatherBtn}
          </button>
        </div>
      </div>

      {/* 6 & 7. Friendly Saved-Data Busy Banner with 30s Countdown & Retry Button (NEVER raw quota errors) */}
      {busyBannerSource && (
        <section
          role="alert"
          className="p-4 rounded-xl bg-[#FFFBEB] border border-[#F59E0B] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#92400E]">
                {t.savedDataBusyBannerPrefix} {lastUpdatedText})
              </p>
              {retryCountdown > 0 && (
                <p className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold tabular-nums text-[#B45309]">
                  <Clock className="w-3.5 h-3.5" />
                  {t.tryAgainInPrefix} {retryCountdown}s
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={retryCountdown > 0 || loadingWeather || loadingAiTips}
            onClick={() => {
              if (busyBannerSource === "aiTips") {
                void handleGetAiTips(true);
              } else {
                void fetchLiveOpenMeteo(false);
              }
            }}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#B45309] rounded-lg hover:bg-[#92400E] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {retryCountdown > 0
              ? `${t.retryBtn} (${retryCountdown}s)`
              : t.retryBtn}
          </button>
        </section>
      )}

      {/* Region-Adapted Crop, Soil & Farm Size Selectors (local rule-based recalc — 0 API calls) */}
      <section className="bg-white border border-[#DCE7DF] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-[#4A5A4F]">
            {t.primaryCropLabel}
          </span>
          <select
            value={cropKey}
            onChange={(e) => setCropKey(e.target.value)}
            className="min-h-[44px] px-3 py-2 text-sm font-medium bg-white border border-[#CFE0D5] rounded-xl text-[#141F17] focus:outline-none focus:ring-2 focus:ring-[#15693F]/25 focus:border-[#15693F]"
          >
            {regionalCrops.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-[#4A5A4F]">
            {t.soilProfileLabel}
          </span>
          <select
            value={soilKey}
            onChange={(e) => setSoilKey(e.target.value)}
            className="min-h-[44px] px-3 py-2 text-sm font-medium bg-white border border-[#CFE0D5] rounded-xl text-[#141F17] focus:outline-none focus:ring-2 focus:ring-[#15693F]/25 focus:border-[#15693F]"
          >
            {Object.entries(SOIL_LABELS).map(([k, labels]) => (
              <option key={k} value={k}>
                {labels[language]}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-[#4A5A4F]">
            {t.farmSizeLabel}
          </span>
          <input
            type="number"
            min={0.5}
            max={200}
            step={0.5}
            value={acreage}
            onChange={(e) =>
              setAcreage(Math.max(0.5, Number(e.target.value) || 1))
            }
            className="min-h-[44px] px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#CFE0D5] rounded-xl text-[#141F17] focus:outline-none focus:ring-2 focus:ring-[#15693F]/25 focus:border-[#15693F]"
          />
        </label>
      </section>

      {/* Initial Ready Card when no cached weather exists yet (zero auto-fetch on page load) */}
      {!data && !loadingWeather && (
        <section className="bg-white border border-[#DCE7DF] rounded-xl p-6 sm:p-8 text-center space-y-4">
          <CloudRain className="w-10 h-10 text-[#15693F] mx-auto" />
          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="text-lg font-semibold text-[#141F17]">
              {t.tapUpdateWeatherTitle}
            </h2>
            <p className="text-sm text-[#4A5A4F]">{t.tapUpdateWeatherDesc}</p>
          </div>
          <button
            type="button"
            disabled={isOffline}
            onClick={() => fetchLiveOpenMeteo(false)}
            className="min-h-[48px] inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            {t.updateWeatherBtn}
          </button>
        </section>
      )}

      {loadingWeather && !data && (
        <section className="bg-white border border-[#DCE7DF] rounded-xl p-6 space-y-5 animate-pulse">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 bg-[#F2FAF5] rounded-lg" />
            ))}
          </div>
          <div className="h-44 bg-[#F2FAF5] rounded-xl" />
        </section>
      )}

      {/* Weather Alerts */}
      {data && weatherAlerts.length > 0 && (
        <div className="space-y-3">
          {weatherAlerts.map((alert) => {
            const isHigh = alert.severity === "high";
            return (
              <div
                key={alert.id}
                role="alert"
                className={`p-4 rounded-xl border flex items-start gap-3 ${
                  isHigh
                    ? "bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]"
                    : "bg-[#FFFBEB] border-[#F59E0B] text-[#92400E]"
                }`}
              >
                {alert.kind === "rain" ? (
                  <CloudRain className="w-5 h-5 shrink-0 mt-0.5" />
                ) : alert.kind === "heat" ? (
                  <ThermometerSun className="w-5 h-5 shrink-0 mt-0.5" />
                ) : alert.kind === "wind" ? (
                  <Wind className="w-5 h-5 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-sm font-semibold">{alert.title}</p>
                  <p className="text-xs mt-0.5 leading-relaxed opacity-95">
                    {alert.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {data && weatherAlerts.length === 0 && (
        <div className="p-4 rounded-xl bg-[#F2FAF5] border border-[#D4EBD9] text-sm text-[#141F17]">
          <span className="font-semibold text-[#15693F]">
            {t.forecastSafePrefix}{" "}
          </span>
          {t.forecastSafeBody} {data.advisory.bestSprayWindow}
        </div>
      )}

      {data && (
        <div className="space-y-6">
          <section className="bg-white border border-[#DCE7DF] rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EBF2ED]">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5A4F]">
                  <span className="font-semibold text-[#141F17]">
                    {locationDisplay}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-semibold ${riskColor(
                      data.advisory.riskLevel
                    )}`}
                  >
                    {translateRisk(data.advisory.riskLevel, language)}{" "}
                    {t.diseaseRiskSuffix}
                  </span>
                </div>
                <h2 className="text-lg font-semibold text-[#141F17] mt-0.5">
                  {t.liveFieldWeather}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    voice.speak(
                      "climate-brief",
                      data.advisory.voiceBrief,
                      language,
                      getSpeechLocale(language)
                    )
                  }
                  disabled={voice.loadingKey === "climate-brief" || isOffline}
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#15693F] bg-[#F1FAF4] border border-[#C6DFD1] rounded-xl hover:bg-[#E4F4EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {voice.loadingKey === "climate-brief" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : voice.activeKey === "climate-brief" ? (
                    <Square className="w-4 h-4 fill-current" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                  {voice.activeKey === "climate-brief"
                    ? t.stopWeatherBtn
                    : t.listenWeatherBtn}
                </button>

                {/* Optional On-Demand "Get AI Tips" Button */}
                <button
                  type="button"
                  disabled={loadingAiTips || isOffline || aiCooldown > 0}
                  onClick={() => handleGetAiTips(false)}
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#141F17] bg-white border border-[#CFE0D5] rounded-xl hover:bg-[#F2FAF5] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {loadingAiTips ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#15693F]" />
                  ) : aiCooldown > 0 ? (
                    <Clock className="w-4 h-4 text-[#15693F]" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-[#15693F]" />
                  )}
                  {loadingAiTips
                    ? t.loadingAiTipsBtn
                    : aiCooldown > 0
                      ? `${t.scanCooldownPrefix} ${aiCooldown}s`
                      : t.getAiTipsBtn}
                </button>
              </div>
            </div>

            {voice.error && (
              <p className="text-xs text-[#92400E] bg-[#FFFBEB] border border-[#F3D8A8] rounded-lg px-3 py-2">
                {voice.error}
              </p>
            )}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
              <div>
                <p className="text-xs text-[#5E7064]">{t.temperatureLabel}</p>
                <p className="text-2xl font-mono font-semibold tabular-nums text-[#141F17] mt-0.5">
                  {data.weather.current.tempC.toFixed(1)}°C
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5E7064]">{t.humidityLabel}</p>
                <p className="text-2xl font-mono font-semibold tabular-nums text-[#141F17] mt-0.5">
                  {formatNum(data.weather.current.humidityPercent, language)}%
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5E7064]">{t.windLabel}</p>
                <p className="text-2xl font-mono font-semibold tabular-nums text-[#141F17] mt-0.5">
                  {data.weather.current.windKmh.toFixed(1)} km/h
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5E7064]">
                  {t.waterSavedWeekLabel}
                </p>
                <p className="text-2xl font-mono font-semibold tabular-nums text-[#15693F] mt-0.5">
                  {formatNum(
                    data.advisory.estimatedWeeklyWaterSavedPercent,
                    language
                  )}
                  %
                </p>
              </div>
            </div>

            {/* Local Rule-Based Quick Agronomy Notes */}
            <ul className="pt-4 border-t border-[#EBF2ED] space-y-1.5 text-sm text-[#3F5346]">
              {data.advisory.climateSmartTips.map((tip, i) => (
                <li key={i}>· {tip}</li>
              ))}
            </ul>

            {/* Optional On-Demand AI Tips Panel */}
            {aiTips && aiTips.tips.length > 0 && (
              <div className="p-4 rounded-xl bg-[#F2FAF5] border border-[#C6DFD1] space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#15693F]">
                  <Sparkles className="w-4 h-4" />
                  <span>{t.aiTipsSectionTitle}</span>
                </div>
                <ul className="space-y-1.5 text-sm text-[#141F17]">
                  {aiTips.tips.map((tip, idx) => (
                    <li key={idx}>· {tip}</li>
                  ))}
                </ul>
                {aiTips.preventiveNote && (
                  <p className="text-xs font-medium text-[#3F5346] pt-1">
                    {aiTips.preventiveNote}
                  </p>
                )}
              </div>
            )}
          </section>

          <section className="bg-white border border-[#DCE7DF] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EBF2ED]">
              <h2 className="text-base font-semibold text-[#141F17]">
                {t.irrigationTableTitle}
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EBF2ED] bg-[#F7FCF9] text-xs font-semibold text-[#4A5A4F]">
                    <th className="py-3 px-5">{t.colDay}</th>
                    <th className="py-3 px-4 text-right">{t.colMinMax}</th>
                    <th className="py-3 px-4 text-right">{t.colRain}</th>
                    <th className="py-3 px-4">{t.colAction}</th>
                    <th className="py-3 px-5">{t.colReason}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBF2ED] text-sm">
                  {data.weather.daily.map((day, idx) => {
                    const plan = data.advisory.irrigationPlan[idx];
                    const rawAction = plan?.action ?? "Normal Irrigation";
                    const actionClass =
                      rawAction === "Skip Irrigation"
                        ? "text-[#15693F] font-semibold"
                        : rawAction === "Mulch & Conserve"
                          ? "text-[#B45309] font-semibold"
                          : "text-[#141F17] font-medium";

                    return (
                      <tr key={day.date} className="hover:bg-[#F9FDFA]">
                        <td className="py-3.5 px-5 whitespace-nowrap font-semibold text-[#141F17]">
                          {formatShortDate(day.date, language)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-[#3F5346] whitespace-nowrap">
                          {Math.round(day.tempMin)}° / {Math.round(day.tempMax)}°C
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-[#3F5346] whitespace-nowrap">
                          {Math.round(day.precipProbPercent)}% (
                          {day.precipSumMm.toFixed(1)} mm)
                        </td>
                        <td
                          className={`py-3.5 px-4 whitespace-nowrap text-xs ${actionClass}`}
                        >
                          {translateIrrigationAction(rawAction, language)}
                        </td>
                        <td className="py-3.5 px-5 text-xs text-[#4A5A4F] min-w-[200px]">
                          {plan?.reason || ""}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
