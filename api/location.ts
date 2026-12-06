import {
  type ApiRequest,
  type ApiResponse,
  enforceMethod,
  getHeader,
  getQueryParam,
} from "../server-lib/gemini.js";

const IPV4_REGEX = /^(\d{1,3}\.){3}\d{1,3}$/;
const IPV6_REGEX = /^[0-9a-fA-F:]{2,45}$/;

function isSafePublicIp(ip: string): boolean {
  if (!ip) return false;
  if (IPV4_REGEX.test(ip)) {
    const parts = ip.split(".").map(Number);
    if (parts.some((p) => Number.isNaN(p) || p < 0 || p > 255)) return false;
    const [a, b] = parts;
    if (a === 10 || a === 127 || a === 0) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    return true;
  }
  if (IPV6_REGEX.test(ip) && ip.includes(":")) {
    const lower = ip.toLowerCase();
    if (
      lower === "::1" ||
      lower.startsWith("fe80:") ||
      lower.startsWith("fc") ||
      lower.startsWith("fd")
    ) {
      return false;
    }
    return true;
  }
  return false;
}

async function handleGeocode(req: ApiRequest, res: ApiResponse) {
  try {
    const q = getQueryParam(req, "q").trim().slice(0, 120);
    if (!q || q.length < 2) {
      res.status(400).json({ error: "Enter at least 2 characters to search." });
      return;
    }

    const results: Array<{
      id: string;
      name: string;
      district: string;
      state: string;
      latitude: number;
      longitude: number;
    }> = [];

    // Primary: Open-Meteo Geocoding filtered to India
    try {
      const omUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        q
      )}&count=8&language=en&format=json&countryCode=IN`;
      const omRes = await fetch(omUrl);
      if (omRes.ok) {
        const omData = (await omRes.json()) as {
          results?: Array<{
            id: number;
            name: string;
            admin1?: string;
            admin2?: string;
            country_code?: string;
            latitude: number;
            longitude: number;
          }>;
        };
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
      }
    } catch {
      // Fallback to Nominatim below
    }

    // Supplement with OpenStreetMap Nominatim for rural Indian villages/tehsils if Open-Meteo returned fewer than 4 matches
    if (results.length < 4) {
      try {
        const nomUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=in&limit=6&q=${encodeURIComponent(
          q
        )}`;
        const nomRes = await fetch(nomUrl, {
          headers: {
            "User-Agent": "KisanVision-Agritech/1.0 (https://kisanvision.local)",
            Accept: "application/json",
          },
        });
        if (nomRes.ok) {
          const nomData = (await nomRes.json()) as Array<{
            place_id: number;
            name?: string;
            display_name: string;
            lat: string;
            lon: string;
            address?: {
              village?: string;
              town?: string;
              city?: string;
              county?: string;
              state_district?: string;
              state?: string;
            };
          }>;
          for (const item of nomData) {
            const addr = item.address ?? {};
            const placeName =
              addr.village ||
              addr.town ||
              addr.city ||
              item.name ||
              item.display_name.split(",")[0];
            const district = (
              addr.state_district ||
              addr.county ||
              addr.city ||
              placeName
            ).replace(/\s+District$/i, "");
            const state = addr.state || "";
            const lat = Number(item.lat);
            const lon = Number(item.lon);
            if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
            const duplicate = results.some(
              (r) =>
                r.name.toLowerCase() === placeName.toLowerCase() &&
                r.state.toLowerCase() === state.toLowerCase()
            );
            if (!duplicate) {
              results.push({
                id: `nom-${item.place_id}`,
                name: placeName,
                district,
                state,
                latitude: lat,
                longitude: lon,
              });
            }
          }
        }
      } catch {
        // Ignore Nominatim timeout cleanly
      }
    }

    res.status(200).json({ results: results.slice(0, 8) });
  } catch {
    res.status(500).json({ error: "Location search failed. Please try again." });
  }
}

async function handleReverseGeocode(req: ApiRequest, res: ApiResponse) {
  try {
    const lat = Number(getQueryParam(req, "lat"));
    const lon = Number(getQueryParam(req, "lon"));
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      res
        .status(400)
        .json({ error: "Valid latitude and longitude are required." });
      return;
    }

    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&addressdetails=1&accept-language=en`;
    const nomRes = await fetch(url, {
      headers: {
        "User-Agent": "KisanVision-Agritech/1.0 (https://kisanvision.local)",
        Accept: "application/json",
      },
    });
    if (!nomRes.ok) {
      res.status(502).json({ error: "Reverse geocoding service unavailable." });
      return;
    }
    const data = (await nomRes.json()) as {
      address?: {
        village?: string;
        hamlet?: string;
        suburb?: string;
        town?: string;
        city?: string;
        county?: string;
        state_district?: string;
        state?: string;
        country_code?: string;
      };
    };

    const addr = data.address ?? {};
    const village = addr.village || addr.hamlet || addr.town || addr.suburb || "";
    const rawDistrict =
      addr.state_district || addr.county || addr.city || addr.town || "Gaya";
    const district = rawDistrict.replace(/\s+District$/i, "").trim();
    const state = (addr.state || "Bihar").trim();

    res.status(200).json({
      village,
      district,
      state,
      countryCode: addr.country_code || "in",
      latitude: lat,
      longitude: lon,
    });
  } catch {
    res
      .status(500)
      .json({ error: "Could not identify district from GPS coordinates." });
  }
}

async function handleIpLocation(req: ApiRequest, res: ApiResponse) {
  try {
    const xff = getHeader(req, "x-forwarded-for").split(",")[0].trim();
    const validPublicIp = isSafePublicIp(xff) ? xff : "";

    // Try ipwho.is first (free, no key)
    try {
      const url = validPublicIp
        ? `https://ipwho.is/${encodeURIComponent(validPublicIp)}`
        : "https://ipwho.is/";
      const r = await fetch(url);
      if (r.ok) {
        const d = (await r.json()) as {
          success?: boolean;
          city?: string;
          region?: string;
          country_code?: string;
          latitude?: number;
          longitude?: number;
        };
        if (
          d.success !== false &&
          typeof d.latitude === "number" &&
          typeof d.longitude === "number"
        ) {
          res.status(200).json({
            city: d.city || "",
            region: d.region || "",
            countryCode: d.country_code || "",
            latitude: d.latitude,
            longitude: d.longitude,
          });
          return;
        }
      }
    } catch {
      // Fallback to ipapi.co below
    }

    // Fallback: ipapi.co (free, no key)
    const ipapiUrl = validPublicIp
      ? `https://ipapi.co/${encodeURIComponent(validPublicIp)}/json/`
      : "https://ipapi.co/json/";
    const r2 = await fetch(ipapiUrl, {
      headers: { "User-Agent": "KisanVision-Agritech/1.0" },
    });
    if (r2.ok) {
      const d2 = (await r2.json()) as {
        error?: boolean;
        city?: string;
        region?: string;
        country_code?: string;
        latitude?: number;
        longitude?: number;
      };
      if (
        !d2.error &&
        typeof d2.latitude === "number" &&
        typeof d2.longitude === "number"
      ) {
        res.status(200).json({
          city: d2.city || "",
          region: d2.region || "",
          countryCode: d2.country_code || "",
          latitude: d2.latitude,
          longitude: d2.longitude,
        });
        return;
      }
    }

    res.status(502).json({ error: "IP location service unavailable." });
  } catch {
    res.status(500).json({ error: "Could not detect approximate location." });
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, "GET")) return;

  const action = getQueryParam(req, "action").toLowerCase();
  const urlPath = (req.url ?? "").toLowerCase();

  if (action === "reverse-geocode" || urlPath.includes("reverse-geocode")) {
    await handleReverseGeocode(req, res);
    return;
  }

  if (action === "ip-location" || urlPath.includes("ip-location")) {
    await handleIpLocation(req, res);
    return;
  }

  await handleGeocode(req, res);
}
