import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bug,
  Camera,
  CheckCircle2,
  Loader2,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  Upload,
  Volume2,
  X,
} from "lucide-react";
import type {
  FarmLocation,
  KeetDiagnosis,
  SupportedLanguage,
} from "../types/kisan";
import type { OpenMeteoWeatherBundle } from "../lib/climateEngine";
import { getLocationLabel } from "../data/indiaLocations";
import {
  TRANSLATIONS,
  translateInsectVerdict,
} from "../i18n/translations";
import {
  ApiClientError,
  callProtectedApi,
  getAiCooldownRemainingSeconds,
} from "../lib/apiClient";
import {
  computeImageHash,
  fileToBase64,
  readOfflineCache,
  useVoicePlayback,
  writeOfflineCache,
} from "../lib/media";
import {
  OFFLINE_KEET_SAMPLES,
  type KeetDemoId,
} from "../lib/farmFallbacks";

const KEET_CACHE_KEY = "kisanvision_keet_cache_v1";

interface KeetPehchanViewProps {
  language: SupportedLanguage;
  location: FarmLocation;
  cropHint: string;
  liveWeather: OpenMeteoWeatherBundle | null;
  isOffline: boolean;
}

export function KeetPehchanView({
  language,
  location,
  cropHint,
  liveWeather,
  isOffline,
}: KeetPehchanViewProps) {
  const t = TRANSLATIONS[language];
  const voice = useVoicePlayback();

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const [photo, setPhoto] = useState<{
    base64: string;
    mimeType: string;
    previewUrl: string;
  } | null>(null);
  const [activeDemoId, setActiveDemoId] = useState<KeetDemoId | null>(null);
  const [diagnosis, setDiagnosis] = useState<KeetDiagnosis | null>(null);
  const [diagnosisLang, setDiagnosisLang] =
    useState<SupportedLanguage>(language);
  const [loading, setLoading] = useState<boolean>(false);
  const [translating, setTranslating] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldownSec, setCooldownSec] = useState<number>(0);
  const [retryCountdown, setRetryCountdown] = useState<number>(0);

  const translatedCacheRef = useRef<
    Partial<Record<SupportedLanguage, KeetDiagnosis>>
  >({});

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

  // Language switch re-translation without re-scanning photo
  useEffect(() => {
    if (!diagnosis || diagnosisLang === language) return;

    if (activeDemoId) {
      const demo = OFFLINE_KEET_SAMPLES[activeDemoId][language];
      setDiagnosis(demo);
      setDiagnosisLang(language);
      return;
    }

    const mem = translatedCacheRef.current[language];
    if (mem) {
      setDiagnosis(mem);
      setDiagnosisLang(language);
      return;
    }

    if (isOffline) return;

    let cancelled = false;
    setTranslating(true);
    callProtectedApi<{ translated?: KeetDiagnosis }>("/api/translate-content", {
      method: "POST",
      isAiEndpoint: true,
      body: {
        type: "keet",
        payload: diagnosis,
        targetLanguage: language,
      },
    })
      .then((res) => {
        if (cancelled || !res.translated) return;
        translatedCacheRef.current[language] = res.translated;
        setDiagnosis(res.translated);
        setDiagnosisLang(language);
      })
      .catch(() => {
        // Keep readable current diagnosis safely
      })
      .finally(() => {
        if (!cancelled) setTranslating(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const processed = await fileToBase64(file);
      setPhoto(processed);
      setActiveDemoId(null);
      setDiagnosis(null);
      setNotice(null);
      voice.stop();
    } catch {
      setNotice(t.blurryWarning);
    }
  }

  function handleSelectDemo(demoId: KeetDemoId) {
    voice.stop();
    setPhoto(null);
    setActiveDemoId(demoId);
    const sample = OFFLINE_KEET_SAMPLES[demoId][language];
    setDiagnosis(sample);
    setDiagnosisLang(language);
    translatedCacheRef.current = {
      en: OFFLINE_KEET_SAMPLES[demoId].en,
      hi: OFFLINE_KEET_SAMPLES[demoId].hi,
      hinglish: OFFLINE_KEET_SAMPLES[demoId].hinglish,
    };
    setNotice(t.offlineSampleNote);
  }

  async function handleIdentify(skipCooldown = false) {
    if (!photo) return;
    setNotice(null);
    voice.stop();

    const hash = await computeImageHash(photo.base64);
    const cacheMap = readOfflineCache<Record<string, KeetDiagnosis>>(
      KEET_CACHE_KEY,
      {}
    );
    const cacheEntryKey = `${hash}::${language}`;
    if (cacheMap[cacheEntryKey]) {
      setDiagnosis(cacheMap[cacheEntryKey]);
      setDiagnosisLang(language);
      translatedCacheRef.current = { [language]: cacheMap[cacheEntryKey] };
      setNotice(t.cachedResultNote);
      return;
    }

    if (isOffline) {
      const fallback = OFFLINE_KEET_SAMPLES.aphid[language];
      setDiagnosis(fallback);
      setDiagnosisLang(language);
      setActiveDemoId("aphid");
      setNotice(t.offlineScanError);
      return;
    }

    setLoading(true);
    try {
      const weatherSummary = liveWeather
        ? `${Math.round(liveWeather.current.tempC)}°C, ${Math.round(
            liveWeather.current.humidityPercent
          )}% humidity`
        : "";

      const data = await callProtectedApi<{ diagnosis?: KeetDiagnosis }>(
        "/api/keet-identify",
        {
          method: "POST",
          isAiEndpoint: true,
          skipCooldownWait: skipCooldown,
          body: {
            imageBase64: photo.base64,
            mimeType: photo.mimeType,
            language,
            location: `${location.district}, ${location.stateName}`,
            cropHint,
            weatherSummary,
          },
        }
      );

      if (data.diagnosis) {
        setDiagnosis(data.diagnosis);
        setDiagnosisLang(language);
        setActiveDemoId(null);
        translatedCacheRef.current = { [language]: data.diagnosis };
        cacheMap[cacheEntryKey] = data.diagnosis;
        writeOfflineCache(KEET_CACHE_KEY, cacheMap);
        setRetryCountdown(0);
      } else {
        throw new Error("EMPTY");
      }
    } catch (err) {
      // Friendly offline fallback
      const fallback = OFFLINE_KEET_SAMPLES.aphid[language];
      setDiagnosis(fallback);
      setDiagnosisLang(language);
      setActiveDemoId("aphid");
      setNotice(t.serverBusyFallback);
      const retrySec =
        err instanceof ApiClientError ? err.retryAfterSeconds : 30;
      setRetryCountdown(retrySec);
    } finally {
      setLoading(false);
      setCooldownSec(Math.max(5, getAiCooldownRemainingSeconds()));
    }
  }

  const whatsappHref = useMemo(() => {
    if (!diagnosis) return "#";
    const verdictInfo = translateInsectVerdict(diagnosis.verdict, language);
    const lines = [
      `*${t.brandName} — ${t.keetHeading}*`,
      `${diagnosis.insectName} (${diagnosis.confidencePercent}% ${t.sureWord})`,
      `${verdictInfo.title}`,
      "",
      `*${t.organicPestControlTitle}:*`,
      ...diagnosis.organicControls.map((step, i) => `${i + 1}. ${step}`),
      "",
      t.aiSafetyNote,
    ];
    return `https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`;
  }, [diagnosis, language, t]);

  const isBlurryOrUnclear =
    diagnosis !== null &&
    (!diagnosis.isPhotoClear || diagnosis.confidencePercent < 55);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#141F17] [text-wrap:balance]">
          {t.keetHeading}
        </h1>
        <p className="text-sm text-[#4A5A4F] mt-1">{t.keetSubtitle}</p>
      </div>

      {/* Instant Offline Demo Buttons */}
      <section className="bg-white border border-[#DCE7DF] rounded-xl p-4 sm:p-5 space-y-3">
        <p className="text-xs font-semibold text-[#15693F]">{t.keetDemoTitle}</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {(
            [
              {
                id: "ladybird" as KeetDemoId,
                label: t.keetDemoLadybird,
                badge: "bg-[#EAF7EF] text-[#15693F] border-[#BFE0CB]",
              },
              {
                id: "aphid" as KeetDemoId,
                label: t.keetDemoAphid,
                badge: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]",
              },
              {
                id: "armyworm" as KeetDemoId,
                label: t.keetDemoArmyworm,
                badge: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
              },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectDemo(item.id)}
              className={`min-h-[46px] px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center justify-between gap-2 ${
                activeDemoId === item.id
                  ? "bg-[#15693F] text-white border-[#15693F]"
                  : "bg-[#F7FCF9] text-[#141F17] border-[#DCE7DF] hover:bg-[#EBF7EF]"
              }`}
            >
              <span className="truncate">{item.label}</span>
              <Bug className="w-4 h-4 shrink-0 opacity-80" />
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Camera & Upload Box */}
        <section className="lg:col-span-5 bg-white border border-[#DCE7DF] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#141F17]">
              {t.keetUploadTitle}
            </h2>
            {photo && (
              <button
                type="button"
                onClick={() => {
                  setPhoto(null);
                  setDiagnosis(null);
                  setNotice(null);
                  voice.stop();
                }}
                className="text-xs font-semibold text-[#5E7064] hover:text-[#B91C1C] inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                {t.resetLabel}
              </button>
            )}
          </div>

          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileSelected}
            className="hidden"
          />
          <input
            ref={uploadInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelected}
            className="hidden"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] cursor-pointer"
            >
              <Camera className="w-5 h-5" />
              {t.takePhotoBtn}
            </button>
            <button
              type="button"
              onClick={() => uploadInputRef.current?.click()}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#141F17] bg-[#F7FCF9] border border-[#CFE0D5] rounded-xl hover:bg-[#EBF7EF] cursor-pointer"
            >
              <Upload className="w-5 h-5 text-[#15693F]" />
              {t.uploadBtn}
            </button>
          </div>

          {photo ? (
            <div className="rounded-xl overflow-hidden border border-[#DCE7DF] bg-[#F7FCF9]">
              <img
                src={photo.previewUrl}
                alt={t.keetUploadTitle}
                className="w-full max-h-64 object-contain bg-white"
              />
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#BFE0CB] bg-[#F7FCF9] px-4 py-7 text-center space-y-1.5">
              <Bug className="w-8 h-8 text-[#15693F] mx-auto" />
              <p className="text-sm font-semibold text-[#141F17]">
                {t.keetDropzoneTitle}
              </p>
              <p className="text-xs text-[#5E7064]">{t.keetDropzoneHint}</p>
            </div>
          )}

          <p className="text-xs text-[#5E7064]">
            {t.liveContextSendingNote} {getLocationLabel(location, language)}
          </p>

          <button
            type="button"
            disabled={!photo || loading || cooldownSec > 0}
            onClick={() => void handleIdentify(false)}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                {t.identifyingInsectBtn}
              </>
            ) : cooldownSec > 0 ? (
              <>
                <Sparkles className="w-5 h-5" />
                {t.scanCooldownPrefix} {cooldownSec}s
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                {t.identifyInsectBtn}
              </>
            )}
          </button>
        </section>

        {/* Right: Structured Insect Report */}
        <section className="lg:col-span-7 space-y-4">
          {notice && (
            <div
              role="status"
              className="bg-[#FFFBEB] border border-[#F3D8A8] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#92400E]"
            >
              <span>{notice}</span>
              {photo && !isOffline && (
                <button
                  type="button"
                  disabled={loading || retryCountdown > 0}
                  onClick={() => void handleIdentify(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#B45309] rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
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

          {!diagnosis ? (
            <div className="bg-white border border-[#DCE7DF] rounded-xl p-8 text-center space-y-2">
              <Bug className="w-10 h-10 text-[#15693F] mx-auto" />
              <h3 className="text-base font-semibold text-[#141F17]">
                {t.keetReadyTitle}
              </h3>
              <p className="text-sm text-[#4A5A4F] max-w-md mx-auto">
                {t.keetReadyDesc}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Blurry / Unclear Warning */}
              {isBlurryOrUnclear && (
                <div className="bg-[#FFFBEB] border border-[#F59E0B] rounded-xl p-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#92400E]">
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                    <span>{t.blurryWarning}</span>
                  </div>
                  <ul className="list-disc pl-5 text-xs text-[#92400E] space-y-1">
                    {(diagnosis.photoTips.length > 0
                      ? diagnosis.photoTips
                      : t.defaultPhotoTips
                    ).map((tip, i) => (
                      <li key={i}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Prominent Beneficial vs Harmful Banner */}
              {(() => {
                const verdictInfo = translateInsectVerdict(
                  diagnosis.verdict,
                  language
                );
                const isBeneficial = diagnosis.verdict === "Beneficial";
                const isHarmful = diagnosis.verdict === "Harmful";
                const bannerStyle = isBeneficial
                  ? "bg-[#EAF7EF] border-[#15693F] text-[#115533]"
                  : isHarmful
                    ? "bg-[#FEF2F2] border-[#DC2626] text-[#991B1B]"
                    : "bg-[#FFFBEB] border-[#D97706] text-[#92400E]";
                return (
                  <div className={`border-2 rounded-xl p-4 sm:p-5 space-y-3 ${bannerStyle}`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        {isBeneficial ? (
                          <ShieldCheck className="w-7 h-7 shrink-0 mt-0.5 text-[#15693F]" />
                        ) : (
                          <AlertTriangle className="w-7 h-7 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wide">
                            {verdictInfo.title}
                          </p>
                          <h2 className="text-xl font-bold text-[#141F17] mt-0.5">
                            {diagnosis.insectName}
                          </h2>
                          <p className="text-xs italic opacity-80">
                            {diagnosis.scientificName}
                          </p>
                        </div>
                      </div>

                      <span className="font-mono text-sm font-bold px-3 py-1 rounded-lg bg-white/90 border border-current shrink-0">
                        {diagnosis.confidencePercent}% {t.sureWord}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm leading-relaxed">
                      {verdictInfo.desc}
                    </p>

                    {/* Voice Listen / Stop / Replay + WhatsApp Share */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          void voice.speak(
                            "keet-voice",
                            diagnosis.voiceSummary,
                            language
                          )
                        }
                        className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] cursor-pointer"
                      >
                        {voice.activeKey === "keet-voice" ? (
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
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold text-[#141F17] bg-white border border-[#CFE0D5] rounded-xl hover:bg-[#F7FCF9] cursor-pointer"
                        >
                          <RotateCcw className="w-4 h-4 text-[#15693F]" />
                          {t.replayAudioBtn}
                        </button>
                      )}

                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#141F17] bg-white border border-[#CFE0D5] rounded-xl hover:bg-[#F7FCF9]"
                      >
                        <Share2 className="w-4 h-4 text-[#15693F]" />
                        {t.whatsappShareBtn}
                      </a>
                    </div>
                  </div>
                );
              })()}

              {/* Top 2 Alternate Possibilities */}
              {diagnosis.alternatePossibilities.length > 0 && (
                <div className="bg-white border border-[#DCE7DF] rounded-xl p-4 space-y-2">
                  <h3 className="text-xs font-semibold text-[#4A5A4F]">
                    {t.alternatePossibilitiesTitle}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {diagnosis.alternatePossibilities.slice(0, 2).map((alt, i) => (
                      <div
                        key={i}
                        className="p-2.5 rounded-lg bg-[#F7FCF9] border border-[#E2EFE6] text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 font-semibold text-[#141F17]">
                          <span>{alt.name}</span>
                          <span className="font-mono text-[#15693F]">
                            {alt.probabilityPercent}%
                          </span>
                        </div>
                        <p className="text-[#4A5A4F] mt-0.5">{alt.note}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Crops, Damage & Life Cycle */}
              <div className="bg-white border border-[#DCE7DF] rounded-xl p-5 space-y-4">
                <div>
                  <h3 className="text-xs font-semibold text-[#15693F] mb-1.5">
                    {t.cropsAttackedTitle}
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {diagnosis.cropsAttacked.map((crop, i) => (
                      <span
                        key={i}
                        className="text-xs font-medium px-2.5 py-1 rounded-lg bg-[#F1FAF4] border border-[#CFE0D5] text-[#141F17]"
                      >
                        {crop}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#EBF2ED]">
                  <div>
                    <h3 className="text-xs font-semibold text-[#4A5A4F] mb-1">
                      {t.damageCausedTitle}
                    </h3>
                    <p className="text-sm text-[#141F17] leading-relaxed">
                      {diagnosis.damageCaused}
                    </p>
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-[#4A5A4F] mb-1">
                      {t.lifeCycleTitle}
                    </h3>
                    <p className="text-sm text-[#141F17] leading-relaxed">
                      {diagnosis.lifeCycleShort}
                    </p>
                  </div>
                </div>
              </div>

              {/* Organic Control (First Priority) */}
              <div className="bg-white border border-[#DCE7DF] rounded-xl p-5 space-y-3">
                <h3 className="text-base font-semibold text-[#15693F] flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5" />
                  {t.organicPestControlTitle}
                </h3>
                <ol className="list-decimal pl-5 space-y-2 text-sm text-[#141F17]">
                  {diagnosis.organicControls.map((step, i) => (
                    <li key={i} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>

              {/* Chemical Option ONLY if Severe & Harmful */}
              {diagnosis.verdict === "Harmful" && diagnosis.chemicalOption.needed && (
                <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-5 space-y-2.5">
                  <h3 className="text-sm font-bold text-[#991B1B] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    {t.keetChemicalWarningTitle}
                  </h3>
                  <p className="text-sm font-semibold text-[#141F17]">
                    {diagnosis.chemicalOption.medicineName}
                  </p>
                  <p className="text-xs text-[#2C3B31]">
                    <strong>{t.dosePrefix}:</strong> {diagnosis.chemicalOption.dosage}
                  </p>
                  <p className="text-xs text-[#2C3B31]">
                    <strong>{t.preHarvestGapLabel}:</strong>{" "}
                    {diagnosis.chemicalOption.preHarvestSafetyGap}
                  </p>
                  <p className="text-xs font-semibold text-[#991B1B] pt-1">
                    {t.chemicalSafetyWarningLabel}:{" "}
                    {diagnosis.chemicalOption.safetyWarning}
                  </p>
                </div>
              )}

              {/* Prevention Steps */}
              {diagnosis.preventionSteps.length > 0 && (
                <div className="bg-white border border-[#DCE7DF] rounded-xl p-5 space-y-2">
                  <h3 className="text-sm font-semibold text-[#141F17]">
                    {t.keetPreventionTitle}
                  </h3>
                  <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#2C3B31]">
                    {diagnosis.preventionSteps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Mandatory Safety Disclaimer */}
              <div className="bg-[#F7FCF9] border border-[#CFE0D5] rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-[#2C3B31]">
                <ShieldAlert className="w-4 h-4 text-[#15693F] shrink-0 mt-0.5" />
                <span>{t.aiSafetyNote}</span>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
