import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  Info,
  Loader2,
  MapPin,
  Minus,
  RefreshCw,
  Search,
} from "lucide-react";
import type {
  FarmLocation,
  MandiBhavData,
  SupportedLanguage,
} from "../types/kisan";
import { buildStateFallbackMandi } from "../data/samples";
import {
  getLocationLabel,
  getRegionalCropsForState,
  getStateDisplayName,
} from "../data/indiaLocations";
import {
  TRANSLATIONS,
  formatDateTime,
  formatNum,
  translateTrend,
} from "../i18n/translations";
import { readOfflineCache, writeOfflineCache } from "../lib/media";
import { callProtectedApi } from "../lib/apiClient";

interface MandiBhavViewProps {
  language: SupportedLanguage;
  location: FarmLocation;
  isOffline: boolean;
  onOpenLocationPicker: () => void;
}

const MANDI_CACHE_PREFIX = "kisanvision_mandi_v2_";
const COOLDOWN_SECONDS = 5;
const ERROR_RETRY_SECONDS = 30;

export function MandiBhavView({
  language,
  location,
  isOffline,
  onOpenLocationPicker,
}: MandiBhavViewProps) {
  const t = TRANSLATIONS[language];
  const locationDisplay = getLocationLabel(location, language);
  const stateDisplay = getStateDisplayName(location.stateCode, language);
  const regionalCrops = useMemo(
    () => getRegionalCropsForState(location.stateCode, language),
    [location.stateCode, language]
  );

  const cacheKey = `${MANDI_CACHE_PREFIX}${location.stateCode}_${location.district}_${language}`;

  const [data, setData] = useState<MandiBhavData>(() => {
    const cached = readOfflineCache<MandiBhavData | null>(cacheKey, null);
    return cached ?? buildStateFallbackMandi(location, language);
  });
  const [search, setSearch] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(0);
  const [busyFallback, setBusyFallback] = useState<boolean>(false);
  const [retryCountdown, setRetryCountdown] = useState<number>(0);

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

  // Show cached data or state benchmark immediately on location/language change — ZERO automatic API calls on page load!
  useEffect(() => {
    const cached = readOfflineCache<MandiBhavData | null>(cacheKey, null);
    setData(cached ?? buildStateFallbackMandi(location, language));
    setBusyFallback(false);
    setRetryCountdown(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.stateCode, location.district, language]);

  async function refreshMandiRates(skipCooldown = false) {
    if (loading) return;
    if (!skipCooldown && cooldownSeconds > 0) return;
    if (isOffline) {
      setBusyFallback(true);
      return;
    }

    setLoading(true);
    setBusyFallback(false);
    setRetryCountdown(0);

    try {
      const json = await callProtectedApi<MandiBhavData>("/api/mandi-bhav", {
        method: "POST",
        isAiEndpoint: true,
        skipCooldownWait: skipCooldown,
        body: {
          district: location.district,
          stateName: location.stateName,
          regionalCrops: regionalCrops.map((c) => c.label),
          language,
        },
      });
      if (!Array.isArray(json.entries) || json.entries.length === 0) {
        throw new Error("EMPTY_MANDI");
      }
      setData(json);
      writeOfflineCache(cacheKey, json);
    } catch {
      const cached = readOfflineCache<MandiBhavData | null>(cacheKey, null);
      setData(cached ?? buildStateFallbackMandi(location, language));
      setBusyFallback(true);
      setRetryCountdown(ERROR_RETRY_SECONDS);
    } finally {
      setLoading(false);
      setCooldownSeconds(COOLDOWN_SECONDS);
    }
  }

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data.entries;
    return data.entries.filter(
      (item) =>
        item.crop.toLowerCase().includes(q) ||
        item.mandi.toLowerCase().includes(q) ||
        item.variety.toLowerCase().includes(q)
    );
  }, [data.entries, search]);

  const lastUpdatedText = formatDateTime(data.updatedAt, language);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#141F17] [text-wrap:balance]">
            {t.mandiHeading}
          </h1>
          <p className="text-sm text-[#4A5A4F] mt-1">
            {locationDisplay} · {t.mandiSubtitlePrefix} · {t.lastUpdatedLabel}:{" "}
            <span className="font-mono tabular-nums font-medium text-[#141F17]">
              {lastUpdatedText}
            </span>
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
            disabled={loading || isOffline || cooldownSeconds > 0}
            onClick={() => refreshMandiRates(false)}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : cooldownSeconds > 0 ? (
              <Clock className="w-4 h-4" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            {cooldownSeconds > 0
              ? `${t.scanCooldownPrefix} ${cooldownSeconds}s`
              : t.refreshRatesBtn}
          </button>
        </div>
      </div>

      {/* Friendly Saved-Data Busy Banner with 30s Countdown & Retry Button */}
      {busyFallback && (
        <div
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
            disabled={retryCountdown > 0 || loading || isOffline}
            onClick={() => refreshMandiRates(true)}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#B45309] rounded-lg hover:bg-[#92400E] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {retryCountdown > 0
              ? `${t.retryBtn} (${retryCountdown}s)`
              : t.retryBtn}
          </button>
        </div>
      )}

      {/* Explicit State-Level Benchmark Note when district data falls back to state prices */}
      {data.isStateFallback && (
        <div className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#F59E0B] text-sm text-[#92400E] flex items-start gap-2.5">
          <Info className="w-5 h-5 shrink-0 mt-0.5" />
          <span>
            {t.stateFallbackBanner}{" "}
            <span className="font-semibold">{stateDisplay}</span>.
          </span>
        </div>
      )}

      {data.marketTip && (
        <div className="p-4 rounded-xl bg-[#F2FAF5] border border-[#D4EBD9] text-sm text-[#141F17]">
          <span className="font-semibold text-[#15693F]">
            {t.mandiTipPrefix}:{" "}
          </span>
          {data.marketTip}
        </div>
      )}

      <section className="bg-white border border-[#DCE7DF] rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#EBF2ED] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm font-semibold text-[#141F17]">
            {locationDisplay} — {t.apmcRatesSuffix}
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#647469] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchCropMandiPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#CFE0D5] rounded-lg text-[#141F17] placeholder:text-[#849689] focus:outline-none focus:ring-2 focus:ring-[#15693F]/25 focus:border-[#15693F]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EBF2ED] bg-[#F7FCF9] text-xs font-semibold text-[#4A5A4F]">
                <th className="py-3.5 px-5">{t.colCrop}</th>
                <th className="py-3.5 px-4">{t.colMandi}</th>
                <th className="py-3.5 px-4 text-right">{t.colMinPrice}</th>
                <th className="py-3.5 px-4 text-right">{t.colMaxPrice}</th>
                <th className="py-3.5 px-4 text-right">{t.colModalPrice}</th>
                <th className="py-3.5 px-5 text-right">{t.colTrend}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBF2ED] text-sm">
              {filteredEntries.map((row, idx) => (
                <tr
                  key={`${row.crop}-${row.mandi}-${idx}`}
                  className="hover:bg-[#F9FDFA] transition-colors"
                >
                  <td className="py-3.5 px-5">
                    <p className="font-semibold text-[#141F17]">{row.crop}</p>
                    <p className="text-xs text-[#5E7064]">{row.variety}</p>
                  </td>
                  <td className="py-3.5 px-4 text-sm text-[#3F5346] whitespace-nowrap">
                    {row.mandi}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-[#4A5A4F]">
                    ₹{formatNum(row.minPrice, language)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-[#4A5A4F]">
                    ₹{formatNum(row.maxPrice, language)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-sm font-semibold text-[#15693F]">
                    ₹{formatNum(row.modalPrice, language)}
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    {row.trend === "Up" ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15693F]">
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        {translateTrend("Up", language)}
                      </span>
                    ) : row.trend === "Down" ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C]">
                        <ArrowDownRight className="w-3.5 h-3.5" />
                        {translateTrend("Down", language)}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#5E7064]">
                        <Minus className="w-3.5 h-3.5" />
                        {translateTrend("Steady", language)}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {filteredEntries.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-sm text-[#5E7064]"
                  >
                    {t.noCropMatched}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
