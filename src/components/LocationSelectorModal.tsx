import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Info,
  Loader2,
  LocateFixed,
  MapPin,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import type { FarmLocation, SupportedLanguage } from "../types/kisan";
import {
  INDIA_STATES_AND_UTS,
  findStateByCode,
  getLocationLabel,
  getRegionalCropsForState,
  matchStateByName,
} from "../data/indiaLocations";
import { TRANSLATIONS } from "../i18n/translations";
import {
  detectLocationWithFallback,
  searchIndiaPlacesOpenMeteo,
  type DetectedLocationResult,
  type GpsFailureReason,
  type IndiaPlaceSuggestion,
} from "../lib/locationService";

interface LocationSelectorModalProps {
  open: boolean;
  language: SupportedLanguage;
  currentLocation: FarmLocation;
  isOffline: boolean;
  onSelectLocation: (loc: FarmLocation, keepOpen?: boolean) => void;
  onClose: () => void;
}

export function LocationSelectorModal({
  open,
  language,
  currentLocation,
  isOffline,
  onSelectLocation,
  onClose,
}: LocationSelectorModalProps) {
  const t = TRANSLATIONS[language];

  const [stateCode, setStateCode] = useState<string>(currentLocation.stateCode);
  const [district, setDistrict] = useState<string>(currentLocation.district);
  const [searchText, setSearchText] = useState<string>("");
  const [searchResults, setSearchResults] = useState<IndiaPlaceSuggestion[]>(
    []
  );
  const [searching, setSearching] = useState<boolean>(false);
  const [noSearchMatch, setNoSearchMatch] = useState<boolean>(false);

  const [locatingGps, setLocatingGps] = useState<boolean>(false);
  const [applying, setApplying] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Soft warning + step-by-step browser permission help (never a red dead end)
  const [gpsFailureReason, setGpsFailureReason] =
    useState<GpsFailureReason | null>(null);

  // Automatic IP fallback confirmation ("Kya ye aapki location hai?" with Yes / Change)
  const [ipCandidate, setIpCandidate] = useState<DetectedLocationResult | null>(
    null
  );

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const stateSelectRef = useRef<HTMLSelectElement | null>(null);

  const selectedState = useMemo(
    () => findStateByCode(stateCode),
    [stateCode]
  );

  const statesOnly = useMemo(
    () => INDIA_STATES_AND_UTS.filter((s) => s.type === "state"),
    []
  );
  const utsOnly = useMemo(
    () => INDIA_STATES_AND_UTS.filter((s) => s.type === "ut"),
    []
  );

  const regionalCrops = useMemo(
    () => getRegionalCropsForState(stateCode, language),
    [stateCode, language]
  );

  useEffect(() => {
    if (open) {
      setStateCode(currentLocation.stateCode);
      setDistrict(currentLocation.district);
      setStatusMsg(null);
      setGpsFailureReason(null);
      setIpCandidate(null);
      setNoSearchMatch(false);
    }
  }, [open, currentLocation.stateCode, currentLocation.district]);

  // 4. Live Open-Meteo India geocoding suggestions while typing (500ms debounce)
  useEffect(() => {
    if (!open) return;
    const q = searchText.trim();
    if (q.length < 2 || isOffline) {
      setSearchResults([]);
      setSearching(false);
      setNoSearchMatch(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setNoSearchMatch(false);
      try {
        const list = await searchIndiaPlacesOpenMeteo(q);
        if (!cancelled) {
          setSearchResults(list);
          setNoSearchMatch(list.length === 0);
        }
      } catch {
        if (!cancelled) {
          setSearchResults([]);
          setNoSearchMatch(true);
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 500);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, searchText, isOffline]);

  if (!open) return null;

  function handleStateChange(newCode: string) {
    setStateCode(newCode);
    const st = findStateByCode(newCode);
    setDistrict(st.districts[0] ?? st.name.en);
    setStatusMsg(null);
  }

  async function handleApplyStateDistrict() {
    setApplying(true);
    const st = findStateByCode(stateCode);
    let lat = st.center[0];
    let lon = st.center[1];

    if (!isOffline) {
      try {
        const matches = await searchIndiaPlacesOpenMeteo(
          `${district}, ${st.name.en}`
        );
        if (matches[0]) {
          lat = matches[0].latitude;
          lon = matches[0].longitude;
        }
      } catch {
        // Fallback to state center coordinates cleanly
      }
    }

    onSelectLocation({
      stateCode: st.code,
      stateName: st.name.en,
      district,
      latitude: lat,
      longitude: lon,
      soilType: st.defaultSoil,
    });
    setApplying(false);
    onClose();
  }

  async function handleImmediateSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = searchText.trim();
    if (q.length < 2 || isOffline) return;
    setSearching(true);
    setNoSearchMatch(false);
    try {
      const list = await searchIndiaPlacesOpenMeteo(q);
      setSearchResults(list);
      setNoSearchMatch(list.length === 0);
    } catch {
      setSearchResults([]);
      setNoSearchMatch(true);
    } finally {
      setSearching(false);
    }
  }

  function applySearchHit(hit: IndiaPlaceSuggestion) {
    const matchedState =
      matchStateByName(hit.state) ?? findStateByCode(stateCode);
    const matchedDistrict =
      matchedState.districts.find(
        (d) =>
          d.toLowerCase() === hit.district.toLowerCase() ||
          d.toLowerCase() === hit.name.toLowerCase()
      ) ?? hit.district;

    const finalDistrict = matchedDistrict || matchedState.districts[0];
    setStateCode(matchedState.code);
    setDistrict(finalDistrict);

    onSelectLocation({
      stateCode: matchedState.code,
      stateName: matchedState.name.en,
      district: finalDistrict,
      village:
        hit.name.toLowerCase() !== finalDistrict.toLowerCase()
          ? hit.name
          : undefined,
      latitude: hit.latitude,
      longitude: hit.longitude,
      soilType: matchedState.defaultSoil,
    });
    onClose();
  }

  async function handleUseGps() {
    setStatusMsg(null);
    setGpsFailureReason(null);
    setIpCandidate(null);

    if (isOffline) {
      setGpsFailureReason("offline");
      return;
    }

    setLocatingGps(true);
    try {
      const outcome = await detectLocationWithFallback(isOffline);

      if (outcome.ok && outcome.detected && outcome.detected.source === "gps") {
        // 5. Reverse-geocoded via free Nominatim -> automatically fill State & District dropdowns and save app-wide
        const loc = outcome.detected.location;
        setStateCode(loc.stateCode);
        setDistrict(loc.district);
        setStatusMsg(`${t.gpsSuccess}: ${getLocationLabel(loc, language)}`);
        onSelectLocation(loc, true);
        return;
      }

      // 1. Browser GPS denied/blocked/timed out (10s) -> show soft warning + automatic IP fallback confirm
      setGpsFailureReason(outcome.gpsFailureReason ?? "denied");
      if (outcome.ok && outcome.detected && outcome.detected.source === "ip") {
        setIpCandidate(outcome.detected);
        if (!outcome.detected.outsideIndia) {
          setStateCode(outcome.detected.location.stateCode);
          setDistrict(outcome.detected.location.district);
        }
      }
    } finally {
      setLocatingGps(false);
    }
  }

  function handleConfirmIpYes() {
    if (!ipCandidate) return;
    setStateCode(ipCandidate.location.stateCode);
    setDistrict(ipCandidate.location.district);
    onSelectLocation(ipCandidate.location);
    setIpCandidate(null);
    onClose();
  }

  function handleConfirmIpChange() {
    setIpCandidate(null);
    // Smoothly focus search box so user can immediately type or pick from dropdowns
    window.setTimeout(() => {
      if (!isOffline && searchInputRef.current) {
        searchInputRef.current.focus();
      } else {
        stateSelectRef.current?.focus();
      }
    }, 50);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141F17]/30"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-modal-title"
    >
      <div className="bg-white border border-[#DCE7DF] rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="location-modal-title"
              className="text-lg sm:text-xl font-semibold text-[#141F17]"
            >
              {t.locationModalTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#4A5A4F] mt-0.5">
              {t.locationModalSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeLabel}
            className="p-2 rounded-lg text-[#4A5A4F] hover:text-[#141F17] hover:bg-[#F2FAF5] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Browser GPS Button (with automatic 10s timeout + IP fallback) */}
        <button
          type="button"
          onClick={handleUseGps}
          disabled={locatingGps}
          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-[#15693F] bg-[#F1FAF4] border border-[#BFE0CB] rounded-xl hover:bg-[#E2F4E8] disabled:opacity-50 transition-colors cursor-pointer"
        >
          {locatingGps ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              {t.locatingGps}
            </>
          ) : (
            <>
              <LocateFixed className="w-5 h-5" />
              {t.useCurrentLocation}
            </>
          )}
        </button>

        {/* GPS Success Confirmation */}
        {statusMsg && (
          <div
            role="status"
            className="flex items-center gap-2 p-3 rounded-xl bg-[#F1FAF4] border border-[#BFE0CB] text-xs font-semibold text-[#15693F]"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* 1. Automatic IP Fallback Confirmation ("Kya ye aapki location hai?" with Yes / Change) */}
        {ipCandidate && (
          <div className="p-4 rounded-xl bg-[#F1FAF4] border border-[#9FD0B3] space-y-3">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-5 h-5 text-[#15693F] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#141F17]">
                  {ipCandidate.outsideIndia
                    ? ipCandidate.rawLabel ||
                      getLocationLabel(ipCandidate.location, language)
                    : getLocationLabel(ipCandidate.location, language)}
                </p>
                <p className="text-xs text-[#2C3B31]">
                  {ipCandidate.outsideIndia
                    ? t.ipLocationOutsideIndiaNote
                    : t.ipLocationConfirmPrompt}
                </p>
              </div>
            </div>

            {!ipCandidate.outsideIndia && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleConfirmIpYes}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#15693F] rounded-lg hover:bg-[#115533] cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  {t.confirmYesBtn}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmIpChange}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#141F17] bg-white border border-[#CFE0D5] rounded-lg hover:bg-[#F7FCF9] cursor-pointer"
                >
                  {t.confirmChangeBtn}
                </button>
              </div>
            )}
          </div>
        )}

        {/* 2 & 3. Soft Amber Warning + Step-by-step Browser Location Help + Try Again Button (NEVER a red dead end) */}
        {gpsFailureReason && (
          <div
            role="status"
            className="p-4 rounded-xl bg-[#FFFBEB] border border-[#F3D8A8] text-[#92400E] space-y-2.5"
          >
            <div className="flex items-start gap-2.5">
              {gpsFailureReason === "offline" ? (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
              ) : (
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
              )}
              <p className="text-xs font-semibold leading-relaxed">
                {gpsFailureReason === "offline"
                  ? t.gpsOfflineNotice
                  : t.gpsSoftWarningTitle}
              </p>
            </div>

            {gpsFailureReason !== "offline" && (
              <div className="pl-6 space-y-1.5">
                <p className="text-xs font-semibold text-[#78350F]">
                  {t.gpsHelpTitle}
                </p>
                <ol className="list-decimal pl-4 space-y-1 text-xs text-[#92400E] leading-relaxed">
                  {t.gpsHelpSteps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
            )}

            <div className="pl-6 pt-1">
              <button
                type="button"
                onClick={handleUseGps}
                disabled={locatingGps || isOffline}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#B45309] rounded-lg hover:bg-[#92400E] disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {t.tryGpsAgainBtn}
              </button>
            </div>
          </div>
        )}

        {/* 4. Search Village / Town / District (Live 500ms Debounced Open-Meteo India Suggestions) */}
        <form onSubmit={handleImmediateSearch} className="space-y-2">
          <label className="text-xs font-semibold text-[#4A5A4F] block">
            {t.searchVillageLabel}
          </label>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#647469] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder={t.searchVillagePlaceholder}
                className="w-full min-h-[44px] pl-9 pr-3 py-2 text-sm bg-white border border-[#CFE0D5] rounded-xl text-[#141F17] placeholder:text-[#849689] focus:outline-none focus:ring-2 focus:ring-[#15693F]/25 focus:border-[#15693F]"
              />
            </div>
            <button
              type="submit"
              disabled={searching || isOffline || searchText.trim().length < 2}
              className="min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {searching ? "..." : t.searchButton}
            </button>
          </div>
          {searching && (
            <p className="text-xs text-[#15693F] inline-flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              {t.searchingPlacesHint}
            </p>
          )}
          {noSearchMatch && !searching && (
            <p className="text-xs text-[#92400E]">{t.noSearchMatch}</p>
          )}
        </form>

        {searchResults.length > 0 && (
          <div className="space-y-1.5 max-h-44 overflow-y-auto border border-[#EBF2ED] rounded-xl p-2 bg-[#F7FCF9]">
            {searchResults.map((hit) => (
              <button
                key={hit.id}
                type="button"
                onClick={() => applySearchHit(hit)}
                className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-white border border-transparent hover:border-[#CFE0D5] flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <MapPin className="w-4 h-4 text-[#15693F] shrink-0" />
                  <span className="text-sm font-medium text-[#141F17] truncate">
                    {hit.name}
                    {hit.district &&
                    hit.district.toLowerCase() !== hit.name.toLowerCase()
                      ? `, ${hit.district}`
                      : ""}
                    {hit.state ? `, ${hit.state}` : ""}
                  </span>
                </span>
                <span className="text-[11px] font-mono tabular-nums text-[#5E7064] shrink-0">
                  {hit.latitude.toFixed(2)}°N
                </span>
              </button>
            ))}
          </div>
        )}

        {/* 3 & 5. Manual State (28 States + 8 UTs) & District Dropdowns — Always Usable */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#EBF2ED]">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-[#4A5A4F]">
              {t.stateLabel}
            </span>
            <select
              ref={stateSelectRef}
              value={stateCode}
              onChange={(e) => handleStateChange(e.target.value)}
              className="min-h-[46px] px-3 py-2 text-sm font-medium bg-white border border-[#CFE0D5] rounded-xl text-[#141F17] focus:outline-none focus:ring-2 focus:ring-[#15693F]/25 focus:border-[#15693F]"
            >
              <optgroup label={t.statesGroupLabel}>
                {statesOnly.map((st) => (
                  <option key={st.code} value={st.code}>
                    {st.name[language]}
                  </option>
                ))}
              </optgroup>
              <optgroup label={t.utsGroupLabel}>
                {utsOnly.map((ut) => (
                  <option key={ut.code} value={ut.code}>
                    {ut.name[language]}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-[#4A5A4F]">
              {t.districtLabel} ({selectedState.districts.length})
            </span>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="min-h-[46px] px-3 py-2 text-sm font-medium bg-white border border-[#CFE0D5] rounded-xl text-[#141F17] focus:outline-none focus:ring-2 focus:ring-[#15693F]/25 focus:border-[#15693F]"
            >
              {selectedState.districts.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
              {!selectedState.districts.includes(district) && district && (
                <option value={district}>{district}</option>
              )}
            </select>
          </label>
        </div>

        {/* Regional Crops Preview for Selected State */}
        <div className="p-3.5 rounded-xl bg-[#F7FCF9] border border-[#DCE7DF] text-xs text-[#3F5346]">
          <span className="font-semibold text-[#15693F]">
            {t.regionalCropsPrefix}:{" "}
          </span>
          {regionalCrops.map((c) => c.label).join(" · ")}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#EBF2ED]">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 text-sm font-semibold text-[#4A5A4F] bg-white border border-[#DCE7DF] rounded-xl hover:bg-[#F2FAF5] cursor-pointer"
          >
            {t.closeLabel}
          </button>
          <button
            type="button"
            disabled={applying}
            onClick={handleApplyStateDistrict}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] disabled:opacity-60 cursor-pointer"
          >
            {applying && <Loader2 className="w-4 h-4 animate-spin" />}
            {t.applyLocation}
          </button>
        </div>
      </div>
    </div>
  );
}
