import React, { Component, useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Bug,
  Camera,
  Check,
  CloudSun,
  Compass,
  FlaskConical,
  IndianRupee,
  Info,
  Loader2,
  LocateFixed,
  MapPin,
  Menu,
  Mic,
  RefreshCw,
  Sprout,
  Volume2,
  Wallet,
  WifiOff,
  X,
} from "lucide-react";
import type {
  FarmLocation,
  KharchEntry,
  KharchSummary,
  SavedScanRecord,
  SavedSoilProfile,
  SupportedLanguage,
  WorkspaceTab,
} from "./types/kisan";
import {
  DEFAULT_LOCATION,
  getLocationLabel,
  getRegionalCropsForState,
} from "./data/indiaLocations";
import { TRANSLATIONS } from "./i18n/translations";
import { readOfflineCache, writeOfflineCache } from "./lib/media";
import {
  WEATHER_CACHE_TTL_MS,
  buildRawWeatherCacheKey,
  fetchOpenMeteoWeather,
  type OpenMeteoWeatherBundle,
} from "./lib/climateEngine";
import {
  detectLocationWithFallback,
  type DetectedLocationResult,
  type GpsFailureReason,
} from "./lib/locationService";
import { useOfflineQueue } from "./lib/offlineQueue";
import { CropDoctorView } from "./components/CropDoctorView";
import { FasalSalahView } from "./components/FasalSalahView";
import { KeetPehchanView } from "./components/KeetPehchanView";
import { SoilHealthCardView } from "./components/SoilHealthCardView";
import { KharchMunafaView } from "./components/KharchMunafaView";
import { ClimateAdvisorView } from "./components/ClimateAdvisorView";
import { MandiBhavView } from "./components/MandiBhavView";
import { VoiceAdvisorView } from "./components/VoiceAdvisorView";
import { KhetiGuideView } from "./components/KhetiGuideView";
import { FieldImpactView } from "./components/FieldImpactView";
import { LocationSelectorModal } from "./components/LocationSelectorModal";

const STORAGE_KEY = "kisanvision_field_scans_v1";
const INTRO_DISMISSED_KEY = "kisanvision_intro_seen_v1";
const LANGUAGE_STORAGE_KEY = "kisanvision_lang_v1";
const LOCATION_STORAGE_KEY = "kisanvision_location_v2";
const FARM_PROFILE_KEY = "kisanvision_farm_profile_v1";
const SOIL_PROFILE_KEY = "kisanvision_soil_profile_v1";
const KHARCH_STORAGE_KEY = "kisanvision_kharch_entries_v1";

const LANGUAGE_BUTTON_LABELS: Record<SupportedLanguage, string> = {
  en: "EN",
  hi: "हिन्दी",
  hinglish: "HI-EN",
};

function readInitialLanguage(): SupportedLanguage {
  const saved = readOfflineCache<string>(LANGUAGE_STORAGE_KEY, "hinglish");
  if (saved === "en" || saved === "hi" || saved === "hinglish") {
    return saved;
  }
  return "hinglish";
}

function readInitialLocation(): FarmLocation {
  const saved = readOfflineCache<FarmLocation | null>(
    LOCATION_STORAGE_KEY,
    null
  );
  if (
    saved &&
    typeof saved.stateCode === "string" &&
    typeof saved.district === "string" &&
    typeof saved.latitude === "number" &&
    typeof saved.longitude === "number"
  ) {
    return saved;
  }
  return DEFAULT_LOCATION;
}

interface StoredFarmProfile {
  cropKey: string;
  soilKey: string;
  acreage: number;
}

class AppErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error) {
    return {
      hasError: true,
      message: error?.message || "Unexpected error.",
    };
  }

  render() {
    if (this.state.hasError) {
      const lang = readInitialLanguage();
      const t = TRANSLATIONS[lang];
      return (
        <div className="min-h-screen bg-[#F6FBF7] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#DCE7DF] rounded-xl p-6 text-center space-y-4">
            <Sprout className="w-8 h-8 text-[#15693F] mx-auto" />
            <h1 className="text-lg font-semibold text-[#141F17]">
              {t.errorTitle}
            </h1>
            <p className="text-sm text-[#4A5A4F]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: "" })}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] cursor-pointer"
            >
              {t.reloadWorkspace}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function KisanVisionApp() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("doctor");
  const [language, setLanguage] = useState<SupportedLanguage>(
    readInitialLanguage
  );
  const [farmLocation, setFarmLocation] =
    useState<FarmLocation>(readInitialLocation);
  const [locationModalOpen, setLocationModalOpen] = useState<boolean>(false);

  // Shared Farm Profile (Crop, Soil, Farm Size) synced across Climate, Crop Doctor & Voice Advisor
  const [farmProfile, setFarmProfile] = useState<StoredFarmProfile>(() => {
    const initialLoc = readInitialLocation();
    const defaultCrop =
      getRegionalCropsForState(initialLoc.stateCode, "en")[0]?.key ?? "paddy";
    const saved = readOfflineCache<StoredFarmProfile | null>(
      FARM_PROFILE_KEY,
      null
    );
    return {
      cropKey: saved?.cropKey || defaultCrop,
      soilKey: saved?.soilKey || initialLoc.soilType || "alluvial",
      acreage:
        typeof saved?.acreage === "number" && saved.acreage >= 0.5
          ? saved.acreage
          : 2,
    };
  });

  // Shared Live Weather from free Open-Meteo API (auto-refreshes when location changes, cached 3h)
  const [liveWeather, setLiveWeather] = useState<OpenMeteoWeatherBundle | null>(
    () =>
      readOfflineCache<OpenMeteoWeatherBundle | null>(
        buildRawWeatherCacheKey(readInitialLocation()),
        null
      )
  );

  // Header GPS Detection + Automatic IP Fallback Confirmation state
  const [locatingGps, setLocatingGps] = useState<boolean>(false);
  const [gpsSuccessLabel, setGpsSuccessLabel] = useState<string | null>(null);
  const [gpsFailureReason, setGpsFailureReason] =
    useState<GpsFailureReason | null>(null);
  const [ipConfirmCandidate, setIpConfirmCandidate] =
    useState<DetectedLocationResult | null>(null);

  const [savedScans, setSavedScans] = useState<SavedScanRecord[]>(() =>
    readOfflineCache<SavedScanRecord[]>(STORAGE_KEY, [])
  );
  const [savedSoilProfile, setSavedSoilProfile] =
    useState<SavedSoilProfile | null>(() =>
      readOfflineCache<SavedSoilProfile | null>(SOIL_PROFILE_KEY, null)
    );
  const [kharchEntries, setKharchEntries] = useState<KharchEntry[]>(() =>
    readOfflineCache<KharchEntry[]>(KHARCH_STORAGE_KEY, [])
  );
  const [prefilledPrompt, setPrefilledPrompt] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState<number>(0);

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth >= 1280;
  });

  const [showIntro, setShowIntro] = useState<boolean>(
    () => !readOfflineCache<boolean>(INTRO_DISMISSED_KEY, false)
  );

  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? !navigator.onLine : false
  );

  const offlineQueue = useOfflineQueue(isOffline);

  const t = TRANSLATIONS[language];
  const locationDisplay = getLocationLabel(farmLocation, language);

  useEffect(() => {
    writeOfflineCache(LANGUAGE_STORAGE_KEY, language);
    if (typeof document !== "undefined") {
      document.documentElement.lang = language === "hi" ? "hi" : "en";
    }
  }, [language]);

  useEffect(() => {
    writeOfflineCache(LOCATION_STORAGE_KEY, farmLocation);
  }, [farmLocation]);

  useEffect(() => {
    writeOfflineCache(FARM_PROFILE_KEY, farmProfile);
  }, [farmProfile]);

  useEffect(() => {
    function handleOnline() {
      setIsOffline(false);
    }
    function handleOffline() {
      setIsOffline(true);
    }
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    writeOfflineCache(STORAGE_KEY, savedScans);
  }, [savedScans]);

  useEffect(() => {
    if (savedSoilProfile) {
      writeOfflineCache(SOIL_PROFILE_KEY, savedSoilProfile);
    }
  }, [savedSoilProfile]);

  useEffect(() => {
    writeOfflineCache(KHARCH_STORAGE_KEY, kharchEntries);
  }, [kharchEntries]);

  const kharchSummary = useMemo<KharchSummary>(() => {
    let totalExpense = 0;
    let totalIncome = 0;
    for (const entry of kharchEntries) {
      if (entry.category === "sale_income") totalIncome += entry.amount;
      else totalExpense += entry.amount;
    }
    const safeAcres = Math.max(0.5, farmProfile.acreage || 1);
    return {
      totalExpense,
      totalIncome,
      netProfit: totalIncome - totalExpense,
      costPerAcre: Math.round(totalExpense / safeAcres),
      entryCount: kharchEntries.length,
    };
  }, [kharchEntries, farmProfile.acreage]);

  // Live Open-Meteo weather (free, no key) — refreshes automatically whenever location changes (3h cache)
  useEffect(() => {
    let cancelled = false;
    const rawKey = buildRawWeatherCacheKey(farmLocation);
    const cached = readOfflineCache<OpenMeteoWeatherBundle | null>(
      rawKey,
      null
    );
    if (cached) {
      setLiveWeather(cached);
    }

    const fetchedMs = cached?.fetchedAt
      ? new Date(cached.fetchedAt).getTime()
      : 0;
    const isFresh =
      cached !== null &&
      Number.isFinite(fetchedMs) &&
      Date.now() - fetchedMs < WEATHER_CACHE_TTL_MS;

    if (isFresh || isOffline) {
      return;
    }

    fetchOpenMeteoWeather(farmLocation.latitude, farmLocation.longitude)
      .then((fresh) => {
        if (cancelled) return;
        setLiveWeather(fresh);
        writeOfflineCache(rawKey, fresh);
      })
      .catch(() => {
        // Keep cached weather safely if network/Open-Meteo is temporarily unavailable
      });

    return () => {
      cancelled = true;
    };
  }, [
    farmLocation.latitude,
    farmLocation.longitude,
    farmLocation.stateCode,
    farmLocation.district,
    isOffline,
  ]);

  const handleLocationSelected = useCallback(
    (loc: FarmLocation, keepOpen = false) => {
      setFarmLocation(loc);
      const nextCrop =
        getRegionalCropsForState(loc.stateCode, "en")[0]?.key ?? "paddy";
      setFarmProfile((prev) => ({
        ...prev,
        cropKey: nextCrop,
        soilKey: loc.soilType || prev.soilKey || "alluvial",
      }));
      setGpsFailureReason(null);
      setIpConfirmCandidate(null);
      if (!keepOpen) {
        setLocationModalOpen(false);
      }
    },
    []
  );

  // Top-bar 1-tap "Use Live Location" GPS detection with 10s timeout + automatic IP fallback
  const handleUseLiveGps = useCallback(async () => {
    setGpsSuccessLabel(null);
    setGpsFailureReason(null);
    setIpConfirmCandidate(null);

    if (isOffline) {
      setGpsFailureReason("offline");
      return;
    }

    setLocatingGps(true);
    try {
      const outcome = await detectLocationWithFallback(isOffline);

      if (outcome.ok && outcome.detected && outcome.detected.source === "gps") {
        handleLocationSelected(outcome.detected.location);
        setGpsSuccessLabel(getLocationLabel(outcome.detected.location, language));
        return;
      }

      setGpsFailureReason(outcome.gpsFailureReason ?? "denied");
      if (outcome.ok && outcome.detected && outcome.detected.source === "ip") {
        setIpConfirmCandidate(outcome.detected);
      }
    } finally {
      setLocatingGps(false);
    }
  }, [handleLocationSelected, isOffline, language]);

  function dismissIntro() {
    setShowIntro(false);
    writeOfflineCache(INTRO_DISMISSED_KEY, true);
  }

  function handleSaveScan(record: SavedScanRecord) {
    setSavedScans((prev) => [record, ...prev].slice(0, 40));
  }

  function handleDeleteRecord(id: string) {
    setSavedScans((prev) => prev.filter((r) => r.id !== id));
  }

  function handleToggleTreatmentDone(id: string) {
    setSavedScans((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              treatmentDone: !r.treatmentDone,
              treatmentDoneAt: !r.treatmentDone ? new Date().toISOString() : undefined,
            }
          : r
      )
    );
  }

  function handleAskAdvisor(contextText: string) {
    setPrefilledPrompt(contextText);
    setActiveTab("advisor");
  }

  function handleNewLeafScan() {
    setActiveTab("doctor");
    setResetSignal((n) => n + 1);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  }

  function handleAddKharchEntry(entry: KharchEntry) {
    setKharchEntries((prev) => [entry, ...prev]);
  }

  function handleDeleteKharchEntry(id: string) {
    setKharchEntries((prev) => prev.filter((e) => e.id !== id));
  }

  const navItems: Array<{
    id: WorkspaceTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    { id: "doctor", label: t.navDoctor, icon: Sprout },
    { id: "fasal", label: t.navFasal, icon: Compass },
    { id: "keet", label: t.navKeet, icon: Bug },
    { id: "soil", label: t.navSoil, icon: FlaskConical },
    { id: "kharch", label: t.navKharch, icon: Wallet },
    { id: "climate", label: t.navClimate, icon: CloudSun },
    { id: "mandi", label: t.navMandi, icon: IndianRupee },
    { id: "advisor", label: t.navAdvisor, icon: Mic },
    { id: "guide", label: t.navGuide, icon: BookOpen },
    {
      id: "impact",
      label: t.navImpact,
      icon: BarChart3,
      count: savedScans.length,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F6FBF7] text-[#141F17] flex">
      {/* Light-tinted mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-[#141F17]/20 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Collapsible Narrow Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 bg-white border-r border-[#DCE7DF] flex flex-col justify-between transition-all duration-200 lg:static ${
          sidebarOpen
            ? "translate-x-0 lg:w-60"
            : "-translate-x-full lg:w-0 lg:overflow-hidden lg:border-r-0"
        }`}
      >
        <div className="w-60 flex-1 overflow-y-auto">
          <div className="h-16 px-4 flex items-center justify-between border-b border-[#EBF2ED]">
            <button
              type="button"
              onClick={() => setActiveTab("doctor")}
              className="font-display text-xl font-bold tracking-tight text-[#15693F] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.brandName}
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label={t.collapseSidebarLabel}
              className="p-2 text-[#4A5A4F] hover:text-[#141F17] rounded-lg hover:bg-[#F2FAF5] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1" aria-label={t.brandName}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const scanLabel =
                item.count === 1 ? t.scanSingular : t.scanPlural;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    if (
                      typeof window !== "undefined" &&
                      window.innerWidth < 1024
                    ) {
                      setSidebarOpen(false);
                    }
                  }}
                  title={
                    typeof item.count === "number"
                      ? `${item.label} — ${item.count} ${t.savedScansTooltip}`
                      : item.label
                  }
                  className={`w-full min-h-[46px] flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? "bg-[#15693F] text-white"
                      : "text-[#2C3B31] hover:bg-[#F2FAF5]"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-5 h-5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>

                  {typeof item.count === "number" && item.count > 0 && (
                    <span
                      title={`${item.count} ${t.savedScansTooltip}`}
                      className={`font-mono text-[11px] tabular-nums shrink-0 ${
                        isActive ? "text-white/90" : "text-[#15693F]"
                      }`}
                    >
                      {item.count} {scanLabel}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* All-India Active Farm Region Box */}
        <div className="w-60 p-3.5 border-t border-[#EBF2ED] space-y-2.5">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-[#4A5A4F] block">
              {t.activeFarmRegion}
            </span>
            <button
              type="button"
              onClick={() => setLocationModalOpen(true)}
              className="w-full text-left p-2.5 rounded-xl bg-[#F7FCF9] border border-[#CFE0D5] hover:bg-[#EBF7EF] transition-colors cursor-pointer space-y-1"
            >
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#15693F] shrink-0 mt-0.5" />
                <span className="text-xs font-semibold text-[#141F17] leading-snug line-clamp-2">
                  {locationDisplay}
                </span>
              </div>
              <span className="text-[11px] font-semibold text-[#15693F] block pl-6">
                {t.changeLocation} →
              </span>
            </button>
          </div>

          <p className="text-[11px] text-[#5E7064]">
            {t.helplineShort}:{" "}
            <a
              href="tel:18001801551"
              className="font-mono font-semibold text-[#15693F] hover:underline"
            >
              1800-180-1551
            </a>
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Bar: Hamburger + Brand + Location + Live GPS Button | Language Switcher */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-sm border-b border-[#DCE7DF] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-3 shrink-0">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label={t.toggleMenuLabel}
              className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl text-[#141F17] bg-[#F2FAF5] border border-[#DCE7DF] hover:bg-[#E4F4EA] transition-colors shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("doctor")}
              className="font-display text-lg font-bold tracking-tight text-[#15693F] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.brandName}
            </button>

            <button
              type="button"
              onClick={() => setLocationModalOpen(true)}
              title={t.changeLocation}
              className="hidden md:inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-semibold text-[#141F17] bg-[#F7FCF9] border border-[#DCE7DF] rounded-xl hover:bg-[#EBF7EF] transition-colors max-w-[230px] cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-[#15693F] shrink-0" />
              <span className="truncate">{locationDisplay}</span>
              {liveWeather && (
                <span className="font-mono tabular-nums text-[11px] text-[#15693F] pl-1 border-l border-[#DCE7DF] shrink-0">
                  {Math.round(liveWeather.current.tempC)}°C
                </span>
              )}
            </button>

            {/* 1. Top "Use Live Location" (GPS) Button */}
            <button
              type="button"
              onClick={handleUseLiveGps}
              disabled={locatingGps}
              title={t.liveGpsTooltip}
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-semibold text-[#15693F] bg-[#F1FAF4] border border-[#BFE0CB] rounded-xl hover:bg-[#E2F4E8] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {locatingGps ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LocateFixed className="w-3.5 h-3.5" />
              )}
              <span>{locatingGps ? t.locatingGps : t.useLiveLocationShort}</span>
            </button>
          </div>

          {/* Fixed Top Language Selector (EN / हिन्दी / HI-EN) */}
          <div
            role="group"
            aria-label="EN / हिन्दी / HI-EN"
            className="flex items-center gap-1 p-1 bg-[#F2FAF5] border border-[#DCE7DF] rounded-xl shrink-0"
          >
            {(["en", "hi", "hinglish"] as SupportedLanguage[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`min-h-[36px] px-2.5 sm:px-3 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  language === lang
                    ? "bg-[#15693F] text-white"
                    : "text-[#3F5346] hover:text-[#141F17]"
                }`}
              >
                {LANGUAGE_BUTTON_LABELS[lang]}
              </button>
            ))}
          </div>
        </header>

        {/* Mobile quick location + Live GPS strip */}
        <div className="md:hidden bg-[#F7FCF9] border-b border-[#DCE7DF] px-3 py-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setLocationModalOpen(true)}
            className="flex items-center gap-1.5 min-w-0 text-xs font-semibold text-[#141F17] cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-[#15693F] shrink-0" />
            <span className="truncate">{locationDisplay}</span>
            {liveWeather && (
              <span className="font-mono tabular-nums text-[11px] text-[#15693F] shrink-0">
                · {Math.round(liveWeather.current.tempC)}°C
              </span>
            )}
          </button>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleUseLiveGps}
              disabled={locatingGps}
              title={t.liveGpsTooltip}
              className="inline-flex items-center gap-1 text-xs font-semibold text-white bg-[#15693F] px-2.5 py-1.5 rounded-lg disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              {locatingGps ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LocateFixed className="w-3.5 h-3.5" />
              )}
              <span>{t.useLiveLocationShort}</span>
            </button>
            <button
              type="button"
              onClick={() => setLocationModalOpen(true)}
              className="text-xs font-semibold text-[#15693F] whitespace-nowrap px-2.5 py-1.5 rounded-lg bg-white border border-[#CFE0D5] cursor-pointer"
            >
              {t.changeLocation}
            </button>
          </div>
        </div>

        {/* GPS Success Banner */}
        {gpsSuccessLabel && (
          <div
            role="status"
            className="border-b bg-[#F1FAF4] border-[#BFE0CB] text-[#15693F] px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm font-medium"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Check className="w-4 h-4 shrink-0" />
              <span>
                {t.gpsSuccess}: <strong>{gpsSuccessLabel}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setGpsSuccessLabel(null)}
              aria-label={t.closeLabel}
              className="p-1 opacity-75 hover:opacity-100 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Automatic IP Fallback Confirmation Banner ("Kya ye aapki location hai?" with Yes / Change) */}
        {ipConfirmCandidate && (
          <div
            role="status"
            className="border-b bg-[#F1FAF4] border-[#9FD0B3] text-[#141F17] px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <MapPin className="w-4 h-4 text-[#15693F] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#141F17]">
                  {ipConfirmCandidate.outsideIndia
                    ? ipConfirmCandidate.rawLabel ||
                      getLocationLabel(ipConfirmCandidate.location, language)
                    : getLocationLabel(ipConfirmCandidate.location, language)}
                </p>
                <p className="text-xs text-[#2C3B31] mt-0.5">
                  {ipConfirmCandidate.outsideIndia
                    ? t.ipLocationOutsideIndiaNote
                    : t.ipLocationConfirmPrompt}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!ipConfirmCandidate.outsideIndia && (
                <button
                  type="button"
                  onClick={() => {
                    const loc = ipConfirmCandidate.location;
                    handleLocationSelected(loc);
                    setGpsSuccessLabel(getLocationLabel(loc, language));
                  }}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#15693F] rounded-lg hover:bg-[#115533] cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  {t.confirmYesBtn}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setIpConfirmCandidate(null);
                  setLocationModalOpen(true);
                }}
                className="min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-[#141F17] bg-white border border-[#CFE0D5] rounded-lg hover:bg-[#F7FCF9] cursor-pointer"
              >
                {t.confirmChangeBtn}
              </button>
              <button
                type="button"
                onClick={() => setIpConfirmCandidate(null)}
                aria-label={t.closeLabel}
                className="p-1 text-[#4A5A4F] hover:text-[#141F17] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Soft Amber GPS Help & Retry Banner (NEVER a red dead end) */}
        {gpsFailureReason && (
          <div
            role="status"
            className="border-b bg-[#FFFBEB] border-[#F3D8A8] text-[#92400E] px-4 sm:px-6 py-3 space-y-2 text-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-2 min-w-0">
                {gpsFailureReason === "offline" ? (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
                ) : (
                  <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
                )}
                <div className="space-y-1">
                  <p className="font-semibold text-[#92400E]">
                    {gpsFailureReason === "offline"
                      ? t.gpsOfflineNotice
                      : t.gpsSoftWarningTitle}
                  </p>
                  {gpsFailureReason !== "offline" && (
                    <ol className="list-decimal pl-4 space-y-0.5 text-[#92400E]/95">
                      {t.gpsHelpSteps.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {gpsFailureReason !== "offline" && (
                  <button
                    type="button"
                    disabled={locatingGps}
                    onClick={handleUseLiveGps}
                    className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#B45309] rounded-lg hover:bg-[#92400E] disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    {t.tryGpsAgainBtn}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setGpsFailureReason(null);
                    setLocationModalOpen(true);
                  }}
                  className="min-h-[34px] px-3 py-1.5 text-xs font-semibold text-[#92400E] bg-white border border-[#E6C58B] rounded-lg hover:bg-[#FEF7E0] cursor-pointer"
                >
                  {t.chooseManuallyBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setGpsFailureReason(null)}
                  aria-label={t.closeLabel}
                  className="p-1 opacity-75 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Offline Banner + Pending Queue Status */}
        {isOffline && (
          <div
            role="status"
            className="bg-[#FFFBEB] border-b border-[#F59E0B] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-[#92400E]"
          >
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>{t.offlineBanner}</span>
            {offlineQueue.pendingCount > 0 && (
              <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-white border border-[#F59E0B]">
                {t.offlineQueuePendingPrefix} {offlineQueue.pendingCount}
              </span>
            )}
          </div>
        )}

        {/* Auto-Synced Toast when coming back online */}
        {!isOffline && offlineQueue.justSyncedCount > 0 && (
          <div
            role="status"
            className="bg-[#EAF7EF] border-b border-[#BFE0CB] px-4 sm:px-6 py-2 flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-[#15693F]"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{t.offlineQueueSyncedToast}</span>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6 min-w-0">
          {/* First-Time 3-Step Intro */}
          {showIntro && (
            <section className="bg-[#F1FAF4] border border-[#BFE0CB] rounded-xl p-4 sm:p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="w-full">
                  <p className="text-xs font-semibold text-[#15693F]">
                    {t.introKicker}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
                    <div className="flex items-center gap-3 bg-white border border-[#DCE7DF] rounded-xl p-3">
                      <Camera className="w-6 h-6 text-[#15693F] shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-[#141F17]">
                          {t.introStep1Title}
                        </p>
                        <p className="text-xs text-[#4A5A4F]">
                          {t.introStep1Desc}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 bg-white border border-[#DCE7DF] rounded-xl p-3">
                      <Sprout className="w-6 h-6 text-[#15693F] shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-[#141F17]">
                          {t.introStep2Title}
                        </p>
                        <p className="text-xs text-[#4A5A4F]">
                          {t.introStep2Desc}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 bg-white border border-[#DCE7DF] rounded-xl p-3">
                      <Volume2 className="w-6 h-6 text-[#15693F] shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-[#141F17]">
                          {t.introStep3Title}
                        </p>
                        <p className="text-xs text-[#4A5A4F]">
                          {t.introStep3Desc}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={dismissIntro}
                  aria-label={t.dismissIntroLabel}
                  className="p-1.5 text-[#15693F] hover:text-[#141F17] cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </section>
          )}

          {activeTab === "doctor" && (
            <CropDoctorView
              language={language}
              location={farmLocation}
              liveWeather={liveWeather}
              soilKey={farmProfile.soilKey}
              soilHealthSummary={savedSoilProfile?.summary}
              acreage={farmProfile.acreage}
              onAcreageChange={(acreage) =>
                setFarmProfile((p) => ({ ...p, acreage }))
              }
              isOffline={isOffline}
              onSaveScan={handleSaveScan}
              onAskAdvisor={handleAskAdvisor}
              resetSignal={resetSignal}
              lastSavedScan={savedScans[0] ?? null}
            />
          )}

          {activeTab === "fasal" && (
            <FasalSalahView
              language={language}
              location={farmLocation}
              soilKey={farmProfile.soilKey}
              onSoilKeyChange={(soilKey) =>
                setFarmProfile((p) => ({ ...p, soilKey }))
              }
              acreage={farmProfile.acreage}
              onAcreageChange={(acreage) =>
                setFarmProfile((p) => ({ ...p, acreage }))
              }
              liveWeather={liveWeather}
              savedSoilProfile={savedSoilProfile}
              isOffline={isOffline}
              onOpenLocationPicker={() => setLocationModalOpen(true)}
            />
          )}

          {activeTab === "keet" && (
            <KeetPehchanView
              language={language}
              location={farmLocation}
              cropHint={farmProfile.cropKey}
              liveWeather={liveWeather}
              isOffline={isOffline}
            />
          )}

          {activeTab === "soil" && (
            <SoilHealthCardView
              language={language}
              location={farmLocation}
              soilKey={farmProfile.soilKey}
              acreage={farmProfile.acreage}
              liveWeather={liveWeather}
              savedSoilProfile={savedSoilProfile}
              onSaveSoilProfile={setSavedSoilProfile}
              isOffline={isOffline}
            />
          )}

          {activeTab === "kharch" && (
            <KharchMunafaView
              language={language}
              location={farmLocation}
              acreage={farmProfile.acreage}
              entries={kharchEntries}
              onAddEntry={handleAddKharchEntry}
              onDeleteEntry={handleDeleteKharchEntry}
              isOffline={isOffline}
            />
          )}

          {activeTab === "climate" && (
            <ClimateAdvisorView
              language={language}
              location={farmLocation}
              isOffline={isOffline}
              onOpenLocationPicker={() => setLocationModalOpen(true)}
              sharedWeather={liveWeather}
              onWeatherUpdated={setLiveWeather}
              sharedCropKey={farmProfile.cropKey}
              onCropKeyChange={(cropKey) =>
                setFarmProfile((p) => ({ ...p, cropKey }))
              }
              sharedSoilKey={farmProfile.soilKey}
              onSoilKeyChange={(soilKey) =>
                setFarmProfile((p) => ({ ...p, soilKey }))
              }
              sharedAcreage={farmProfile.acreage}
              onAcreageChange={(acreage) =>
                setFarmProfile((p) => ({ ...p, acreage }))
              }
              soilHealthSummary={savedSoilProfile?.summary}
            />
          )}

          {activeTab === "mandi" && (
            <MandiBhavView
              language={language}
              location={farmLocation}
              isOffline={isOffline}
              onOpenLocationPicker={() => setLocationModalOpen(true)}
            />
          )}

          {activeTab === "advisor" && (
            <VoiceAdvisorView
              language={language}
              location={farmLocation}
              cropKey={farmProfile.cropKey}
              soilKey={farmProfile.soilKey}
              acreage={farmProfile.acreage}
              liveWeather={liveWeather}
              isOffline={isOffline}
              onOpenLocationPicker={() => setLocationModalOpen(true)}
              onUseLiveGps={handleUseLiveGps}
              locatingGps={locatingGps}
              prefilledPrompt={prefilledPrompt}
              onConsumePrefill={() => setPrefilledPrompt(null)}
              soilHealthSummary={savedSoilProfile?.summary}
            />
          )}

          {activeTab === "guide" && (
            <KhetiGuideView language={language} isOffline={isOffline} />
          )}

          {activeTab === "impact" && (
            <FieldImpactView
              language={language}
              records={savedScans}
              onDeleteRecord={handleDeleteRecord}
              onToggleTreatmentDone={handleToggleTreatmentDone}
              onStartNewScan={handleNewLeafScan}
              kharchSummary={kharchSummary}
              onOpenKharchTracker={() => setActiveTab("kharch")}
            />
          )}
        </main>
      </div>

      {/* All-India State/District + Search + GPS Modal */}
      <LocationSelectorModal
        open={locationModalOpen}
        language={language}
        currentLocation={farmLocation}
        isOffline={isOffline}
        onSelectLocation={handleLocationSelected}
        onClose={() => setLocationModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <KisanVisionApp />
    </AppErrorBoundary>
  );
}
