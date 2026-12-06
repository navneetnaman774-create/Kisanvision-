import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  FileDown,
  FlaskConical,
  HelpCircle,
  IndianRupee,
  Leaf,
  Loader2,
  MessageCircle,
  MessageSquare,
  PhoneCall,
  Plus,
  RefreshCw,
  RotateCcw,
  Scissors,
  Send,
  Share2,
  ShieldAlert,
  Sprout,
  Square,
  Upload,
  Volume2,
  X,
} from "lucide-react";
import { jsPDF } from "jspdf";
import type {
  AdvisorMessage,
  CropDiagnosis,
  FarmLocation,
  SampleLeafSpecimen,
  SavedScanRecord,
  SupportedLanguage,
} from "../types/kisan";
import {
  SAMPLE_LEAF_SPECIMENS,
  SAMPLE_OFFLINE_DIAGNOSES,
  getFallbackDiagnosisForCrop,
} from "../data/samples";
import {
  SOIL_LABELS,
  getKvkForLocation,
  getLocationLabel,
  getRegionalCropsForState,
} from "../data/indiaLocations";
import { getAllPlantOptions } from "../data/plantCatalog";
import {
  TRANSLATIONS,
  formatNum,
  getSpeechLocale,
  translateProblemType,
  translateSeverity,
} from "../i18n/translations";
import type { OpenMeteoWeatherBundle } from "../lib/climateEngine";
import {
  computeImageHash,
  createCompressedThumbnail,
  fileToBase64,
  getCachedDiagnosis,
  saveCachedDiagnosis,
  useVoicePlayback,
} from "../lib/media";
import { callProtectedApi } from "../lib/apiClient";

interface UploadedPhoto {
  id: string;
  previewUrl: string;
  base64: string;
  hash: string;
  mimeType: string;
}

interface CropDoctorViewProps {
  language: SupportedLanguage;
  location: FarmLocation;
  liveWeather: OpenMeteoWeatherBundle | null;
  soilKey: string;
  soilHealthSummary?: string;
  acreage: number;
  onAcreageChange: (val: number) => void;
  isOffline: boolean;
  onSaveScan: (record: SavedScanRecord) => void;
  onAskAdvisor: (contextText: string) => void;
  resetSignal: number;
  lastSavedScan: SavedScanRecord | null;
}

type DiagnosisOrigin = "live" | "cache" | "sample" | "fallback" | null;

const MAX_PHOTOS = 3;
const SCAN_COOLDOWN_SECONDS = 5;
const ERROR_RETRY_SECONDS = 30;

function severityBadgeStyle(severity: CropDiagnosis["severity"]): string {
  switch (severity) {
    case "Healthy":
      return "text-[#15693F] bg-[#EAF7EF] border-[#BFE0CB]";
    case "Low":
      return "text-[#1D6B4A] bg-[#F1FAF4] border-[#C6DFD1]";
    case "Moderate":
      return "text-[#92400E] bg-[#FFFBEB] border-[#F3D8A8]";
    case "High":
      return "text-[#991B1B] bg-[#FEF2F2] border-[#FCA5A5]";
  }
}

function pdfSafeAscii(text: string, fallback: string): string {
  const cleaned = text.replace(/[^\x20-\x7E]/g, " ").replace(/\s+/g, " ").trim();
  return cleaned.length >= 2 ? cleaned : fallback;
}

function buildRescanDueIso(days: number): string {
  const safeDays = Number.isFinite(days) && days > 0 ? days : 7;
  return new Date(Date.now() + safeDays * 24 * 60 * 60 * 1000).toISOString();
}

export function CropDoctorView({
  language,
  location,
  liveWeather,
  soilKey,
  soilHealthSummary,
  acreage,
  onAcreageChange,
  isOffline,
  onSaveScan,
  onAskAdvisor,
  resetSignal,
  lastSavedScan,
}: CropDoctorViewProps) {
  const t = TRANSLATIONS[language];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const inFlightRef = useRef<boolean>(false);

  const locationDisplay = getLocationLabel(location, language);
  const kvkInfo = getKvkForLocation(location, language);
  const regionalCrops = getRegionalCropsForState(location.stateCode, language);
  const allPlantOptions = useMemo(() => {
    const base = getAllPlantOptions(language);
    const seen = new Set(base.map((p) => p.label.toLowerCase()));
    const merged = [...base];
    for (const rc of regionalCrops) {
      if (!seen.has(rc.label.toLowerCase())) {
        seen.add(rc.label.toLowerCase());
        merged.unshift({ key: rc.key, label: rc.label });
      }
    }
    return merged;
  }, [language, regionalCrops]);

  const soilDisplay = useMemo(() => {
    const found = SOIL_LABELS[soilKey];
    return found ? found[language] : soilKey || "Alluvial Loam";
  }, [soilKey, language]);

  const weatherSummaryText = useMemo(() => {
    if (!liveWeather) return "";
    const cur = liveWeather.current;
    const nextRain = liveWeather.daily?.[0]?.precipProbPercent ?? 0;
    return `${Math.round(cur.tempC)}°C, Humidity ${Math.round(cur.humidityPercent)}%, Wind ${Math.round(
      cur.windKmh
    )} km/h, Rain chance ${Math.round(nextRain)}%`;
  }, [liveWeather]);

  // Multi-photo state (up to 3 photos per scan: leaf + fruit + whole plant)
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [cropHint, setCropHint] = useState<string>("");
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(null);

  const [loading, setLoading] = useState<boolean>(false);
  const [translating, setTranslating] = useState<boolean>(false);
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(0);

  const [busyFallbackActive, setBusyFallbackActive] = useState<boolean>(false);
  const [retryCountdown, setRetryCountdown] = useState<number>(0);
  const [simpleError, setSimpleError] = useState<string | null>(null);
  const [resultOrigin, setResultOrigin] = useState<DiagnosisOrigin>(null);

  // Per-language cache of active diagnosis for instant re-translation without re-scanning
  const [diagnosisCache, setDiagnosisCache] = useState<
    Partial<Record<SupportedLanguage, CropDiagnosis>>
  >({});
  const [sourceLang, setSourceLang] = useState<SupportedLanguage>(language);

  // Plant correction UI state
  const [editingPlant, setEditingPlant] = useState<boolean>(false);
  const [plantCorrectionInput, setPlantCorrectionInput] = useState<string>("");

  // Inline follow-up chat ("Ask more about this problem")
  const [followupMessages, setFollowupMessages] = useState<AdvisorMessage[]>([]);
  const [followupInput, setFollowupInput] = useState<string>("");
  const [followupLoading, setFollowupLoading] = useState<boolean>(false);
  const [followupError, setFollowupError] = useState<string | null>(null);

  const [savedNotice, setSavedNotice] = useState<boolean>(false);
  const [copiedWhatsapp, setCopiedWhatsapp] = useState<boolean>(false);
  const [showHelpline, setShowHelpline] = useState<boolean>(false);
  const [brokenSamples, setBrokenSamples] = useState<Record<string, boolean>>({});

  const voice = useVoicePlayback();

  const activeDiagnosis =
    diagnosisCache[language] ?? diagnosisCache[sourceLang] ?? null;

  const combinedHash = useMemo(
    () => (photos.length > 0 ? photos.map((p) => p.hash).join("_") : null),
    [photos]
  );

  // 5-second post-scan cooldown countdown
  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  // 30-second retry countdown timer on API busy/error fallback
  useEffect(() => {
    if (retryCountdown <= 0) return;
    const timer = window.setInterval(() => {
      setRetryCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retryCountdown]);

  // Reset cleanly on external resetSignal
  const firstMountRef = useRef(true);
  useEffect(() => {
    if (firstMountRef.current) {
      firstMountRef.current = false;
      return;
    }
    voice.stop();
    setPhotos([]);
    setCropHint("");
    setSelectedSampleId(null);
    setDiagnosisCache({});
    setSimpleError(null);
    setBusyFallbackActive(false);
    setRetryCountdown(0);
    setResultOrigin(null);
    setSavedNotice(false);
    setShowHelpline(false);
    setEditingPlant(false);
    setFollowupMessages([]);
    setFollowupInput("");
    setFollowupError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal]);

  // Auto re-translate existing diagnosis when language changes (debounced 1s, cached)
  useEffect(() => {
    const baseDiag = diagnosisCache[sourceLang];
    if (!baseDiag || diagnosisCache[language]) return;

    if (combinedHash) {
      const localCached = getCachedDiagnosis(combinedHash, cropHint, language);
      if (localCached) {
        setDiagnosisCache((prev) => ({ ...prev, [language]: localCached }));
        return;
      }
    }

    if (isOffline) return;

    let cancelled = false;
    voice.stop();

    const timer = window.setTimeout(() => {
      if (cancelled) return;
      setTranslating(true);
      callProtectedApi<{ translated?: CropDiagnosis }>("/api/translate-content", {
        method: "POST",
        isAiEndpoint: true,
        body: {
          type: "diagnosis",
          payload: baseDiag,
          targetLanguage: language,
        },
      })
        .then((data) => {
          if (!cancelled && data.translated && data.translated.conditionName) {
            setDiagnosisCache((prev) => ({
              ...prev,
              [language]: data.translated,
            }));
            if (combinedHash) {
              saveCachedDiagnosis(combinedHash, cropHint, language, data.translated);
            }
          }
        })
        .catch(() => {
          // Keep visible diagnosis safely on transient failure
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
  }, [language, sourceLang]);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setSimpleError(null);
    setBusyFallbackActive(false);
    setRetryCountdown(0);
    setSavedNotice(false);
    setEditingPlant(false);

    // If a sample was active before, replace it cleanly with real user photos
    const existingReal = selectedSampleId ? [] : photos;
    const slotsLeft = MAX_PHOTOS - existingReal.length;
    if (slotsLeft <= 0) {
      e.target.value = "";
      return;
    }

    const toProcess = files.slice(0, slotsLeft);
    setSelectedSampleId(null);
    setDiagnosisCache({});
    setResultOrigin(null);
    setFollowupMessages([]);
    setFollowupError(null);

    try {
      const encodedList: UploadedPhoto[] = [];
      for (const file of toProcess) {
        const encoded = await fileToBase64(file);
        const hash = await computeImageHash(encoded.base64);
        encodedList.push({
          id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          previewUrl: encoded.previewUrl,
          base64: encoded.base64,
          hash,
          mimeType: encoded.mimeType,
        });
      }
      setPhotos([...existingReal, ...encodedList].slice(0, MAX_PHOTOS));
    } catch (err) {
      setSimpleError(err instanceof Error ? err.message : t.offlineScanError);
    } finally {
      e.target.value = "";
    }
  }

  function handleRemovePhoto(id: string) {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
    setDiagnosisCache({});
    setResultOrigin(null);
    setSavedNotice(false);
    setFollowupMessages([]);
  }

  function applyOfflineFallback(hint: string) {
    setBusyFallbackActive(true);
    setRetryCountdown(ERROR_RETRY_SECONDS);
    setResultOrigin("fallback");

    const normalizedHint = hint.trim().toLowerCase();
    const matchesKnownSample =
      normalizedHint.includes("tomato") ||
      normalizedHint.includes("tamatar") ||
      normalizedHint.includes("टमाटर") ||
      normalizedHint.includes("wheat") ||
      normalizedHint.includes("gehu") ||
      normalizedHint.includes("गेहूँ") ||
      normalizedHint.includes("गेहूं") ||
      normalizedHint.includes("paddy") ||
      normalizedHint.includes("rice") ||
      normalizedHint.includes("dhaan") ||
      normalizedHint.includes("dhan") ||
      normalizedHint.includes("धान") ||
      normalizedHint.includes("cotton") ||
      normalizedHint.includes("kapas") ||
      normalizedHint.includes("कपास");

    if (matchesKnownSample) {
      const fb = getFallbackDiagnosisForCrop(hint, language);
      const allLangs = SAMPLE_OFFLINE_DIAGNOSES[fb.sampleId];
      setSourceLang(language);
      setDiagnosisCache({
        en: allLangs.en,
        hi: allLangs.hi,
        hinglish: allLangs.hinglish,
      });
      return;
    }

    if (lastSavedScan) {
      setSourceLang(lastSavedScan.language);
      setDiagnosisCache({
        [lastSavedScan.language]: lastSavedScan.diagnosis,
      });
      return;
    }

    const fallbackCrop = regionalCrops[0]?.label || hint;
    const fb = getFallbackDiagnosisForCrop(fallbackCrop, language);
    const allLangs = SAMPLE_OFFLINE_DIAGNOSES[fb.sampleId];
    setSourceLang(language);
    setDiagnosisCache({
      en: allLangs.en,
      hi: allLangs.hi,
      hinglish: allLangs.hinglish,
    });
  }

  async function runDiagnosis(
    photoList: UploadedPhoto[],
    hint: string,
    bypassCache = false
  ) {
    if (inFlightRef.current || loading || photoList.length === 0) return;

    // Built-in sample leaves work 100% offline with 0 API calls
    if (selectedSampleId && SAMPLE_OFFLINE_DIAGNOSES[selectedSampleId] && !bypassCache) {
      const sampleAllLangs = SAMPLE_OFFLINE_DIAGNOSES[selectedSampleId];
      setSourceLang(language);
      setDiagnosisCache({
        en: sampleAllLangs.en,
        hi: sampleAllLangs.hi,
        hinglish: sampleAllLangs.hinglish,
      });
      setResultOrigin("sample");
      setBusyFallbackActive(false);
      setSimpleError(null);
      setCooldownSeconds(SCAN_COOLDOWN_SECONDS);
      return;
    }

    const hashKey = photoList.map((p) => p.hash).join("_");

    if (!bypassCache) {
      const cached = getCachedDiagnosis(hashKey, hint, language);
      if (cached) {
        voice.stop();
        setSimpleError(null);
        setBusyFallbackActive(false);
        setRetryCountdown(0);
        setSourceLang(language);
        setDiagnosisCache({ [language]: cached });
        setResultOrigin("cache");
        setSavedNotice(true);
        setCooldownSeconds(SCAN_COOLDOWN_SECONDS);
        return;
      }
    }

    if (isOffline) {
      applyOfflineFallback(hint);
      return;
    }

    inFlightRef.current = true;
    setLoading(true);
    setSimpleError(null);
    setBusyFallbackActive(false);
    setRetryCountdown(0);
    setSavedNotice(false);
    setShowHelpline(false);
    setEditingPlant(false);
    setFollowupMessages([]);
    setFollowupError(null);
    voice.stop();

    try {
      const data = await callProtectedApi<{ diagnosis?: CropDiagnosis }>(
        "/api/diagnose",
        {
          method: "POST",
          isAiEndpoint: true,
          skipCooldownWait: bypassCache,
          body: {
            images: photoList.slice(0, MAX_PHOTOS).map((p) => ({
              imageBase64: p.base64,
              mimeType: p.mimeType,
            })),
            imageBase64: photoList[0].base64,
            mimeType: photoList[0].mimeType,
            language,
            cropHint: hint,
            location: locationDisplay,
            soilType: soilDisplay,
            soilHealthSummary: soilHealthSummary || "",
            weatherSummary: weatherSummaryText,
            acreage,
          },
        }
      );

      if (!data.diagnosis) {
        throw new Error("API_BUSY");
      }

      saveCachedDiagnosis(hashKey, hint, language, data.diagnosis);
      setSourceLang(language);
      setDiagnosisCache({ [language]: data.diagnosis });
      setResultOrigin("live");

      const compactThumb = await createCompressedThumbnail(photoList[0].previewUrl);
      const rescanDays = data.diagnosis.rescanAfterDays ?? 7;
      const primaryTreatment =
        data.diagnosis.organicTreatments?.[0]?.name ||
        data.diagnosis.immediateAction?.slice(0, 70) ||
        "";

      const record: SavedScanRecord = {
        id: `scan-${Date.now()}`,
        scannedAt: new Date().toISOString(),
        location: locationDisplay,
        acreage,
        language,
        imageUrl: compactThumb,
        diagnosis: data.diagnosis,
        treatmentDone: false,
        rescanDueAt: buildRescanDueIso(rescanDays),
        primaryTreatmentSummary: primaryTreatment,
      };
      onSaveScan(record);
      setSavedNotice(true);
    } catch {
      applyOfflineFallback(hint);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setCooldownSeconds(SCAN_COOLDOWN_SECONDS);
    }
  }

  function handleSelectSample(specimen: SampleLeafSpecimen) {
    if (loading) return;
    voice.stop();
    setSimpleError(null);
    setBusyFallbackActive(false);
    setRetryCountdown(0);
    setShowHelpline(false);
    setEditingPlant(false);
    setFollowupMessages([]);
    setFollowupError(null);
    setSelectedSampleId(specimen.id);

    const localizedCrop = specimen.cropLabel[language];
    setCropHint(localizedCrop);
    setPhotos([
      {
        id: `sample-${specimen.id}`,
        previewUrl: specimen.imageUrl,
        base64: `sample:${specimen.id}`,
        hash: `sample_${specimen.id}`,
        mimeType: "image/jpeg",
      },
    ]);

    const allLangs = SAMPLE_OFFLINE_DIAGNOSES[specimen.id];
    if (allLangs) {
      setSourceLang(language);
      setDiagnosisCache({
        en: allLangs.en,
        hi: allLangs.hi,
        hinglish: allLangs.hinglish,
      });
      setResultOrigin("sample");

      const diag = allLangs[language];
      const record: SavedScanRecord = {
        id: `scan-${Date.now()}`,
        scannedAt: new Date().toISOString(),
        location: locationDisplay,
        acreage,
        language,
        imageUrl: specimen.imageUrl,
        diagnosis: diag,
        treatmentDone: false,
        rescanDueAt: buildRescanDueIso(diag.rescanAfterDays ?? 7),
        primaryTreatmentSummary: diag.organicTreatments?.[0]?.name || "",
      };
      onSaveScan(record);
      setSavedNotice(true);
    }
  }

  function handleClear() {
    voice.stop();
    setPhotos([]);
    setCropHint("");
    setSelectedSampleId(null);
    setDiagnosisCache({});
    setSimpleError(null);
    setBusyFallbackActive(false);
    setRetryCountdown(0);
    setResultOrigin(null);
    setSavedNotice(false);
    setShowHelpline(false);
    setEditingPlant(false);
    setFollowupMessages([]);
    setFollowupInput("");
    setFollowupError(null);
  }

  function handleApplyPlantCorrection(e: React.FormEvent) {
    e.preventDefault();
    const corrected = plantCorrectionInput.trim();
    if (!corrected) return;
    setCropHint(corrected);
    setEditingPlant(false);

    const hasRealPhotos =
      photos.length > 0 && !photos[0].base64.startsWith("sample:");

    if (hasRealPhotos && !isOffline) {
      void runDiagnosis(photos, corrected, true);
    } else if (activeDiagnosis) {
      // Update displayed plant name cleanly if offline or sample
      setDiagnosisCache((prev) => {
        const updated: Partial<Record<SupportedLanguage, CropDiagnosis>> = {};
        for (const key of Object.keys(prev) as SupportedLanguage[]) {
          const d = prev[key];
          if (d) {
            updated[key] = { ...d, cropName: corrected };
          }
        }
        return updated;
      });
    }
  }

  async function handleAskFollowup(questionText: string) {
    const cleanQ = questionText.trim();
    if (!cleanQ || followupLoading || !activeDiagnosis) return;

    const userMsg: AdvisorMessage = {
      id: `fu-u-${Date.now()}`,
      role: "user",
      text: cleanQ,
      timestamp: new Date().toISOString(),
    };
    setFollowupMessages((prev) => [...prev, userMsg]);
    setFollowupInput("");
    setFollowupError(null);

    if (isOffline) {
      setFollowupError(t.offlineAdvisorError);
      return;
    }

    setFollowupLoading(true);
    try {
      const diagSummary = `Active Plant Diagnosis: Plant=${activeDiagnosis.cropName} (${
        activeDiagnosis.plantPartShown || "Leaf"
      }), Problem=${activeDiagnosis.conditionName} (${
        activeDiagnosis.problemType || "Disease"
      }, ${activeDiagnosis.severity}, ${activeDiagnosis.confidencePercent}% sure). Cause=${
        activeDiagnosis.whyItHappened || ""
      }. Immediate Action=${activeDiagnosis.immediateAction}. Organic Treatment=${
        activeDiagnosis.organicTreatments?.[0]?.name || ""
      } (${activeDiagnosis.organicTreatments?.[0]?.dosage || ""}).`;

      const historyPayload = [...followupMessages.slice(-4), userMsg].map((m) => ({
        role: m.role,
        text: m.text,
      }));

      const data = await callProtectedApi<{ reply?: string }>("/api/advisor-chat", {
        method: "POST",
        isAiEndpoint: true,
        body: {
          messages: historyPayload,
          language,
          fieldContext: diagSummary,
          locationContext: {
            locationLabel: locationDisplay,
            district: location.district,
            stateName: location.stateName,
            village: location.village,
            latitude: location.latitude,
            longitude: location.longitude,
            crop: activeDiagnosis.cropName,
            soil: soilDisplay,
            acreage,
            weatherSummary: weatherSummaryText,
          },
        },
      });

      const replyText = (data.reply || "").trim();
      if (!replyText) {
        throw new Error("EMPTY_REPLY");
      }

      const botMsg: AdvisorMessage = {
        id: `fu-m-${Date.now()}`,
        role: "model",
        text: replyText,
        timestamp: new Date().toISOString(),
      };
      setFollowupMessages((prev) => [...prev, botMsg]);
    } catch {
      setFollowupError(t.advisorBusyFallback);
    } finally {
      setFollowupLoading(false);
    }
  }

  function buildWhatsAppText(d: CropDiagnosis): string {
    const firstTreat = d.organicTreatments?.[0];
    const lines = [
      `*${t.brandName} (${locationDisplay})*`,
      `${t.plantIdentifiedLabel}: ${d.cropName}${
        d.plantPartShown ? ` (${d.plantPartShown})` : ""
      }`,
      `${d.conditionName} — ${translateSeverity(d.severity, language)} (${
        d.confidencePercent
      }% ${t.sureWord})`,
      d.whyItHappened ? `${t.whyItHappenedTitle}: ${d.whyItHappened.slice(0, 140)}` : "",
      `${t.immediateStepTitle}: ${d.immediateAction}`,
      firstTreat
        ? `${t.organicTreatmentTitle}: ${firstTreat.name} (${firstTreat.dosage}, ~₹${firstTreat.estimatedCostInr}${t.perAcreSuffix})`
        : "",
      `${t.helplineShort}: 1800-180-1551 · ${t.safetyDisclaimerText}`,
    ].filter(Boolean);
    return lines.join("\n");
  }

  async function copyWhatsAppMessage(d: CropDiagnosis) {
    try {
      await navigator.clipboard.writeText(buildWhatsAppText(d));
      setCopiedWhatsapp(true);
      setTimeout(() => setCopiedWhatsapp(false), 2500);
    } catch {
      // Clipboard restricted
    }
  }

  function downloadDiagnosisPdf(d: CropDiagnosis) {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const margin = 42;
    const maxWidth = 510;
    let y = 48;

    const addWrapped = (
      label: string,
      body: string,
      fontSize = 10,
      boldLabel = true
    ) => {
      if (y > 750) {
        doc.addPage();
        y = 48;
      }
      if (label) {
        doc.setFont("helvetica", boldLabel ? "bold" : "normal");
        doc.setFontSize(fontSize);
        doc.setTextColor(21, 105, 63);
        doc.text(pdfSafeAscii(label, label), margin, y);
        y += 14;
      }
      doc.setFont("helvetica", "normal");
      doc.setFontSize(fontSize);
      doc.setTextColor(20, 31, 23);
      const safeBody = pdfSafeAscii(body, d.scientificName || "See in-app localized report");
      const lines = doc.splitTextToSize(safeBody, maxWidth) as string[];
      for (const ln of lines) {
        if (y > 770) {
          doc.addPage();
          y = 48;
        }
        doc.text(ln, margin, y);
        y += 13;
      }
      y += 6;
    };

    doc.setFont("helvetica", "bold");
    doc.setFontSize(17);
    doc.setTextColor(21, 105, 63);
    doc.text("KisanVision - Crop Doctor Diagnosis Report", margin, y);
    y += 18;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(74, 90, 79);
    doc.text(
      `Location: ${pdfSafeAscii(locationDisplay, `${location.district}, ${location.stateName}`)} | Farm: ${acreage} acres | Date: ${new Date().toLocaleDateString("en-IN")}`,
      margin,
      y
    );
    y += 20;

    // Summary Box
    doc.setDrawColor(212, 235, 217);
    doc.setFillColor(242, 250, 245);
    doc.roundedRect(margin, y, maxWidth, 64, 6, 6, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(20, 31, 23);
    doc.text(
      `Plant: ${pdfSafeAscii(d.cropName, "Crop")} (${pdfSafeAscii(d.plantPartShown || "Leaf", "Leaf")})`,
      margin + 14,
      y + 22
    );
    doc.text(
      `Problem: ${pdfSafeAscii(d.conditionName, d.scientificName || "Condition")} [${d.problemType || "Disease"}]`,
      margin + 14,
      y + 40
    );
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(
      `Status: ${d.severity} | Confidence: ${d.confidencePercent}% | Re-scan after: ${d.rescanAfterDays ?? 7} days`,
      margin + 14,
      y + 56
    );
    y += 82;

    if (d.whyItHappened) {
      addWrapped("Why It Happened:", d.whyItHappened);
    }
    if (d.spreadAndRisk) {
      addWrapped("Spread & Risk If Ignored:", d.spreadAndRisk);
    }
    addWrapped("Immediate Action Today:", d.immediateAction);

    if (d.organicTreatments?.length) {
      const treatText = d.organicTreatments
        .map(
          (item, i) =>
            `${i + 1}. ${pdfSafeAscii(item.name, "Organic Cure")} | Dose: ${pdfSafeAscii(
              item.dosage,
              "Standard"
            )} | Cost: INR ${item.estimatedCostInr}/acre | ${pdfSafeAscii(
              item.preparation,
              ""
            )}`
        )
        .join("\n");
      addWrapped("Organic Treatment Plan:", treatText);
    }

    if (d.chemicalOption?.needed) {
      addWrapped(
        "Chemical Backup (Severe Cases Only):",
        `${pdfSafeAscii(d.chemicalOption.medicineName, "KVK Recommended")} | Dose: ${pdfSafeAscii(
          d.chemicalOption.dosage,
          ""
        )} | Pre-harvest wait: ${pdfSafeAscii(
          d.chemicalOption.preHarvestSafetyGap,
          ""
        )} | SAFETY: ${pdfSafeAscii(d.chemicalOption.safetyWarning, "Confirm with KVK and wear PPE.")}`
      );
    }

    if (d.nutrientCorrection) {
      addWrapped("Nutrient Correction:", d.nutrientCorrection);
    }
    addWrapped("Irrigation Guidance:", d.irrigationGuidance);
    if (d.pruningAndSanitation) {
      addWrapped("Pruning & Sanitation:", d.pruningAndSanitation);
    }
    if (d.recoveryTimeline) {
      addWrapped("Recovery Timeline:", d.recoveryTimeline);
    }

    addWrapped(
      "Helpline & Safety Disclaimer:",
      "Kisan Call Center (24x7 Toll-Free): 1800-180-1551. AI advisory only — for serious cases, confirm with your nearest KVK or agricultural expert."
    );

    const slug = pdfSafeAscii(d.cropName, "plant")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 24);
    doc.save(`kisanvision-${slug || "crop"}-report-${new Date().toISOString().slice(0, 10)}.pdf`);
  }

  const isBlurryOrUnclear =
    activeDiagnosis !== null &&
    (activeDiagnosis.isPhotoClear === false ||
      activeDiagnosis.problemType === "Unclear" ||
      activeDiagnosis.confidencePercent < 60);

  const isSeriousCase =
    activeDiagnosis !== null &&
    (activeDiagnosis.severity === "High" || activeDiagnosis.severity === "Moderate");

  const showChemicalCard =
    activeDiagnosis !== null &&
    !activeDiagnosis.isHealthy &&
    activeDiagnosis.severity === "High" &&
    Boolean(activeDiagnosis.chemicalOption?.needed);

  const impact = activeDiagnosis?.sustainabilityImpact;
  const totalWaterSaved = impact
    ? Math.round(impact.waterSavedLitersPerAcre * acreage)
    : 0;
  const totalPesticideAvoided = impact
    ? Math.round(impact.chemicalPesticideAvoidedGramsPerAcre * acreage)
    : 0;
  const totalIncomeProtected = impact
    ? Math.round(impact.estimatedIncomeProtectedInrPerAcre * acreage)
    : 0;
  const totalCo2Avoided = impact
    ? Math.round(impact.co2eAvoidedKgPerAcre * acreage)
    : 0;

  const estimatedCostPerAcre = useMemo(() => {
    if (!activeDiagnosis) return 0;
    if (
      typeof activeDiagnosis.estimatedTotalCostInr === "number" &&
      activeDiagnosis.estimatedTotalCostInr > 0
    ) {
      return activeDiagnosis.estimatedTotalCostInr;
    }
    return (activeDiagnosis.organicTreatments ?? []).reduce(
      (sum, item) => sum + (item.estimatedCostInr || 0),
      0
    );
  }, [activeDiagnosis]);

  const totalEstimatedCost = Math.round(estimatedCostPerAcre * acreage);

  const canRetryLivePhoto =
    photos.length > 0 && !photos[0].base64.startsWith("sample:");

  const activePhotoTips =
    activeDiagnosis?.photoTips && activeDiagnosis.photoTips.length > 0
      ? activeDiagnosis.photoTips
      : t.defaultPhotoTips;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1.5 min-w-0">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#141F17] [text-wrap:balance]">
          {t.doctorHeading}
        </h1>
        <p className="text-sm sm:text-[15px] text-[#4A5A4F] max-w-3xl">
          {t.anyPlantHint}
        </p>
      </div>

      {/* Built-in Sample Leaf Thumbnails at the TOP (Instant offline demo — 0 API calls) */}
      <section className="bg-white border border-[#DCE7DF] rounded-xl p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <h2 className="text-base font-semibold text-[#141F17]">
            {t.quickDemoTitle}
          </h2>
          <span className="text-xs text-[#4A5A4F]">{t.quickDemoHint}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {SAMPLE_LEAF_SPECIMENS.map((sample) => {
            const isSelected = selectedSampleId === sample.id;
            return (
              <button
                key={sample.id}
                type="button"
                disabled={loading}
                onClick={() => handleSelectSample(sample)}
                className={`group text-left rounded-xl border-2 overflow-hidden transition-colors cursor-pointer disabled:opacity-60 ${
                  isSelected
                    ? "border-[#15693F] bg-[#F1FAF4]"
                    : "border-[#E3ECE5] bg-white hover:border-[#8BC0A0] hover:bg-[#F7FCF9]"
                }`}
              >
                <div className="aspect-[16/10] w-full bg-[#EFF7F1] overflow-hidden">
                  {brokenSamples[sample.id] ? (
                    <div className="w-full h-full flex items-center justify-center text-[#15693F]">
                      <Sprout className="w-7 h-7" />
                    </div>
                  ) : (
                    <img
                      src={sample.imageUrl}
                      alt={`${sample.cropLabel[language]}: ${sample.fieldNote[language]}`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenSamples((prev) => ({
                          ...prev,
                          [sample.id]: true,
                        }))
                      }
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                    />
                  )}
                </div>
                <div className="px-3 py-2.5">
                  <p className="text-sm font-semibold text-[#141F17] truncate">
                    {sample.cropLabel[language]}
                  </p>
                  <p className="text-xs text-[#4A5A4F] truncate">
                    {sample.fieldNote[language]}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Friendly Busy Fallback Banner with 30s Countdown + Retry Button */}
      {busyFallbackActive && (
        <section
          role="alert"
          className="bg-[#FFFBEB] border border-[#F59E0B] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#92400E]">
                {t.serverBusyFallback}
              </p>
              {retryCountdown > 0 && (
                <p className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold tabular-nums text-[#B45309]">
                  <Clock className="w-3.5 h-3.5" />
                  {t.tryAgainInPrefix} {retryCountdown}s
                </p>
              )}
            </div>
          </div>

          {canRetryLivePhoto && (
            <button
              type="button"
              disabled={loading || retryCountdown > 0}
              onClick={() => runDiagnosis(photos, cropHint, true)}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#B45309] rounded-xl hover:bg-[#92400E] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              {retryCountdown > 0
                ? `${t.retryBtn} (${retryCountdown}s)`
                : t.retryBtn}
            </button>
          )}
        </section>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Multi-Photo Upload & Take Photo Box (Up to 3 Photos) */}
        <section className="lg:col-span-5 bg-white border border-[#DCE7DF] rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#141F17]">
                {t.yourLeafPhotoTitle}
              </h2>
              <p className="text-xs text-[#4A5A4F] mt-0.5">{t.multiPhotoHint}</p>
            </div>
            {photos.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A5A4F] hover:text-[#141F17] cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t.resetLabel}
              </button>
            )}
          </div>

          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileSelect}
            className="hidden"
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileSelect}
            className="hidden"
          />

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={loading || (!selectedSampleId && photos.length >= MAX_PHOTOS)}
              onClick={() => cameraInputRef.current?.click()}
              className="min-h-[52px] inline-flex items-center justify-center gap-2.5 px-4 py-3 text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Camera className="w-5 h-5" />
              {t.takePhotoBtn}
            </button>
            <button
              type="button"
              disabled={loading || (!selectedSampleId && photos.length >= MAX_PHOTOS)}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[52px] inline-flex items-center justify-center gap-2.5 px-4 py-3 text-sm font-semibold text-[#141F17] bg-[#F1FAF4] border border-[#C6DFD1] rounded-xl hover:bg-[#E4F4EA] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-5 h-5 text-[#15693F]" />
              {t.uploadBtn}
            </button>
          </div>

          {/* Photo Preview Area (1 to 3 Photos cleanly arranged) */}
          {photos.length > 0 ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#4A5A4F]">
                <span className="font-semibold text-[#15693F] font-mono tabular-nums">
                  {t.photoCountPrefix}: {photos.length}/{MAX_PHOTOS}
                </span>
                {!selectedSampleId && photos.length < MAX_PHOTOS && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 font-semibold text-[#15693F] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {t.addAnotherPhotoBtn}
                  </button>
                )}
              </div>

              <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#F4FBF6] border border-[#D4E7DA] relative">
                <img
                  src={photos[0].previewUrl}
                  alt={t.yourLeafPhotoTitle}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                {!selectedSampleId && (
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(photos[0].id)}
                    aria-label={t.removePhotoLabel}
                    className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/95 text-[#141F17] border border-[#DCE7DF] hover:bg-[#FEF2F2] hover:text-[#B91C1C] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {(!selectedSampleId || photos.length > 1) && (
                <div className="grid grid-cols-3 gap-2">
                  {photos.map((ph, index) => (
                    <div
                      key={ph.id}
                      className="relative aspect-[4/3] rounded-lg overflow-hidden bg-[#F4FBF6] border border-[#CFE0D5]"
                    >
                      <img
                        src={ph.previewUrl}
                        alt={`${t.photoCountPrefix} ${index + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      {!selectedSampleId && (
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(ph.id)}
                          aria-label={t.removePhotoLabel}
                          className="absolute top-1 right-1 p-1 rounded bg-white/95 text-[#141F17] hover:text-[#B91C1C] cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                  {!selectedSampleId && photos.length < MAX_PHOTOS && (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="aspect-[4/3] rounded-lg border border-dashed border-[#A7D0B7] bg-[#F7FCF9] hover:bg-[#EBF7EF] flex flex-col items-center justify-center gap-1 text-[#15693F] cursor-pointer transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span className="text-[11px] font-semibold">
                        {t.addAnotherPhotoBtn}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-5 px-4 rounded-xl bg-[#F4FBF6] border border-dashed border-[#A7D0B7] hover:bg-[#EBF7EF] transition-colors text-center cursor-pointer"
            >
              <p className="text-sm font-medium text-[#15693F]">
                {t.dropzoneTitle}
              </p>
              <p className="text-xs text-[#4A5A4F] mt-0.5">{t.dropzoneHint}</p>
            </button>
          )}

          {/* Optional Plant Hint (full Indian plant catalog) & Farm Size */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#EBF2ED]">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[#4A5A4F]">
                {t.cropOptionalLabel}
              </span>
              <input
                type="text"
                list="all-india-plant-suggestions"
                value={cropHint}
                onChange={(e) => setCropHint(e.target.value)}
                placeholder={t.cropPlaceholder}
                className="px-3 py-2.5 text-sm bg-white border border-[#CFE0D5] rounded-lg text-[#141F17] placeholder:text-[#849689] focus:outline-none focus:ring-2 focus:ring-[#15693F]/25 focus:border-[#15693F]"
              />
              <datalist id="all-india-plant-suggestions">
                {allPlantOptions.map((c) => (
                  <option key={c.key} value={c.label} />
                ))}
              </datalist>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[#4A5A4F]">
                {t.farmSizeLabel}
              </span>
              <input
                type="number"
                min={0.5}
                max={200}
                step={0.5}
                value={acreage}
                onChange={(e) =>
                  onAcreageChange(Math.max(0.5, Number(e.target.value) || 1))
                }
                className="px-3 py-2.5 text-sm font-mono tabular-nums bg-white border border-[#CFE0D5] rounded-lg text-[#141F17] focus:outline-none focus:ring-2 focus:ring-[#15693F]/25 focus:border-[#15693F]"
              />
            </label>
          </div>

          {/* Live Location + Weather Context Note */}
          <div className="text-xs text-[#3F5346] bg-[#F7FCF9] border border-[#DCE7DF] rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-1">
            <span>
              {t.liveContextSendingNote}{" "}
              <strong className="text-[#141F17]">{locationDisplay}</strong>
            </span>
            {liveWeather && (
              <span className="font-mono tabular-nums text-[#15693F] font-semibold">
                {Math.round(liveWeather.current.tempC)}°C ·{" "}
                {Math.round(liveWeather.current.humidityPercent)}%
              </span>
            )}
          </div>

          {/* Scan Button — disabled while running AND during 5-second cooldown */}
          <button
            type="button"
            disabled={photos.length === 0 || loading || cooldownSeconds > 0}
            onClick={() => runDiagnosis(photos, cropHint)}
            className="w-full min-h-[50px] inline-flex items-center justify-center gap-2.5 px-5 py-3 text-base font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                {t.analyzingBtn}
              </>
            ) : cooldownSeconds > 0 ? (
              <>
                <Clock className="w-5 h-5" />
                <span className="font-mono tabular-nums">
                  {t.scanCooldownPrefix} {cooldownSeconds}s...
                </span>
              </>
            ) : (
              <>
                <Sprout className="w-5 h-5" />
                {t.scanLeafBtn}
              </>
            )}
          </button>

          {simpleError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
            >
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{simpleError}</span>
            </div>
          )}
        </section>

        {/* Right: Structured Diagnosis Report Cards + Inline Follow-Up */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {loading ? (
            <section className="bg-white border border-[#DCE7DF] rounded-xl p-6 space-y-5 animate-pulse">
              <div className="space-y-2">
                <div className="h-4 w-48 bg-[#E6F2EA] rounded" />
                <div className="h-8 w-72 bg-[#DCF0E3] rounded" />
              </div>
              <div className="h-24 w-full bg-[#F2FAF5] rounded-xl" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-14 bg-[#F2FAF5] rounded-lg" />
                ))}
              </div>
            </section>
          ) : !activeDiagnosis ? (
            <section className="bg-white border border-[#DCE7DF] rounded-xl p-6 sm:p-7 space-y-6">
              <div className="p-5 rounded-xl bg-[#F2FAF5] border border-[#D4EBD9]">
                <h2 className="text-lg font-semibold text-[#141F17]">
                  {t.readyTitle}
                </h2>
                <p className="text-sm text-[#3F5346] mt-1.5 leading-relaxed">
                  {t.readyDesc}
                </p>
              </div>

              {lastSavedScan && (
                <div className="pt-4 border-t border-[#EBF2ED] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={lastSavedScan.imageUrl}
                      alt={lastSavedScan.diagnosis.cropName}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-lg object-cover bg-[#F2FAF5] border border-[#DCE7DF] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#15693F]">
                        {t.lastSavedScan} ({lastSavedScan.location})
                      </p>
                      <p className="text-sm font-semibold text-[#141F17] truncate">
                        {lastSavedScan.diagnosis.conditionName}
                      </p>
                      <p className="text-xs text-[#4A5A4F]">
                        {lastSavedScan.diagnosis.cropName} ·{" "}
                        <span className="font-mono tabular-nums">
                          {lastSavedScan.diagnosis.confidencePercent}% {t.sureWord}
                        </span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotos([
                        {
                          id: `saved-${lastSavedScan.id}`,
                          previewUrl: lastSavedScan.imageUrl,
                          base64: `sample:saved-${lastSavedScan.id}`,
                          hash: `saved_${lastSavedScan.id}`,
                          mimeType: "image/jpeg",
                        },
                      ]);
                      setSourceLang(lastSavedScan.language);
                      setDiagnosisCache({
                        [lastSavedScan.language]: lastSavedScan.diagnosis,
                      });
                      onAcreageChange(lastSavedScan.acreage);
                      setResultOrigin("cache");
                    }}
                    className="min-h-[44px] px-4 py-2 text-sm font-semibold text-[#15693F] bg-[#F1FAF4] border border-[#C6DFD1] rounded-xl hover:bg-[#E4F4EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t.openSavedReport}
                  </button>
                </div>
              )}

              <div className="pt-4 border-t border-[#EBF2ED] flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm text-[#3F5346]">
                  <span className="font-semibold text-[#141F17]">
                    {t.helplineShort}:
                  </span>{" "}
                  <span className="font-mono tabular-nums font-semibold text-[#15693F]">
                    1800-180-1551
                  </span>{" "}
                  · {kvkInfo.centerName}
                </div>
                <button
                  type="button"
                  onClick={() => setShowHelpline((v) => !v)}
                  className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-sm font-semibold text-[#141F17] bg-[#F7FCF9] border border-[#CFE0D5] rounded-xl hover:bg-[#EBF7EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <PhoneCall className="w-4 h-4 text-[#15693F]" />
                  {t.helplineInfoBtn}
                </button>
              </div>
            </section>
          ) : (
            <>
              {/* Card 1: Plant Identity + Diagnosis Summary + Action Bar */}
              <section className="bg-white border border-[#DCE7DF] rounded-xl p-5 sm:p-6 space-y-5">
                {translating && (
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#15693F] bg-[#F2FAF5] border border-[#D4EBD9] rounded-lg px-3 py-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{t.translatingReport}</span>
                  </div>
                )}

                {resultOrigin === "sample" && (
                  <div className="text-xs font-medium text-[#15693F] bg-[#F2FAF5] border border-[#D4EBD9] rounded-lg px-3 py-2">
                    {t.offlineSampleNote}
                  </div>
                )}
                {resultOrigin === "cache" && (
                  <div className="text-xs font-medium text-[#15693F] bg-[#F2FAF5] border border-[#D4EBD9] rounded-lg px-3 py-2">
                    {t.cachedResultNote}
                  </div>
                )}
                {resultOrigin === "fallback" && (
                  <div className="text-xs font-medium text-[#92400E] bg-[#FFFBEB] border border-[#F3D8A8] rounded-lg px-3 py-2">
                    {t.fallbackSavedNote}
                  </div>
                )}

                {/* Blurry / Unclear / Non-Plant Warning + Photo Tips */}
                {isBlurryOrUnclear && (
                  <div
                    role="alert"
                    className="p-4 rounded-xl bg-[#FFFBEB] border border-[#F59E0B] space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-semibold text-[#92400E]">
                            {t.blurryWarning}
                          </p>
                          {activeDiagnosis.imageQualityNote && (
                            <p className="text-xs text-[#92400E]/90 mt-0.5">
                              {activeDiagnosis.imageQualityNote}
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => cameraInputRef.current?.click()}
                        className="min-h-[42px] px-4 py-2 text-xs font-semibold text-white bg-[#B45309] rounded-lg hover:bg-[#92400E] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {t.retakePhotoBtn}
                      </button>
                    </div>
                    <div className="pt-2 border-t border-[#F3D8A8]">
                      <p className="text-xs font-semibold text-[#92400E]">
                        {t.photoTipsTitle}:
                      </p>
                      <ul className="mt-1 space-y-1 text-xs text-[#92400E]/95">
                        {activePhotoTips.map((tip, i) => (
                          <li key={i}>· {tip}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* Plant Identified Bar + User Plant Correction */}
                <div className="p-3.5 rounded-xl bg-[#F7FCF9] border border-[#DCE7DF] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm">
                      <span className="inline-flex items-center gap-1.5 text-[#4A5A4F]">
                        <Leaf className="w-4 h-4 text-[#15693F]" />
                        {t.plantIdentifiedLabel}:
                      </span>
                      <strong className="text-[#141F17]">
                        {activeDiagnosis.cropName}
                      </strong>
                      {typeof activeDiagnosis.plantConfidencePercent === "number" && (
                        <span className="font-mono text-xs tabular-nums text-[#15693F] font-semibold">
                          ({activeDiagnosis.plantConfidencePercent}% {t.sureWord})
                        </span>
                      )}
                      {activeDiagnosis.plantPartShown && (
                        <span className="text-xs text-[#4A5A4F]">
                          · {t.plantPartLabel}:{" "}
                          <strong className="text-[#141F17]">
                            {activeDiagnosis.plantPartShown}
                          </strong>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setPlantCorrectionInput(activeDiagnosis.cropName);
                        setEditingPlant((v) => !v);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#15693F] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      {t.correctPlantBtn}
                    </button>
                  </div>

                  {editingPlant && (
                    <form
                      onSubmit={handleApplyPlantCorrection}
                      className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#DCE7DF]"
                    >
                      <input
                        type="text"
                        list="all-india-plant-suggestions"
                        value={plantCorrectionInput}
                        onChange={(e) => setPlantCorrectionInput(e.target.value)}
                        placeholder={t.correctPlantPlaceholder}
                        className="flex-1 px-3 py-2 text-sm bg-white border border-[#CFE0D5] rounded-lg text-[#141F17] focus:outline-none focus:ring-2 focus:ring-[#15693F]/25 focus:border-[#15693F]"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={loading || !plantCorrectionInput.trim()}
                          className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#15693F] rounded-lg hover:bg-[#115533] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                        >
                          {t.rescanWithPlantBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingPlant(false)}
                          className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-[#4A5A4F] bg-white border border-[#CFE0D5] rounded-lg hover:bg-[#F2FAF5] cursor-pointer"
                        >
                          {t.cancelLabel}
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {/* Condition Headline + Health Status + Problem Type + Confidence */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-md border font-semibold ${severityBadgeStyle(
                        activeDiagnosis.severity
                      )}`}
                    >
                      {translateSeverity(activeDiagnosis.severity, language)}
                    </span>
                    <span className="inline-flex items-center px-2.5 py-1 rounded-md border border-[#DCE7DF] bg-[#F7FCF9] font-semibold text-[#2C3B31]">
                      {translateProblemType(activeDiagnosis.problemType, language)}
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-[#15693F]">
                      {activeDiagnosis.confidencePercent}% {t.sureWord}
                    </span>
                  </div>

                  <h2 className="text-2xl font-semibold text-[#141F17] tracking-tight">
                    {activeDiagnosis.conditionName}
                  </h2>
                  {activeDiagnosis.scientificName && (
                    <p className="text-xs italic text-[#5E7064]">
                      {activeDiagnosis.scientificName}
                    </p>
                  )}
                </div>

                {/* Top 2 Alternate Possibilities */}
                {activeDiagnosis.alternatePossibilities &&
                  activeDiagnosis.alternatePossibilities.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-[#FAFCFB] border border-[#E3ECE5] space-y-1.5">
                      <p className="text-xs font-semibold text-[#3F5346]">
                        {t.alternatePossibilitiesTitle}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {activeDiagnosis.alternatePossibilities
                          .slice(0, 2)
                          .map((alt, i) => (
                            <div
                              key={i}
                              className="p-2.5 rounded-lg bg-white border border-[#E3ECE5]"
                            >
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="text-xs font-semibold text-[#141F17]">
                                  {alt.name}
                                </span>
                                <span className="text-[11px] font-mono tabular-nums font-semibold text-[#4A5A4F]">
                                  ~{alt.probabilityPercent}%
                                </span>
                              </div>
                              <p className="text-xs text-[#5E7064] mt-0.5 leading-snug">
                                {alt.note}
                              </p>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                {/* Farmer-Friendly Action Bar: Listen / Stop / Replay / WhatsApp / PDF / Copy / Helpline */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      voice.speak(
                        "diagnosis-summary",
                        activeDiagnosis.voiceSummary,
                        language,
                        getSpeechLocale(language)
                      )
                    }
                    disabled={voice.loadingKey === "diagnosis-summary"}
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {voice.loadingKey === "diagnosis-summary" ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : voice.activeKey === "diagnosis-summary" ? (
                      <Square className="w-4 h-4 fill-current" />
                    ) : (
                      <Volume2 className="w-5 h-5" />
                    )}
                    {voice.activeKey === "diagnosis-summary"
                      ? t.stopAudioBtn
                      : t.listenBtn}
                  </button>

                  {voice.hasLastSpoken && (
                    <button
                      type="button"
                      onClick={() => voice.replay()}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#15693F] bg-[#F1FAF4] border border-[#C6DFD1] rounded-xl hover:bg-[#E2F4E8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      {t.replayLastBtn}
                    </button>
                  )}

                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      buildWhatsAppText(activeDiagnosis)
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-[#15693F] bg-[#F1FAF4] border border-[#BFE0CB] rounded-xl hover:bg-[#E2F4E8] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Share2 className="w-4 h-4" />
                    {t.whatsappShareBtn}
                  </a>

                  <button
                    type="button"
                    onClick={() => downloadDiagnosisPdf(activeDiagnosis)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#141F17] bg-white border border-[#D4E2D8] rounded-xl hover:bg-[#F4FAF6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FileDown className="w-4 h-4 text-[#15693F]" />
                    {t.downloadReportPdfBtn}
                  </button>

                  <button
                    type="button"
                    onClick={() => copyWhatsAppMessage(activeDiagnosis)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#3F5346] bg-white border border-[#D4E2D8] rounded-xl hover:bg-[#F4FAF6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedWhatsapp ? (
                      <>
                        <Check className="w-4 h-4 text-[#15693F]" />
                        {t.copiedBtn}
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        {t.copyTextBtn}
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowHelpline((v) => !v)}
                    className={`min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSeriousCase
                        ? "bg-[#FEF2F2] text-[#B91C1C] border-[#FCA5A5] hover:bg-[#FEE2E2]"
                        : "bg-white text-[#141F17] border-[#D4E2D8] hover:bg-[#F4FAF6]"
                    }`}
                  >
                    <PhoneCall className="w-4 h-4" />
                    {t.helplineBtn}
                  </button>
                </div>

                {voice.error && (
                  <p className="text-xs text-[#B91C1C]">{voice.error}</p>
                )}

                {/* Healthy Plant Reassurance Banner */}
                {activeDiagnosis.isHealthy && (
                  <div className="p-4 rounded-xl bg-[#EAF7EF] border border-[#9FD0B3] flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-[#15693F] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-[#15693F]">
                        {t.healthyPlantTitle}
                      </p>
                      <p className="text-sm text-[#141F17] mt-0.5 leading-relaxed">
                        {t.healthyPlantDesc}
                      </p>
                    </div>
                  </div>
                )}
              </section>

              {/* Card 2: Symptoms Seen + WHY It Happened + How It Spreads & Risk */}
              <section className="bg-white border border-[#DCE7DF] rounded-xl p-5 sm:p-6 space-y-4">
                {activeDiagnosis.visualSymptoms?.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-[#141F17] mb-1.5">
                      {t.symptomsSeenTitle}
                    </h3>
                    <ul className="space-y-1 text-sm text-[#3F5346]">
                      {activeDiagnosis.visualSymptoms.map((sym, i) => (
                        <li key={i}>· {sym}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeDiagnosis.whyItHappened && (
                  <div className="pt-3 border-t border-[#EBF2ED]">
                    <h3 className="text-sm font-semibold text-[#141F17] flex items-center gap-1.5">
                      <HelpCircle className="w-4 h-4 text-[#15693F]" />
                      {t.whyItHappenedTitle}
                    </h3>
                    <p className="text-sm text-[#3F5346] mt-1 leading-relaxed">
                      {activeDiagnosis.whyItHappened}
                    </p>
                  </div>
                )}

                {activeDiagnosis.spreadAndRisk && (
                  <div className="pt-3 border-t border-[#EBF2ED]">
                    <h3 className="text-sm font-semibold text-[#141F17] flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-[#B45309]" />
                      {t.spreadAndRiskTitle}
                    </h3>
                    <p className="text-sm text-[#3F5346] mt-1 leading-relaxed">
                      {activeDiagnosis.spreadAndRisk}
                    </p>
                  </div>
                )}
              </section>

              {/* Card 3: HOW TO FIX (a. Immediate, b. Organic, c. Chemical ONLY if Severe, d. Nutrient & Irrigation, e. Pruning & Sanitation) */}
              <section className="bg-white border border-[#DCE7DF] rounded-xl p-5 sm:p-6 space-y-5">
                <h3 className="text-base font-semibold text-[#141F17]">
                  {t.howToFixTitle}
                </h3>

                {/* (a) Immediate Steps Today */}
                <div className="p-4 rounded-xl bg-[#F2FAF5] border border-[#D4EBD9]">
                  <p className="text-xs font-semibold text-[#15693F]">
                    {t.immediateStepTitle}
                  </p>
                  <p className="text-sm text-[#141F17] mt-1 leading-relaxed">
                    {activeDiagnosis.immediateAction}
                  </p>
                </div>

                {/* (b) Organic Treatment Plan */}
                {activeDiagnosis.organicTreatments?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-[#141F17] mb-3 flex items-center gap-1.5">
                      <Sprout className="w-4 h-4 text-[#15693F]" />
                      {t.organicTreatmentTitle}
                    </h4>
                    <div className="divide-y divide-[#EBF2ED] border border-[#EBF2ED] rounded-xl px-4">
                      {activeDiagnosis.organicTreatments.map((item, idx) => (
                        <div key={idx} className="py-3.5 space-y-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <p className="text-sm font-semibold text-[#141F17]">
                              {idx + 1}. {item.name}
                            </p>
                            <span className="text-xs font-mono tabular-nums text-[#15693F] font-semibold">
                              ₹{formatNum(item.estimatedCostInr, language)}
                              {t.perAcreSuffix} · {item.frequency}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-[#2C3B31]">
                            {t.dosePrefix}: {item.dosage}
                          </p>
                          <p className="text-sm text-[#4A5A4F] leading-relaxed">
                            {item.preparation}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* (c) Chemical Option — SHOWN ONLY IF SEVERE (needed === true & severity === High) */}
                {showChemicalCard && activeDiagnosis.chemicalOption && (
                  <div className="p-4 rounded-xl bg-[#FFFBEB] border-2 border-[#F59E0B] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-sm font-semibold text-[#92400E] flex items-center gap-1.5">
                        <FlaskConical className="w-4 h-4 text-[#B45309]" />
                        {t.chemicalOptionTitle}
                      </h4>
                      <span className="text-[11px] font-semibold text-[#991B1B] bg-[#FEF2F2] border border-[#FCA5A5] px-2 py-0.5 rounded">
                        {t.chemicalSevereBadge}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#141F17]">
                      {activeDiagnosis.chemicalOption.medicineName}
                    </p>
                    <p className="text-xs text-[#3F5346]">
                      <strong>{t.dosePrefix}:</strong>{" "}
                      {activeDiagnosis.chemicalOption.dosage}
                    </p>
                    <p className="text-xs text-[#3F5346]">
                      <strong>{t.preHarvestGapLabel}:</strong>{" "}
                      {activeDiagnosis.chemicalOption.preHarvestSafetyGap}
                    </p>
                    <p className="text-xs font-medium text-[#92400E] pt-1.5 border-t border-[#F3D8A8]">
                      <strong>{t.chemicalSafetyWarningLabel}:</strong>{" "}
                      {activeDiagnosis.chemicalOption.safetyWarning}
                    </p>
                  </div>
                )}

                {/* (d) Nutrient & Irrigation Correction */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#EBF2ED]">
                  {activeDiagnosis.nutrientCorrection && (
                    <div>
                      <h4 className="text-sm font-semibold text-[#141F17]">
                        {t.nutrientCorrectionLabel}
                      </h4>
                      <p className="text-sm text-[#4A5A4F] mt-1 leading-relaxed">
                        {activeDiagnosis.nutrientCorrection}
                      </p>
                    </div>
                  )}
                  <div>
                    <h4 className="text-sm font-semibold text-[#141F17]">
                      {t.irrigationAdviceTitle}
                    </h4>
                    <p className="text-sm text-[#4A5A4F] mt-1 leading-relaxed">
                      {activeDiagnosis.irrigationGuidance}
                    </p>
                  </div>
                </div>

                {/* (e) Pruning & Field Sanitation */}
                {activeDiagnosis.pruningAndSanitation && (
                  <div className="pt-3 border-t border-[#EBF2ED]">
                    <h4 className="text-sm font-semibold text-[#141F17] flex items-center gap-1.5">
                      <Scissors className="w-4 h-4 text-[#15693F]" />
                      {t.pruningSanitationTitle}
                    </h4>
                    <p className="text-sm text-[#4A5A4F] mt-1 leading-relaxed">
                      {activeDiagnosis.pruningAndSanitation}
                    </p>
                  </div>
                )}
              </section>

              {/* Card 4: Prevention, Recovery & Re-scan, Cost Estimate & Farm Savings */}
              <section className="bg-white border border-[#DCE7DF] rounded-xl p-5 sm:p-6 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Recovery & 7-Day Re-scan */}
                  <div className="p-4 rounded-xl bg-[#F7FCF9] border border-[#DCE7DF] space-y-1.5">
                    <h4 className="text-sm font-semibold text-[#141F17] flex items-center gap-1.5">
                      <CalendarClock className="w-4 h-4 text-[#15693F]" />
                      {t.recoveryAndRescanTitle}
                    </h4>
                    {activeDiagnosis.recoveryTimeline && (
                      <p className="text-sm text-[#3F5346] leading-relaxed">
                        {activeDiagnosis.recoveryTimeline}
                      </p>
                    )}
                    <p className="text-xs font-semibold text-[#15693F] pt-1">
                      {t.rescanReminderPrefix}{" "}
                      <span className="font-mono tabular-nums">
                        {activeDiagnosis.rescanAfterDays ?? 7}
                      </span>{" "}
                      {t.rescanReminderSuffix}
                    </p>
                  </div>

                  {/* Estimated Treatment Cost scaled to farm size */}
                  <div className="p-4 rounded-xl bg-[#F7FCF9] border border-[#DCE7DF] space-y-1.5">
                    <h4 className="text-sm font-semibold text-[#141F17] flex items-center gap-1.5">
                      <IndianRupee className="w-4 h-4 text-[#15693F]" />
                      {t.treatmentCostEstimateTitle}
                    </h4>
                    <p className="text-2xl font-mono font-semibold tabular-nums text-[#15693F]">
                      ₹{formatNum(totalEstimatedCost, language)}
                    </p>
                    <p className="text-xs text-[#4A5A4F]">
                      {t.forYourFarmPrefix} {acreage} {t.acresLabel} (~₹
                      {formatNum(estimatedCostPerAcre, language)}
                      {t.perAcreSuffix})
                    </p>
                  </div>
                </div>

                {/* Prevention for Next Season */}
                {activeDiagnosis.preventionSteps?.length > 0 && (
                  <div className="pt-3 border-t border-[#EBF2ED]">
                    <h4 className="text-sm font-semibold text-[#141F17] mb-1.5">
                      {t.preventionNextSeasonTitle}
                    </h4>
                    <ul className="space-y-1 text-sm text-[#4A5A4F]">
                      {activeDiagnosis.preventionSteps.map((step, i) => (
                        <li key={i}>· {step}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Sustainability & Savings Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#EBF2ED]">
                  <div>
                    <p className="text-xs text-[#4A5A4F]">{t.moneySavedLabel}</p>
                    <p className="text-lg font-mono font-semibold tabular-nums text-[#15693F] mt-0.5">
                      ₹{formatNum(totalIncomeProtected, language)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#4A5A4F]">{t.waterSavedLabel}</p>
                    <p className="text-lg font-mono font-semibold tabular-nums text-[#141F17] mt-0.5">
                      {formatNum(totalWaterSaved, language)} L
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#4A5A4F]">
                      {t.chemicalsCutLabel}
                    </p>
                    <p className="text-lg font-mono font-semibold tabular-nums text-[#141F17] mt-0.5">
                      {formatNum(totalPesticideAvoided, language)} g
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#4A5A4F]">{t.co2AvoidedLabel}</p>
                    <p className="text-lg font-mono font-semibold tabular-nums text-[#141F17] mt-0.5">
                      {formatNum(totalCo2Avoided, language)} kg
                    </p>
                  </div>
                </div>

                {/* When to Call an Expert + Field Log Saved Status */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[#3F5346]">
                    <span className="font-semibold text-[#141F17]">
                      {t.whenToCallExpertTitle}:
                    </span>{" "}
                    <a
                      href="tel:18001801551"
                      className="font-mono font-semibold text-[#15693F] hover:underline"
                    >
                      1800-180-1551
                    </a>{" "}
                    · {kvkInfo.centerName}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15693F]">
                      {savedNotice ? (
                        <>
                          <Check className="w-4 h-4" />
                          {t.savedOfflineNote}
                        </>
                      ) : (
                        <>
                          <MessageCircle className="w-4 h-4" />
                          {t.readyFollowupNote}
                        </>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const q =
                          language === "hi"
                            ? `${locationDisplay} में मेरी ${activeDiagnosis.cropName} की फसल में ${activeDiagnosis.conditionName} (${activeDiagnosis.confidencePercent}% सटीक) मिला है। कल सुबह सबसे पहला जैविक कदम क्या उठाऊँ?`
                            : language === "hinglish"
                              ? `${locationDisplay} mein meri ${activeDiagnosis.cropName} fasal mein ${activeDiagnosis.conditionName} (${activeDiagnosis.confidencePercent}% sure) aaya hai. Kal subah sabse pehla organic kadam kya lu?`
                              : `My ${activeDiagnosis.cropName} crop in ${locationDisplay} shows ${activeDiagnosis.conditionName} (${activeDiagnosis.confidencePercent}% sure). What should I do first tomorrow morning?`;
                        onAskAdvisor(q);
                      }}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#141F17] bg-[#F7FCF9] border border-[#CFE0D5] rounded-xl hover:bg-[#EBF7EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#15693F]" />
                      {t.askVoiceAdvisorBtn}
                    </button>
                  </div>
                </div>

                {/* Mandatory Safety Disclaimer Always Visible */}
                <div className="p-3.5 rounded-xl bg-[#FAFCFB] border border-[#DCE7DF] flex items-start gap-2.5 text-xs text-[#3F5346]">
                  <ShieldAlert className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{t.safetyDisclaimerText}</p>
                </div>
              </section>

              {/* Card 5: Inline Follow-Up Chat ("Ask More About This Problem") */}
              <section className="bg-white border border-[#DCE7DF] rounded-xl p-5 sm:p-6 space-y-4">
                <div>
                  <h3 className="text-base font-semibold text-[#141F17] flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 text-[#15693F]" />
                    {t.askMoreTitle}
                  </h3>
                  <p className="text-xs text-[#4A5A4F] mt-0.5">
                    {t.askMoreSubtitle}
                  </p>
                </div>

                {/* Quick Follow-Up Starter Questions */}
                {followupMessages.length === 0 && (
                  <div className="flex flex-wrap gap-2">
                    {t.askMoreQuickPrompts.map((prompt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={followupLoading}
                        onClick={() => handleAskFollowup(prompt)}
                        className="text-left text-xs font-medium text-[#15693F] bg-[#F1FAF4] border border-[#C6DFD1] hover:bg-[#E2F4E8] px-3 py-2 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                )}

                {/* Follow-Up Conversation Messages */}
                {followupMessages.length > 0 && (
                  <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                    {followupMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`p-3 rounded-xl text-sm leading-relaxed ${
                          msg.role === "user"
                            ? "bg-[#15693F] text-white ml-8"
                            : "bg-[#F7FCF9] border border-[#DCE7DF] text-[#141F17] mr-4"
                        }`}
                      >
                        <p className="whitespace-pre-line">{msg.text}</p>
                        {msg.role === "model" && (
                          <button
                            type="button"
                            onClick={() =>
                              voice.speak(
                                msg.id,
                                msg.text,
                                language,
                                getSpeechLocale(language)
                              )
                            }
                            className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#15693F] hover:underline cursor-pointer"
                          >
                            {voice.activeKey === msg.id ? (
                              <>
                                <Square className="w-3 h-3 fill-current" />
                                {t.stopVoiceBtn}
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5" />
                                {t.listenReplyBtn}
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    ))}
                    {followupLoading && (
                      <div className="inline-flex items-center gap-2 text-xs text-[#15693F] bg-[#F2FAF5] px-3 py-2 rounded-lg">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>{t.preparingReply}</span>
                      </div>
                    )}
                  </div>
                )}

                {followupError && (
                  <p className="text-xs text-[#92400E] bg-[#FFFBEB] border border-[#F3D8A8] rounded-lg px-3 py-2">
                    {followupError}
                  </p>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleAskFollowup(followupInput);
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={followupInput}
                    onChange={(e) => setFollowupInput(e.target.value)}
                    placeholder={t.askMorePlaceholder}
                    disabled={followupLoading}
                    className="flex-1 min-h-[44px] px-3.5 py-2 text-sm bg-white border border-[#CFE0D5] rounded-xl text-[#141F17] placeholder:text-[#849689] focus:outline-none focus:ring-2 focus:ring-[#15693F]/25 focus:border-[#15693F]"
                  />
                  <button
                    type="submit"
                    disabled={followupLoading || !followupInput.trim()}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {followupLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    {t.askMoreSendBtn}
                  </button>
                </form>
              </section>
            </>
          )}

          {/* Expandable Kisan Call Center & Nearest KVK Helpline Card */}
          {showHelpline && (
            <section className="bg-white border-2 border-[#FCA5A5] rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#B91C1C]">
                    {t.emergencyKicker}
                  </p>
                  <h3 className="text-lg font-semibold text-[#141F17] mt-0.5">
                    {t.kccAndKvkTitle}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHelpline(false)}
                  aria-label={t.closeLabel}
                  className="p-1.5 text-[#4A5A4F] hover:text-[#141F17] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] space-y-2">
                  <p className="text-xs font-semibold text-[#991B1B]">
                    {t.kccTitle}
                  </p>
                  <p className="text-2xl font-mono font-bold tabular-nums text-[#B91C1C]">
                    1800-180-1551
                  </p>
                  <p className="text-xs text-[#7F1D1D] leading-relaxed">
                    {t.kccDesc}
                  </p>
                  <a
                    href="tel:18001801551"
                    className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-sm font-semibold text-white bg-[#B91C1C] rounded-lg hover:bg-[#991B1B] transition-colors"
                  >
                    <PhoneCall className="w-4 h-4" />
                    {t.callKccBtn}
                  </a>
                </div>

                <div className="p-4 rounded-xl bg-[#F2FAF5] border border-[#D4EBD9] space-y-1.5">
                  <p className="text-xs font-semibold text-[#15693F]">
                    {t.nearestKvkPrefix} · {locationDisplay}
                  </p>
                  <p className="text-sm font-semibold text-[#141F17]">
                    {kvkInfo.centerName}
                  </p>
                  <p className="text-xs text-[#3F5346]">{kvkInfo.address}</p>
                  <p className="text-xs text-[#4A5A4F]">{kvkInfo.timings}</p>
                  <p className="text-xs text-[#15693F] font-medium pt-1">
                    {kvkInfo.services}
                  </p>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
