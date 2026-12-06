import type { FarmLocation } from "../types/kisan";
import { findStateByCode, matchStateByName } from "../data/indiaLocations";

export interface IndiaPlaceSuggestion {
  id: string;
  name: string;
  district: string;
  state: string;
  latitude: number;
  longitude: number;
}

export interface DetectedLocationResult {
  location: FarmLocation;
  source: "gps" | "ip";
  /** True when IP resolved to a non-Indian location (e.g. cloud preview proxy) */
  outsideIndia?: boolean;
  rawLabel?: string;
}

export type GpsFailureReason =
  | "denied"
  | "timeout"
  | "unavailable"
  | "unsupported"
  | "offline";

export interface GpsAttemptOutcome {
  ok: boolean;
  detected?: DetectedLocationResult;
  gpsFailureReason?: GpsFailureReason;
}

async function fetchJsonWithTimeout<T>(
  url: string,
  timeoutMs = 7000
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function mapRawPlaceToFarmLocation(raw: {
  village?: string;
  district?: string;
  state?: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
}): { location: FarmLocation; outsideIndia: boolean; rawLabel: string } {
  const cc = (raw.countryCode || "in").toLowerCase();
  const matchedByState = matchStateByName(raw.state || "");
  const isIndia = cc === "in" || Boolean(matchedByState);

  if (!isIndia || !matchedByState) {
    // Keep coordinates & raw place label cleanly, defaulting dropdown state to Bihar only if user wants to pick in India
    const fallbackState = findStateByCode("BR");
    const rawCity = (raw.district || raw.village || "Gaya").trim();
    const rawRegion = (raw.state || "").trim();
    return {
      location: {
        stateCode: fallbackState.code,
        stateName: fallbackState.name.en,
        district: fallbackState.districts[0],
        latitude: fallbackState.center[0],
        longitude: fallbackState.center[1],
        soilType: fallbackState.defaultSoil,
      },
      outsideIndia: true,
      rawLabel: [rawCity, rawRegion].filter(Boolean).join(", "),
    };
  }

  const cleanDistrict = (raw.district || raw.village || "")
    .replace(/\s+District$/i, "")
    .trim();

  const matchedDistrict =
    matchedByState.districts.find(
      (d) => d.toLowerCase() === cleanDistrict.toLowerCase()
    ) ??
    matchedByState.districts.find(
      (d) =>
        cleanDistrict.length >= 3 &&
        (d.toLowerCase().includes(cleanDistrict.toLowerCase()) ||
          cleanDistrict.toLowerCase().includes(d.toLowerCase()))
    ) ??
    (cleanDistrict || matchedByState.districts[0]);

  const cleanVillage =
    raw.village &&
    raw.village.trim().toLowerCase() !== matchedDistrict.toLowerCase()
      ? raw.village.trim()
      : undefined;

  return {
    location: {
      stateCode: matchedByState.code,
      stateName: matchedByState.name.en,
      district: matchedDistrict,
      village: cleanVillage,
      latitude: raw.latitude,
      longitude: raw.longitude,
      soilType: matchedByState.defaultSoil,
    },
    outsideIndia: false,
    rawLabel: [cleanVillage, matchedDistrict, matchedByState.name.en]
      .filter(Boolean)
      .join(", "),
  };
}

/**
 * Reverse-geocodes GPS coordinates via Nominatim (/api/reverse-geocode, free) to fill state and district.
 */
export async function reverseGeocodeCoords(
  latitude: number,
  longitude: number
): Promise<DetectedLocationResult> {
  const json = await fetchJsonWithTimeout<{
    village?: string;
    district?: string;
    state?: string;
    countryCode?: string;
  }>(
    `/api/reverse-geocode?lat=${encodeURIComponent(
      latitude
    )}&lon=${encodeURIComponent(longitude)}`,
    8000
  );

  const mapped = mapRawPlaceToFarmLocation({
    village: json.village,
    district: json.district,
    state: json.state,
    countryCode: json.countryCode,
    latitude,
    longitude,
  });

  return {
    location: mapped.location,
    source: "gps",
    outsideIndia: mapped.outsideIndia,
    rawLabel: mapped.rawLabel,
  };
}

/**
 * Free IP-based location fallback (no API key):
 * 1. Browser direct https://ipwho.is/ (gets farmer's real IP)
 * 2. Browser direct https://ipapi.co/json/
 * 3. Server proxy /api/ip-location (uses x-forwarded-for if browser CORS/adblocker blocks direct calls)
 * If coordinates are returned inside India, refines district/state via free Nominatim reverse geocoding.
 */
export async function detectLocationViaIp(): Promise<DetectedLocationResult | null> {
  let raw: {
    city?: string;
    region?: string;
    countryCode?: string;
    latitude?: number;
    longitude?: number;
  } | null = null;

  // Attempt 1: ipwho.is (free, HTTPS, CORS-enabled, no key)
  try {
    const data = await fetchJsonWithTimeout<{
      success?: boolean;
      city?: string;
      region?: string;
      country_code?: string;
      latitude?: number;
      longitude?: number;
    }>("https://ipwho.is/", 6000);
    if (
      data &&
      data.success !== false &&
      typeof data.latitude === "number" &&
      typeof data.longitude === "number"
    ) {
      raw = {
        city: data.city,
        region: data.region,
        countryCode: data.country_code,
        latitude: data.latitude,
        longitude: data.longitude,
      };
    }
  } catch {
    // Try ipapi.co next
  }

  // Attempt 2: ipapi.co (free, HTTPS, CORS-enabled, no key)
  if (!raw) {
    try {
      const data = await fetchJsonWithTimeout<{
        error?: boolean;
        city?: string;
        region?: string;
        country_code?: string;
        latitude?: number;
        longitude?: number;
      }>("https://ipapi.co/json/", 6000);
      if (
        data &&
        !data.error &&
        typeof data.latitude === "number" &&
        typeof data.longitude === "number"
      ) {
        raw = {
          city: data.city,
          region: data.region,
          countryCode: data.country_code,
          latitude: data.latitude,
          longitude: data.longitude,
        };
      }
    } catch {
      // Try server proxy next
    }
  }

  // Attempt 3: Server-side proxy /api/ip-location
  if (!raw) {
    try {
      const data = await fetchJsonWithTimeout<{
        city?: string;
        region?: string;
        countryCode?: string;
        latitude?: number;
        longitude?: number;
      }>("/api/ip-location", 7000);
      if (
        typeof data.latitude === "number" &&
        typeof data.longitude === "number"
      ) {
        raw = data;
      }
    } catch {
      return null;
    }
  }

  if (
    !raw ||
    typeof raw.latitude !== "number" ||
    typeof raw.longitude !== "number"
  ) {
    return null;
  }

  // If IP coordinates are in India, refine exact district/state with free Nominatim reverse geocode
  const cc = (raw.countryCode || "").toLowerCase();
  if (cc === "in") {
    try {
      const refined = await reverseGeocodeCoords(raw.latitude, raw.longitude);
      return {
        ...refined,
        source: "ip",
      };
    } catch {
      // Fall back to ipwho.is / ipapi.co city & region directly
    }
  }

  const mapped = mapRawPlaceToFarmLocation({
    district: raw.city,
    state: raw.region,
    countryCode: raw.countryCode,
    latitude: raw.latitude,
    longitude: raw.longitude,
  });

  return {
    location: mapped.location,
    source: "ip",
    outsideIndia: mapped.outsideIndia,
    rawLabel: mapped.rawLabel,
  };
}

/**
 * Full GPS flow:
 * 1. Tries browser GPS with a strict 10-second timeout.
 * 2. On GPS success -> reverse-geocodes via free Nominatim to fill state & district.
 * 3. On GPS denial, block, iframe restriction, unavailability, or 10s timeout ->
 *    automatically falls back to free IP-based location (ipwho.is / ipapi.co) so the UI can ask
 *    "Kya ye aapki location hai?" with Yes / Change buttons.
 */
export async function detectLocationWithFallback(
  isOffline: boolean
): Promise<GpsAttemptOutcome> {
  if (isOffline) {
    return { ok: false, gpsFailureReason: "offline" };
  }

  const tryGps = (): Promise<{
    coords?: { latitude: number; longitude: number };
    reason?: GpsFailureReason;
  }> =>
    new Promise((resolve) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        resolve({ reason: "unsupported" });
        return;
      }

      let settled = false;
      // Guard timeout at 10s even if an iframe silently hangs getCurrentPosition
      const hardTimer = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve({ reason: "timeout" });
        }
      }, 10000);

      try {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            if (settled) return;
            settled = true;
            clearTimeout(hardTimer);
            resolve({
              coords: {
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
              },
            });
          },
          (err) => {
            if (settled) return;
            settled = true;
            clearTimeout(hardTimer);
            if (err.code === 1) {
              resolve({ reason: "denied" });
            } else if (err.code === 3) {
              resolve({ reason: "timeout" });
            } else {
              resolve({ reason: "unavailable" });
            }
          },
          { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
        );
      } catch {
        if (!settled) {
          settled = true;
          clearTimeout(hardTimer);
          resolve({ reason: "unavailable" });
        }
      }
    });

  const gpsRes = await tryGps();
  if (gpsRes.coords) {
    try {
      const detected = await reverseGeocodeCoords(
        gpsRes.coords.latitude,
        gpsRes.coords.longitude
      );
      return { ok: true, detected };
    } catch {
      // Reverse geocode failed — try IP fallback cleanly
    }
  }

  const reason = gpsRes.reason ?? "unavailable";
  const ipDetected = await detectLocationViaIp();
  if (ipDetected) {
    return {
      ok: true,
      detected: ipDetected,
      gpsFailureReason: reason,
    };
  }

  return {
    ok: false,
    gpsFailureReason: reason,
  };
}

/**
 * Live India-restricted place search via free Open-Meteo Geocoding API (no key),
 * with /api/geocode fallback for tiny rural villages.
 */
export async function searchIndiaPlacesOpenMeteo(
  query: string
): Promise<IndiaPlaceSuggestion[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const results: IndiaPlaceSuggestion[] = [];

  try {
    const omUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      q
    )}&count=8&language=en&format=json&countryCode=IN`;
    const omData = await fetchJsonWithTimeout<{
      results?: Array<{
        id: number;
        name: string;
        admin1?: string;
        admin2?: string;
        country_code?: string;
        latitude: number;
        longitude: number;
      }>;
    }>(omUrl, 6000);

    for (const item of omData.results ?? []) {
      if (item.country_code && item.country_code !== "IN") continue;
      results.push({
        id: `om-${item.id}`,
        name: item.name,
        district: item.admin2 || item.name,
        state: item.admin1 || "",
        latitude: item.latitude,
        longitude: item.longitude,
      });
    }
  } catch {
    // Fall back to server /api/geocode below
  }

  if (results.length === 0) {
    try {
      const data = await fetchJsonWithTimeout<{
        results?: IndiaPlaceSuggestion[];
      }>(`/api/geocode?q=${encodeURIComponent(q)}`, 7000);
      return data.results ?? [];
    } catch {
      return [];
    }
  }

  return results;
}
