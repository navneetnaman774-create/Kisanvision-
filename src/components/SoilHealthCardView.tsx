import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  Check,
  FileSpreadsheet,
  FlaskConical,
  Leaf,
  Loader2,
  RefreshCw,
  RotateCcw,
  Save,
  Share2,
  ShieldAlert,
  Sparkles,
  Square,
  Upload,
  Volume2,
} from "lucide-react";
import type {
  FarmLocation,
  SavedSoilProfile,
  SoilHealthPlan,
  SoilHealthValues,
  SoilParameterKey,
  SupportedLanguage,
} from "../types/kisan";
import type { OpenMeteoWeatherBundle } from "../lib/climateEngine";
import {
  SOIL_LABELS,
  getLocationLabel,
  getRegionalCropsForState,
} from "../data/indiaLocations";
import {
  TRANSLATIONS,
  translateSoilRating,
} from "../i18n/translations";
import {
  ApiClientError,
  callProtectedApi,
  getAiCooldownRemainingSeconds,
} from "../lib/apiClient";
import {
  fileToBase64,
  readOfflineCache,
  useVoicePlayback,
  writeOfflineCache,
} from "../lib/media";
import {
  DEFAULT_SOIL_VALUES,
  SOIL_PARAM_LIST,
  buildOfflineSoilPlan,
  buildSoilProfileSummary,
  evaluateSoilRatings,
} from "../lib/farmFallbacks";
import { enqueueOfflineAction } from "../lib/offlineQueue";

const SOIL_PLAN_CACHE_PREFIX = "kisanvision_soil_plan_v1_";

interface SoilHealthCardViewProps {
  language: SupportedLanguage;
  location: FarmLocation;
  soilKey: string;
  acreage: number;
  liveWeather: OpenMeteoWeatherBundle | null;
  savedSoilProfile: SavedSoilProfile | null;
  onSaveSoilProfile: (profile: SavedSoilProfile) => void;
  isOffline: boolean;
}

export function SoilHealthCardView({
  language,
  location,
  soilKey,
  acreage,
  liveWeather,
  savedSoilProfile,
  onSaveSoilProfile,
  isOffline,
}: SoilHealthCardViewProps) {
  const t = TRANSLATIONS[language];
  const voice = useVoicePlayback();

  const cameraRef = useRef<HTMLInputElement | null>(null);
  const uploadRef = useRef<HTMLInputElement | null>(null);

  const regionalCrops = useMemo(
    () => getRegionalCropsForState(location.stateCode, language),
    [location.stateCode, language]
  );

  const [values, setValues] = useState<SoilHealthValues>(
    () => savedSoilProfile?.values ?? DEFAULT_SOIL_VALUES
  );
  const [selectedCropKey, setSelectedCropKey] = useState<string>(
    () => regionalCrops[0]?.key ?? "wheat"
  );
  const [cardPhoto, setCardPhoto] = useState<{
    base64: string;
    mimeType: string;
    previewUrl: string;
  } | null>(null);

  const [ocrLoading, setOcrLoading] = useState<boolean>(false);
  const [planLoading, setPlanLoading] = useState<boolean>(false);
  const [translating, setTranslating] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<boolean>(false);
  const [cooldownSec, setCooldownSec] = useState<number>(0);
  const [retryCountdown, setRetryCountdown] = useState<number>(0);

  const selectedCropLabel = useMemo(() => {
    const found = regionalCrops.find((c) => c.key === selectedCropKey);
    return found?.label ?? regionalCrops[0]?.label ?? "Wheat";
  }, [regionalCrops, selectedCropKey]);

  const [plan, setPlan] = useState<SoilHealthPlan | null>(() =>
    buildOfflineSoilPlan({
      values: savedSoilProfile?.values ?? DEFAULT_SOIL_VALUES,
      cropName: selectedCropLabel,
      language,
    })
  );
  const [planLang, setPlanLang] = useState<SupportedLanguage>(language);
  const [isOfflinePlan, setIsOfflinePlan] = useState<boolean>(true);

  const translatedCacheRef = useRef<
    Partial<Record<SupportedLanguage, SoilHealthPlan>>
  >({});

  const ratings = useMemo(() => evaluateSoilRatings(values), [values]);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const id = setInterval(() => setCooldownSec((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [cooldownSec]);

  useEffect(() => {
    if (retryCountdown <= 0) return;
    const id = setInterval(
      () => setRetryCountdown((s) => Math.max(0, s - 1)),
      1000
    );
    return () => clearInterval(id);
  }, [retryCountdown]);

  // Re-translate existing plan on language switch without regenerating from scratch
  useEffect(() => {
    if (!plan || planLang === language) return;

    if (isOfflinePlan) {
      const rebuilt = buildOfflineSoilPlan({
        values,
        cropName: selectedCropLabel,
        language,
      });
      setPlan(rebuilt);
      setPlanLang(language);
      return;
    }

    const mem = translatedCacheRef.current[language];
    if (mem) {
      setPlan(mem);
      setPlanLang(language);
      return;
    }

    if (isOffline) {
      const rebuilt = buildOfflineSoilPlan({
        values,
        cropName: selectedCropLabel,
        language,
      });
      setPlan(rebuilt);
      setPlanLang(language);
      return;
    }

    let cancelled = false;
    setTranslating(true);
    callProtectedApi<{ translated?: SoilHealthPlan }>("/api/translate-content", {
      method: "POST",
      isAiEndpoint: true,
      body: {
        type: "soil",
        payload: plan,
        targetLanguage: language,
      },
    })
      .then((res) => {
        if (cancelled || !res.translated) return;
        translatedCacheRef.current[language] = res.translated;
        setPlan(res.translated);
        setPlanLang(language);
      })
      .catch(() => {
        if (cancelled) return;
        const rebuilt = buildOfflineSoilPlan({
          values,
          cropName: selectedCropLabel,
          language,
        });
        setPlan(rebuilt);
        setPlanLang(language);
      })
      .finally(() => {
        if (!cancelled) setTranslating(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  async function handleCardFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const processed = await fileToBase64(file);
      setCardPhoto(processed);
      setNotice(null);
    } catch {
      setNotice(t.soilOcrUnclearNote);
    }
  }

  async function handleRunOcr() {
    if (!cardPhoto) return;
    setNotice(null);
    if (isOffline) {
      setNotice(t.offlineScanError);
      return;
    }

    setOcrLoading(true);
    try {
      const data = await callProtectedApi<{
        isCardClear?: boolean;
        ocrNote?: string;
        values?: SoilHealthValues;
      }>("/api/soil-card-ocr", {
        method: "POST",
        isAiEndpoint: true,
        body: {
          imageBase64: cardPhoto.base64,
          mimeType: cardPhoto.mimeType,
        },
      });

      if (!data.isCardClear || !data.values) {
        setNotice(t.soilOcrUnclearNote);
        return;
      }

      setValues((prev) => ({
        n: data.values?.n ?? prev.n,
        p: data.values?.p ?? prev.p,
        k: data.values?.k ?? prev.k,
        ph: data.values?.ph ?? prev.ph,
        oc: data.values?.oc ?? prev.oc,
        ec: data.values?.ec ?? prev.ec,
        zinc: data.values?.zinc ?? prev.zinc,
        sulphur: data.values?.sulphur ?? prev.sulphur,
        iron: data.values?.iron ?? prev.iron,
      }));
    } catch {
      setNotice(t.serverBusyFallback);
    } finally {
      setOcrLoading(false);
      setCooldownSec(Math.max(5, getAiCooldownRemainingSeconds()));
    }
  }

  function handleValueChange(key: SoilParameterKey, raw: string) {
    const trimmed = raw.trim();
    if (trimmed === "") {
      setValues((prev) => ({ ...prev, [key]: null }));
      return;
    }
    const num = Number(trimmed);
    if (Number.isFinite(num) && num >= 0) {
      setValues((prev) => ({ ...prev, [key]: num }));
    }
  }

  function handleSaveProfile() {
    const summary = buildSoilProfileSummary(values);
    onSaveSoilProfile({
      values,
      summary,
      updatedAt: new Date().toISOString(),
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 4500);
  }

  async function handleGeneratePlan(skipCooldown = false) {
    setNotice(null);
    voice.stop();

    const cacheKey = `${SOIL_PLAN_CACHE_PREFIX}${selectedCropKey}_${JSON.stringify(
      values
    )}_${language}`;
    const cached = readOfflineCache<SoilHealthPlan | null>(cacheKey, null);
    if (cached && cached.fertilizerPlan.length > 0) {
      setPlan(cached);
      setPlanLang(language);
      setIsOfflinePlan(false);
      translatedCacheRef.current = { [language]: cached };
      setNotice(t.cachedResultNote);
      return;
    }

    if (isOffline) {
      const local = buildOfflineSoilPlan({
        values,
        cropName: selectedCropLabel,
        language,
      });
      setPlan(local);
      setPlanLang(language);
      setIsOfflinePlan(true);
      enqueueOfflineAction("soil_plan_refresh", selectedCropLabel, {
        cropName: selectedCropLabel,
      });
      setNotice(t.fasalQueuedNote);
      return;
    }

    setPlanLoading(true);
    try {
      const weatherSummary = liveWeather
        ? `${Math.round(liveWeather.current.tempC)}°C, ${Math.round(
            liveWeather.current.humidityPercent
          )}% humidity`
        : "";
      const data = await callProtectedApi<{ plan?: SoilHealthPlan }>(
        "/api/soil-plan",
        {
          method: "POST",
          isAiEndpoint: true,
          skipCooldownWait: skipCooldown,
          body: {
            values,
            cropName: selectedCropLabel,
            locationName: `${location.district}, ${location.stateName}`,
            soilType: SOIL_LABELS[soilKey]?.en ?? soilKey,
            acreage,
            weatherSummary,
            language,
          },
        }
      );

      if (data.plan && data.plan.fertilizerPlan.length > 0) {
        setPlan(data.plan);
        setPlanLang(language);
        setIsOfflinePlan(false);
        translatedCacheRef.current = { [language]: data.plan };
        writeOfflineCache(cacheKey, data.plan);
        setRetryCountdown(0);
      } else {
        throw new Error("EMPTY");
      }
    } catch (err) {
      const local = buildOfflineSoilPlan({
        values,
        cropName: selectedCropLabel,
        language,
      });
      setPlan(local);
      setPlanLang(language);
      setIsOfflinePlan(true);
      setNotice(t.serverBusyFallback);
      const retrySec =
        err instanceof ApiClientError ? err.retryAfterSeconds : 30;
      setRetryCountdown(retrySec);
    } finally {
      setPlanLoading(false);
      setCooldownSec(Math.max(5, getAiCooldownRemainingSeconds()));
    }
  }

  const whatsappHref = useMemo(() => {
    if (!plan) return "#";
    const lines = [
      `*${t.brandName} — ${t.soilHeading}*`,
      `${getLocationLabel(location, language)} | ${plan.cropName}`,
      `Soil: ${buildSoilProfileSummary(values)}`,
      "",
      `*${t.soilFertilizerPlanTitle}:*`,
      ...plan.fertilizerPlan.map(
        (f, i) => `${i + 1}. ${f.fertilizer}: ${f.qtyPerAcre} (${f.timing})`
      ),
      "",
      t.aiSafetyNote,
    ];
    return `https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`;
  }, [plan, location, language, values, t]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#141F17] [text-wrap:balance]">
          {t.soilHeading}
        </h1>
        <p className="text-sm text-[#4A5A4F] mt-1">{t.soilSubtitle}</p>
      </div>

      {/* Top Row: OCR Photo Scanner + Editable Soil Parameters Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: OCR Card Scanner */}
        <section className="lg:col-span-5 bg-white border border-[#DCE7DF] rounded-xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-[#141F17] flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-[#15693F]" />
            {t.soilUploadCardTitle}
          </h2>

          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleCardFile}
            className="hidden"
          />
          <input
            ref={uploadRef}
            type="file"
            accept="image/*"
            onChange={handleCardFile}
            className="hidden"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              className="min-h-[46px] inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              {t.soilTakeCardPhotoBtn}
            </button>
            <button
              type="button"
              onClick={() => uploadRef.current?.click()}
              className="min-h-[46px] inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-sm font-semibold text-[#141F17] bg-[#F7FCF9] border border-[#CFE0D5] rounded-xl hover:bg-[#EBF7EF] cursor-pointer"
            >
              <Upload className="w-4 h-4 text-[#15693F]" />
              {t.soilUploadCardBtn}
            </button>
          </div>

          {cardPhoto && (
            <div className="rounded-xl overflow-hidden border border-[#DCE7DF] bg-[#F7FCF9]">
              <img
                src={cardPhoto.previewUrl}
                alt={t.soilUploadCardTitle}
                className="w-full max-h-52 object-contain bg-white"
              />
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!cardPhoto || ocrLoading || cooldownSec > 0}
              onClick={() => void handleRunOcr()}
              className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] disabled:opacity-50 cursor-pointer"
            >
              {ocrLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t.soilExtractingBtn}
                </>
              ) : (
                <>
                  <FileSpreadsheet className="w-4 h-4" />
                  {t.soilExtractBtn}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setValues(DEFAULT_SOIL_VALUES);
                setNotice(null);
              }}
              className="min-h-[46px] px-3.5 py-2.5 text-xs font-semibold text-[#15693F] bg-[#F1FAF4] border border-[#BFE0CB] rounded-xl hover:bg-[#E2F4E8] cursor-pointer"
            >
              {t.soilSampleCardBtn}
            </button>
          </div>

          {/* Target Crop Selector + Generate Plan Button */}
          <div className="pt-4 border-t border-[#EBF2ED] space-y-3">
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#2C3B31]">
                {t.selectCropForSoilLabel}
              </span>
              <select
                value={selectedCropKey}
                onChange={(e) => setSelectedCropKey(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7FCF9] border border-[#CFE0D5] rounded-xl text-[#141F17]"
              >
                {regionalCrops.map((crop) => (
                  <option key={crop.key} value={crop.key}>
                    {crop.label}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              disabled={planLoading || cooldownSec > 0}
              onClick={() => void handleGeneratePlan(false)}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] disabled:opacity-50 cursor-pointer"
            >
              {planLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  {t.generatingSoilPlanBtn}
                </>
              ) : cooldownSec > 0 ? (
                <>
                  <Sparkles className="w-4 h-4" />
                  {t.scanCooldownPrefix} {cooldownSec}s
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  {t.generateSoilPlanBtn}
                </>
              )}
            </button>
          </div>
        </section>

        {/* Right: Editable Values Table + Save Profile App-Wide */}
        <section className="lg:col-span-7 bg-white border border-[#DCE7DF] rounded-xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#EBF2ED] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#141F17]">
                {t.soilTableTitle}
              </h2>
              <p className="text-xs text-[#5E7064] mt-0.5">
                {t.soilTableSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSaveProfile}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] shrink-0 cursor-pointer"
            >
              {savedToast ? (
                <>
                  <Check className="w-4 h-4" />
                  {t.soilProfileActiveBadge}
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  {t.saveSoilProfileBtn}
                </>
              )}
            </button>
          </div>

          {savedToast && (
            <div className="bg-[#EAF7EF] border-b border-[#BFE0CB] px-4 py-2.5 text-xs font-semibold text-[#15693F]">
              {t.soilProfileSavedToast}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F7FCF9] border-b border-[#EBF2ED] text-[#4A5A4F]">
                  <th className="py-2.5 px-4">{t.colSoilParam}</th>
                  <th className="py-2.5 px-3">{t.colSoilValue}</th>
                  <th className="py-2.5 px-3 hidden sm:table-cell">{t.colSoilIdeal}</th>
                  <th className="py-2.5 px-4 text-right">{t.colSoilRating}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBF2ED]">
                {SOIL_PARAM_LIST.map((param) => {
                  const rating = ratings[param.key];
                  const badgeStyle =
                    rating === "Low"
                      ? "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]"
                      : rating === "High"
                        ? "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]"
                        : "bg-[#EAF7EF] text-[#15693F] border-[#BFE0CB]";

                  return (
                    <tr key={param.key} className="hover:bg-[#F9FDFA]">
                      <td className="py-2.5 px-4 font-semibold text-[#141F17]">
                        {param.label[language]}
                      </td>
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            step="any"
                            min={0}
                            aria-label={param.label[language]}
                            value={values[param.key] ?? ""}
                            onChange={(e) =>
                              handleValueChange(param.key, e.target.value)
                            }
                            className="w-24 px-2.5 py-1.5 text-sm font-mono tabular-nums bg-[#F7FCF9] border border-[#CFE0D5] rounded-lg text-[#141F17] focus:outline-none focus:ring-2 focus:ring-[#15693F]/25"
                          />
                          <span className="text-[11px] text-[#5E7064]">
                            {param.unit}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-xs font-mono text-[#5E7064] hidden sm:table-cell">
                        {param.idealRange}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <span
                          className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-lg border ${badgeStyle}`}
                        >
                          {translateSoilRating(rating, language)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Notices */}
      {notice && (
        <div
          role="status"
          className="bg-[#FFFBEB] border border-[#F3D8A8] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#92400E]"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {notice}
          </span>
          {!isOffline && (
            <button
              type="button"
              disabled={planLoading || retryCountdown > 0}
              onClick={() => void handleGeneratePlan(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#B45309] rounded-lg disabled:opacity-50 cursor-pointer"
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

      {/* Fertilizer & Organic Plan Results */}
      {plan && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#141F17]">
              {t.soilFertilizerPlanTitle} — {plan.cropName}
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  void voice.speak("soil-plan", plan.voiceSummary, language)
                }
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] cursor-pointer"
              >
                {voice.activeKey === "soil-plan" ? (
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

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Fertilizer Schedule Table */}
            <section className="lg:col-span-7 bg-white border border-[#DCE7DF] rounded-xl overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-[#EBF2ED]">
                <h3 className="text-base font-semibold text-[#141F17]">
                  {t.soilDeficienciesTitle}
                </h3>
                <ul className="list-disc pl-5 mt-2 space-y-1 text-xs sm:text-sm text-[#2C3B31]">
                  {plan.deficiencies.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-[#F7FCF9] border-b border-[#EBF2ED] text-[#4A5A4F]">
                      <th className="py-3 px-4">{t.colFertilizer}</th>
                      <th className="py-3 px-3">{t.colQtyPerAcre}</th>
                      <th className="py-3 px-4">{t.colTiming}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBF2ED]">
                    {plan.fertilizerPlan.map((item, i) => (
                      <tr key={i} className="hover:bg-[#F9FDFA]">
                        <td className="py-3 px-4 font-semibold text-[#141F17]">
                          {item.fertilizer}
                        </td>
                        <td className="py-3 px-3 font-mono font-semibold text-[#15693F] whitespace-nowrap">
                          {item.qtyPerAcre}
                        </td>
                        <td className="py-3 px-4 text-[#2C3B31]">{item.timing}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Organic Soil Builders */}
            <section className="lg:col-span-5 bg-[#F1FAF4] border border-[#BFE0CB] rounded-xl p-5 space-y-3">
              <h3 className="text-base font-semibold text-[#15693F] flex items-center gap-2">
                <Leaf className="w-5 h-5" />
                {t.soilOrganicAltTitle}
              </h3>
              <ul className="space-y-2.5 text-sm text-[#141F17]">
                {plan.organicAlternatives.map((alt, i) => (
                  <li
                    key={i}
                    className="p-3 rounded-xl bg-white border border-[#DCE7DF] leading-relaxed"
                  >
                    {alt}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Mandatory Safety Disclaimer */}
          <div className="bg-[#F7FCF9] border border-[#CFE0D5] rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-[#2C3B31]">
            <ShieldAlert className="w-4 h-4 text-[#15693F] shrink-0 mt-0.5" />
            <span>{t.aiSafetyNote}</span>
          </div>
        </div>
      )}
    </div>
  );
}
