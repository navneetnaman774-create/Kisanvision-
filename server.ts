import "dotenv/config";
import express, { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

type SupportedLang = "en" | "hi" | "hinglish";

function languageInstruction(lang: string): string {
  if (lang === "hi") {
    return "STRICT LANGUAGE RULE: Write EVERY human-readable field in PURE HINDI using Devanagari script ONLY (देवनागरी लिपि). Do NOT use English words or Roman Hindi except for the Latin scientificName field.";
  }
  if (lang === "hinglish") {
    return "STRICT LANGUAGE RULE: Write EVERY human-readable field in natural ROMAN HINDI (Hinglish, Hindi written using English A-Z letters ONLY, zero Devanagari script). Keep scientificName in Latin.";
  }
  return "STRICT LANGUAGE RULE: Write EVERY human-readable field in simple, clear, everyday English suitable for farmers. Keep scientificName in Latin.";
}

function isQuotaOrRateLimitError(error: unknown, status: number, rawMessage: string): boolean {
  const lower = rawMessage.toLowerCase();
  const errCode = String((error as { code?: unknown })?.code ?? "").toLowerCase();
  return (
    status === 429 ||
    lower.includes("resource_exhausted") ||
    lower.includes("quota") ||
    lower.includes("rate limit") ||
    lower.includes("too many requests") ||
    errCode.includes("429")
  );
}

function getApiErrorDetails(error: unknown): {
  status: number;
  message: string;
  code: string;
  retryAfterSeconds?: number;
} {
  const err = error as { status?: number; code?: number; message?: string };
  const status =
    typeof err?.status === "number" && err.status >= 400 && err.status < 600
      ? err.status
      : typeof err?.code === "number" && err.code >= 400 && err.code < 600
        ? err.code
        : 500;
  const rawMessage = err?.message || "Unexpected server error while calling Gemini API.";
  if (
    rawMessage.includes("API_KEY_INVALID") ||
    rawMessage.includes("API key not valid") ||
    status === 403
  ) {
    return {
      status: 403,
      code: "API_KEY_INVALID",
      message:
        "Gemini API key is missing or invalid. Please verify your API key in Settings > Secrets.",
    };
  }
  if (isQuotaOrRateLimitError(error, status, rawMessage)) {
    return {
      status: 429,
      code: "QUOTA_EXCEEDED",
      retryAfterSeconds: 30,
      message: "API quota reached temporarily. Please wait a moment and try again.",
    };
  }
  return { status, code: "UPSTREAM_ERROR", message: rawMessage };
}

// Exponential backoff on 429 / quota / rate limit / transient 5xx: 2s, 4s, 8s (max 3 retries)
const RETRY_DELAYS_MS = [2000, 4000, 8000];

function getRetriesForRequest(req: Request, defaultRetries = 3): number {
  return req.header("X-Client-Managed-Retry") === "1" ? 0 : defaultRetries;
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
  let lastError: unknown;
  const retries = Math.min(Math.max(0, maxRetries), RETRY_DELAYS_MS.length);
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const details = getApiErrorDetails(err);
      if (details.status === 400 || details.status === 403 || details.status === 404) {
        throw err;
      }
      if (attempt < retries) {
        const delayMs = RETRY_DELAYS_MS[attempt] ?? 2000 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }
  throw lastError;
}

const app = express();
app.use(express.json({ limit: "15mb" }));

// 1. Any-Plant Crop Doctor Diagnosis (Up to 3 Photos + Auto Plant ID + Full Structured JSON + Live Weather/Location Context)
app.post("/api/diagnose", async (req: Request, res: Response) => {
  try {
    const {
      imageBase64,
      mimeType = "image/jpeg",
      images,
      language = "hinglish",
      cropHint = "",
      location = "Gaya, Bihar",
      soilType = "",
      soilHealthSummary = "",
      weatherSummary = "",
      acreage = 2,
    } = req.body as {
      imageBase64?: string;
      mimeType?: string;
      images?: Array<{ imageBase64: string; mimeType?: string }>;
      language?: SupportedLang;
      cropHint?: string;
      location?: string;
      soilType?: string;
      soilHealthSummary?: string;
      weatherSummary?: string;
      acreage?: number;
    };

    const allowedMimes = ["image/jpeg", "image/png", "image/webp", "image/heic"];

    // Support up to 3 photos (leaf + fruit + whole plant) as well as single legacy imageBase64
    const normalizedImages: Array<{ data: string; mimeType: string }> = [];
    if (Array.isArray(images) && images.length > 0) {
      for (const img of images.slice(0, 3)) {
        if (img && typeof img.imageBase64 === "string" && img.imageBase64.length > 20) {
          normalizedImages.push({
            data: img.imageBase64,
            mimeType: allowedMimes.includes(img.mimeType || "")
              ? (img.mimeType as string)
              : "image/jpeg",
          });
        }
      }
    } else if (imageBase64 && typeof imageBase64 === "string" && imageBase64.length > 20) {
      normalizedImages.push({
        data: imageBase64,
        mimeType: allowedMimes.includes(mimeType) ? mimeType : "image/jpeg",
      });
    }

    if (normalizedImages.length === 0) {
      res.status(400).json({ error: "Please upload or take at least one plant photo first." });
      return;
    }

    const safeAcreage = Math.max(0.25, Math.min(500, Number(acreage) || 2));

    const promptText = [
      "You are KisanVision, a senior Indian plant pathologist, horticulturist, and sustainable smallholder farming advisor.",
      `Examine ALL ${normalizedImages.length} uploaded photo(s) carefully. The photo(s) can be ANY plant grown in India: fruit trees (guava/amrud, mango, banana, papaya, lemon/citrus, pomegranate, apple, litchi, grapes), vegetables (tomato, brinjal, chilli, potato, okra, onion, cucurbits), cereals (paddy/dhaan, wheat, maize, millets), pulses, oilseeds, sugarcane, cotton, spices, medicinal plants, or flowers — showing leaf, fruit, stem, root, or whole plant.`,
      "STEP 1 — IMAGE CLARITY CHECK:",
      "- Set isPhotoClear to false if the photo(s) are blurry, out of focus, too dark, heavily obstructed, or do NOT show a real plant/crop/tree/fruit/leaf/stem/root. When unclear, set problemType to 'Unclear', confidencePercent below 55, explain clearly in imageQualityNote, and provide 3 practical photoTips.",
      "- Set isPhotoClear to true if plant tissue and symptoms are clearly visible (photoTips can be empty).",
      "STEP 2 — AUTO PLANT IDENTIFICATION:",
      "- Always identify the plant/crop automatically from the photo(s) in cropName (using farmer-friendly local + common name in the requested language, e.g., 'Amrud (Guava)' in Hinglish, 'अमरूद' in Hindi, 'Guava (Amrud)' in English) and estimate plantConfidencePercent (0-100). Treat cropHint ONLY as a helpful hint — if the user explicitly corrected/provided cropHint, respect it unless visually impossible.",
      "- State clearly which part is visible in plantPartShown (e.g., Leaf, Fruit, Stem, Root, Whole Plant, or Leaf + Fruit).",
      "STEP 3 — FULL STRUCTURED DIAGNOSIS:",
      "- Classify severity strictly as: Healthy, Low (mild), Moderate, or High (severe).",
      "- Classify problemType strictly as one of: Disease, Pest, Nutrient Deficiency, Water Stress, Sunburn, Healthy, Unclear.",
      "- If the plant looks healthy, set isHealthy=true, severity='Healthy', problemType='Healthy', and provide practical preventive care tips.",
      "- Provide confidencePercent (0-100) and top 2 alternatePossibilities (empty array if Healthy or Unclear).",
      "- Explain clearly in whyItHappened (kyon hua) the exact biological/environmental cause (fungus, bacteria, virus, insect, wrong watering, soil nutrient deficiency, weather, humidity, heat, poor drainage) tailored to the farmer's live location, soil, and weather.",
      "- Explain spreadAndRisk: how it spreads and what yield/plant loss happens if ignored.",
      "- Provide step-by-step HOW TO FIX:",
      "  (a) immediateAction: exact steps to do today.",
      "  (b) organicTreatments (2-3 items): Indian farmer-accessible organic cures (Neem oil, Jeevamrit, sour buttermilk/chhachh, cow urine/Neemastra, Trichoderma viride, Pseudomonas, Beauveria, wood ash, baking soda, pheromone/yellow sticky traps) with exact dosage per liter AND per acre, preparation, frequency, and realistic estimatedCostInr per acre.",
      "  (c) chemicalOption: set needed=true ONLY when severity is 'High' (severe). When needed=false, still fill short strings noting it is not required at this stage. Whenever needed=true, give exact medicineName, dosage, preHarvestSafetyGap, and a clear safetyWarning (gloves, mask, KVK confirmation).",
      "  (d) nutrientCorrection & irrigationGuidance: specific soil/nutrient and watering fixes.",
      "  (e) pruningAndSanitation: removing infected leaves/fruits/branches and field hygiene.",
      "- Provide preventionSteps (3 concise tips for next season), recoveryTimeline (realistic days/weeks), rescanAfterDays (usually 7, or 14 if healthy), and estimatedTotalCostInr (total organic treatment cost per acre in INR).",
      "- Craft a warm, clear 3-4 sentence voiceSummary suitable for audio playback covering the plant, problem, cause, and immediate cure.",
      `LIVE FARM CONTEXT: Location = ${String(location).slice(0, 120)}${soilType ? `, Soil = ${String(soilType).slice(0, 60)}` : ""}${soilHealthSummary ? `, Soil Health Card = ${String(soilHealthSummary).slice(0, 200)}` : ""}${weatherSummary ? `, Live Weather = ${String(weatherSummary).slice(0, 220)}` : ""}, Farm size = ${safeAcreage} acres${cropHint ? `, Farmer plant hint = ${String(cropHint).slice(0, 80)}` : ""}.`,
      "Estimate realistic sustainabilityImpact per acre (waterSavedLitersPerAcre 1000-6500, chemicalPesticideAvoidedGramsPerAcre 150-950, estimatedYieldProtectedPercent 8-42, estimatedIncomeProtectedInrPerAcre 3500-28000, co2eAvoidedKgPerAcre 8-48).",
      "Keep enum fields `severity` (Healthy|Low|Moderate|High) and `problemType` (Disease|Pest|Nutrient Deficiency|Water Stress|Sunburn|Healthy|Unclear) strictly in English enum values.",
      languageInstruction(language),
    ].join("\n");

    const contentParts = [
      ...normalizedImages.map((img) => ({
        inlineData: {
          mimeType: img.mimeType,
          data: img.data,
        },
      })),
      { text: promptText },
    ];

    const response = await withRetry(
      () =>
        ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: {
            parts: contentParts,
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                cropName: { type: Type.STRING },
                plantConfidencePercent: { type: Type.INTEGER },
                plantPartShown: { type: Type.STRING },
                conditionName: { type: Type.STRING },
                problemType: {
                  type: Type.STRING,
                  enum: [
                    "Disease",
                    "Pest",
                    "Nutrient Deficiency",
                    "Water Stress",
                    "Sunburn",
                    "Healthy",
                    "Unclear",
                  ],
                },
                scientificName: { type: Type.STRING },
                isHealthy: { type: Type.BOOLEAN },
                isPhotoClear: { type: Type.BOOLEAN },
                imageQualityNote: { type: Type.STRING },
                photoTips: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                severity: {
                  type: Type.STRING,
                  enum: ["Healthy", "Low", "Moderate", "High"],
                },
                confidencePercent: { type: Type.INTEGER },
                alternatePossibilities: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      probabilityPercent: { type: Type.INTEGER },
                      note: { type: Type.STRING },
                    },
                    required: ["name", "probabilityPercent", "note"],
                  },
                },
                visualSymptoms: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                whyItHappened: { type: Type.STRING },
                spreadAndRisk: { type: Type.STRING },
                immediateAction: { type: Type.STRING },
                organicTreatments: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      dosage: { type: Type.STRING },
                      preparation: { type: Type.STRING },
                      frequency: { type: Type.STRING },
                      estimatedCostInr: { type: Type.INTEGER },
                    },
                    required: [
                      "name",
                      "dosage",
                      "preparation",
                      "frequency",
                      "estimatedCostInr",
                    ],
                  },
                },
                chemicalOption: {
                  type: Type.OBJECT,
                  properties: {
                    needed: { type: Type.BOOLEAN },
                    medicineName: { type: Type.STRING },
                    dosage: { type: Type.STRING },
                    preHarvestSafetyGap: { type: Type.STRING },
                    safetyWarning: { type: Type.STRING },
                  },
                  required: [
                    "needed",
                    "medicineName",
                    "dosage",
                    "preHarvestSafetyGap",
                    "safetyWarning",
                  ],
                },
                lowCostConventionalBackup: { type: Type.STRING },
                nutrientCorrection: { type: Type.STRING },
                irrigationGuidance: { type: Type.STRING },
                pruningAndSanitation: { type: Type.STRING },
                preventionSteps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                recoveryTimeline: { type: Type.STRING },
                rescanAfterDays: { type: Type.INTEGER },
                estimatedTotalCostInr: { type: Type.INTEGER },
                voiceSummary: { type: Type.STRING },
                sustainabilityImpact: {
                  type: Type.OBJECT,
                  properties: {
                    waterSavedLitersPerAcre: { type: Type.INTEGER },
                    chemicalPesticideAvoidedGramsPerAcre: { type: Type.INTEGER },
                    estimatedYieldProtectedPercent: { type: Type.INTEGER },
                    estimatedIncomeProtectedInrPerAcre: { type: Type.INTEGER },
                    co2eAvoidedKgPerAcre: { type: Type.INTEGER },
                  },
                  required: [
                    "waterSavedLitersPerAcre",
                    "chemicalPesticideAvoidedGramsPerAcre",
                    "estimatedYieldProtectedPercent",
                    "estimatedIncomeProtectedInrPerAcre",
                    "co2eAvoidedKgPerAcre",
                  ],
                },
              },
              required: [
                "cropName",
                "plantConfidencePercent",
                "plantPartShown",
                "conditionName",
                "problemType",
                "scientificName",
                "isHealthy",
                "isPhotoClear",
                "imageQualityNote",
                "photoTips",
                "severity",
                "confidencePercent",
                "alternatePossibilities",
                "visualSymptoms",
                "whyItHappened",
                "spreadAndRisk",
                "immediateAction",
                "organicTreatments",
                "chemicalOption",
                "lowCostConventionalBackup",
                "nutrientCorrection",
                "irrigationGuidance",
                "pruningAndSanitation",
                "preventionSteps",
                "recoveryTimeline",
                "rescanAfterDays",
                "estimatedTotalCostInr",
                "voiceSummary",
                "sustainabilityImpact",
              ],
            },
          },
        }),
      getRetriesForRequest(req)
    );

    const parsed = JSON.parse((response.text ?? "{}").trim());
    res.json({ diagnosis: parsed });
  } catch (error) {
    const details = getApiErrorDetails(error);
    res.status(details.status).json({
      error: details.message,
      code: details.code,
      retryAfterSeconds: details.retryAfterSeconds,
    });
  }
});

// 2. Live Re-Translation of Existing AI Diagnosis or Advisor Messages (no re-scanning needed!)
app.post("/api/translate-content", async (req: Request, res: Response) => {
  try {
    const { type, payload, targetLanguage = "hinglish" } = req.body as {
      type?: "diagnosis" | "messages" | "fasal" | "keet" | "soil";
      payload?: unknown;
      targetLanguage?: SupportedLang;
    };

    const allowedTypes = ["diagnosis", "messages", "fasal", "keet", "soil"];
    if (!payload || !type || !allowedTypes.includes(type)) {
      res.status(400).json({ error: "Invalid translation payload." });
      return;
    }

    if (type !== "messages") {
      const enumNote =
        type === "diagnosis"
          ? "Preserve ALL numeric values, booleans, JSON keys, `scientificName`, the exact `severity` enum (`Healthy` | `Low` | `Moderate` | `High`), and the exact `problemType` enum (`Disease` | `Pest` | `Nutrient Deficiency` | `Water Stress` | `Sunburn` | `Healthy` | `Unclear`) unchanged."
          : type === "fasal"
            ? "Preserve ALL numeric values, JSON keys, `season` (`Kharif`|`Rabi`|`Zaid`), `waterAvailability` (`rain-fed`|`tube-well`|`canal`), and each crop's exact `riskLevel` enum (`Low`|`Moderate`|`High`) unchanged."
            : type === "keet"
              ? "Preserve ALL numeric values, booleans, JSON keys, `scientificName`, and exact `verdict` enum (`Harmful`|`Beneficial`|`Neutral`) unchanged."
              : "Preserve ALL numeric values, booleans, and JSON keys unchanged. Translate every human-readable string (cropName, deficiencies, fertilizerPlan items, organicAlternatives, voiceSummary).";

      const prompt = [
        "Translate ALL human-readable text fields in this agricultural JSON object into the target language cleanly and accurately.",
        enumNote,
        languageInstruction(targetLanguage),
        `Input JSON:\n${JSON.stringify(payload)}`,
      ].join("\n");

      const response = await withRetry(
        () =>
          ai.models.generateContent({
            model: "gemini-3.1-flash-lite",
            contents: prompt,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
              responseMimeType: "application/json",
            },
          }),
        getRetriesForRequest(req)
      );
      const translated = JSON.parse((response.text ?? "{}").trim());
      res.json({ translated });
      return;
    }

    // type === "messages"
    const prompt = [
      "Translate every item's `text` field in this JSON array of chat messages into the target language. Keep `id`, `role`, and `timestamp` identical.",
      languageInstruction(targetLanguage),
      `Input JSON:\n${JSON.stringify(payload)}`,
    ].join("\n");

    const response = await withRetry(
      () =>
        ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: prompt,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  role: { type: Type.STRING, enum: ["user", "model"] },
                  text: { type: Type.STRING },
                  timestamp: { type: Type.STRING },
                },
                required: ["id", "role", "text", "timestamp"],
              },
            },
          },
        }),
      getRetriesForRequest(req)
    );
    const translated = JSON.parse((response.text ?? "[]").trim());
    res.json({ translated });
  } catch (error) {
    const details = getApiErrorDetails(error);
    res.status(details.status).json({
      error: details.message,
      code: details.code,
      retryAfterSeconds: details.retryAfterSeconds,
    });
  }
});

// 3. All-India Village / Town / District Geocoding (Open-Meteo India + Nominatim fallback)
app.get("/api/geocode", async (req: Request, res: Response) => {
  try {
    const q = String(req.query.q ?? "").trim();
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

    res.json({ results: results.slice(0, 8) });
  } catch {
    res.status(500).json({ error: "Location search failed. Please try again." });
  }
});

// 4. Reverse Geocoding for Browser GPS -> Village, District, State
app.get("/api/reverse-geocode", async (req: Request, res: Response) => {
  try {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      res.status(400).json({ error: "Valid latitude and longitude are required." });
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

    res.json({
      village,
      district,
      state,
      countryCode: addr.country_code || "in",
      latitude: lat,
      longitude: lon,
    });
  } catch {
    res.status(500).json({ error: "Could not identify district from GPS coordinates." });
  }
});

// 4b. Free IP-Based Location Fallback (ipwho.is -> ipapi.co, no API key)
app.get("/api/ip-location", async (req: Request, res: Response) => {
  try {
    const xff = String(req.headers["x-forwarded-for"] ?? "")
      .split(",")[0]
      .trim();
    const isValidPublicIp =
      xff.length >= 7 &&
      !xff.startsWith("127.") &&
      !xff.startsWith("10.") &&
      !xff.startsWith("192.168.") &&
      xff !== "::1";

    // Try ipwho.is first (free, no key)
    try {
      const url = isValidPublicIp
        ? `https://ipwho.is/${encodeURIComponent(xff)}`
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
          res.json({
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
    const ipapiUrl = isValidPublicIp
      ? `https://ipapi.co/${encodeURIComponent(xff)}/json/`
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
        res.json({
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
});

// 5. Live Climate & Smart Irrigation Advisory (Open-Meteo real weather + Gemini reasoning)
app.post("/api/climate-advisory", async (req: Request, res: Response) => {
  try {
    const {
      locationName = "Gaya, Bihar",
      latitude = 24.7969,
      longitude = 85.0039,
      crop = "Paddy Rice",
      soilType = "Alluvial Loam",
      language = "hinglish",
    } = req.body as {
      locationName?: string;
      latitude?: number;
      longitude?: number;
      crop?: string;
      soilType?: string;
      language?: SupportedLang;
    };

    const lat = Number(latitude);
    const lon = Number(longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      res.status(400).json({ error: "Valid geographic coordinates are required." });
      return;
    }

    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,et0_fao_evapotranspiration,wind_speed_10m_max&timezone=auto&forecast_days=5`;

    const weatherRes = await fetch(weatherUrl);
    if (!weatherRes.ok) {
      res.status(502).json({ error: "Could not fetch live weather from Open-Meteo." });
      return;
    }
    const weatherData = (await weatherRes.json()) as {
      current?: {
        temperature_2m: number;
        relative_humidity_2m: number;
        precipitation: number;
        wind_speed_10m: number;
      };
      daily?: {
        time: string[];
        temperature_2m_max: number[];
        temperature_2m_min: number[];
        precipitation_sum: number[];
        precipitation_probability_max: number[];
        et0_fao_evapotranspiration: number[];
        wind_speed_10m_max: number[];
      };
    };

    const dailyForecast = (weatherData.daily?.time ?? []).map((date, idx) => ({
      date,
      tempMax: weatherData.daily?.temperature_2m_max?.[idx] ?? 0,
      tempMin: weatherData.daily?.temperature_2m_min?.[idx] ?? 0,
      precipSumMm: weatherData.daily?.precipitation_sum?.[idx] ?? 0,
      precipProbPercent: weatherData.daily?.precipitation_probability_max?.[idx] ?? 0,
      evapotranspirationMm: weatherData.daily?.et0_fao_evapotranspiration?.[idx] ?? 0,
      windMaxKmh: weatherData.daily?.wind_speed_10m_max?.[idx] ?? 0,
    }));

    const currentWeather = {
      tempC: weatherData.current?.temperature_2m ?? 0,
      humidityPercent: weatherData.current?.relative_humidity_2m ?? 0,
      precipMm: weatherData.current?.precipitation ?? 0,
      windKmh: weatherData.current?.wind_speed_10m ?? 0,
    };

    const promptText = [
      "You are KisanVision Climate & Water Stewardship Advisor.",
      `Location: ${String(locationName).slice(0, 100)}`,
      `Primary Crop: ${String(crop).slice(0, 60)}`,
      `Soil Type: ${String(soilType).slice(0, 60)}`,
      `Current Weather: ${JSON.stringify(currentWeather)}`,
      `5-Day Weather & ET0 Forecast: ${JSON.stringify(dailyForecast)}`,
      "Generate a practical, water-saving irrigation schedule and disease/climate risk alert for the next 5 days.",
      "Keep enum fields strictly valid: riskLevel in [Low, Moderate, High]; irrigationPlan[].action in [Skip Irrigation, Light Drip, Normal Irrigation, Mulch & Conserve].",
      "Provide a concise 2-sentence voiceBrief in the requested language.",
      languageInstruction(language),
    ].join("\n");

    const aiResponse = await withRetry(
      () =>
        ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: promptText,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                riskLevel: { type: Type.STRING, enum: ["Low", "Moderate", "High"] },
                fungalRiskSummary: { type: Type.STRING },
                heatStressAlert: { type: Type.STRING },
                bestSprayWindow: { type: Type.STRING },
                estimatedWeeklyWaterSavedPercent: { type: Type.INTEGER },
                irrigationPlan: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      dayLabel: { type: Type.STRING },
                      action: {
                        type: Type.STRING,
                        enum: [
                          "Skip Irrigation",
                          "Light Drip",
                          "Normal Irrigation",
                          "Mulch & Conserve",
                        ],
                      },
                      recommendedMm: { type: Type.NUMBER },
                      reason: { type: Type.STRING },
                    },
                    required: ["dayLabel", "action", "recommendedMm", "reason"],
                  },
                },
                climateSmartTips: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                voiceBrief: { type: Type.STRING },
              },
              required: [
                "riskLevel",
                "fungalRiskSummary",
                "heatStressAlert",
                "bestSprayWindow",
                "estimatedWeeklyWaterSavedPercent",
                "irrigationPlan",
                "climateSmartTips",
                "voiceBrief",
              ],
            },
          },
        }),
      getRetriesForRequest(req)
    );

    const advisory = JSON.parse((aiResponse.text ?? "{}").trim());
    res.json({
      weather: {
        current: currentWeather,
        daily: dailyForecast,
      },
      advisory,
      fetchedAt: new Date().toISOString(),
    });
  } catch (error) {
    const details = getApiErrorDetails(error);
    res.status(details.status).json({
      error: details.message,
      code: details.code,
      retryAfterSeconds: details.retryAfterSeconds,
    });
  }
});

// 5b. Optional on-demand AI Agronomy Tips for Climate & Irrigation ("Get AI Tips" button ONLY)
app.post("/api/climate-ai-tips", async (req: Request, res: Response) => {
  try {
    const {
      locationName = "Gaya, Bihar",
      crop = "Paddy Rice",
      soilType = "Alluvial Loam",
      soilHealthSummary = "",
      acreage = 2,
      weatherSummary = "",
      language = "hinglish",
    } = req.body as {
      locationName?: string;
      crop?: string;
      soilType?: string;
      soilHealthSummary?: string;
      acreage?: number;
      weatherSummary?: string;
      language?: SupportedLang;
    };

    const promptText = [
      "You are KisanVision Organic Climate Advisor for Indian farmers.",
      `Location: ${String(locationName).slice(0, 100)}`,
      `Crop: ${String(crop).slice(0, 60)}, Soil: ${String(soilType).slice(0, 60)}${soilHealthSummary ? `, Soil Card: ${String(soilHealthSummary).slice(0, 180)}` : ""}, Farm Size: ${Number(acreage) || 2} acres`,
      `5-Day Forecast Summary: ${String(weatherSummary).slice(0, 600)}`,
      "Return 3 short, specific, actionable organic farming and water-conservation tips tailored to this forecast, plus a 1-sentence preventive disease tip.",
      languageInstruction(language),
    ].join("\n");

    const response = await withRetry(
      () =>
        ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: promptText,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                tips: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                preventiveNote: { type: Type.STRING },
              },
              required: ["tips", "preventiveNote"],
            },
          },
        }),
      getRetriesForRequest(req)
    );

    const parsed = JSON.parse((response.text ?? "{}").trim());
    res.json({
      tips: Array.isArray(parsed.tips) ? parsed.tips : [],
      preventiveNote: parsed.preventiveNote || "",
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    const details = getApiErrorDetails(error);
    res.status(details.status).json({
      error: details.message,
      code: details.code,
      retryAfterSeconds: details.retryAfterSeconds,
    });
  }
});

// 6. All-India Mandi Bhav Rates (District APMC or explicit State-level fallback)
app.post("/api/mandi-bhav", async (req: Request, res: Response) => {
  try {
    const {
      district = "Gaya",
      stateName = "Bihar",
      regionalCrops = [],
      language = "hinglish",
    } = req.body as {
      district?: string;
      stateName?: string;
      regionalCrops?: string[];
      language?: SupportedLang;
    };

    const safeDistrict = String(district).slice(0, 60);
    const safeState = String(stateName).slice(0, 60);
    const cropHint = Array.isArray(regionalCrops)
      ? regionalCrops.slice(0, 8).join(", ")
      : "";

    const promptText = [
      `Provide realistic current Indian APMC Mandi wholesale crop prices (INR per quintal / 100 kg) for mandis in or near ${safeDistrict} district, ${safeState}.`,
      cropHint ? `Focus on these major regional crops for ${safeState}: ${cropHint}.` : "",
      `If ${safeDistrict} is a small or remote district without major APMC reporting yards (like high Himalayan, island, or tiny UT districts), set isStateFallback to true and show ${safeState} state-level benchmark mandi prices; otherwise set isStateFallback to false and name real nearby APMC mandis of ${safeDistrict} and neighboring districts in ${safeState}.`,
      "Return 7 to 8 entries with realistic MSP/market minPrice, maxPrice, and modalPrice.",
      "Keep `trend` strictly one of: Up, Steady, Down.",
      "Write crop names, variety, mandi names, and marketTip strictly in the requested language and script.",
      languageInstruction(language),
    ].join("\n");

    const response = await withRetry(
      () =>
        ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: promptText,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                isStateFallback: { type: Type.BOOLEAN },
                marketTip: { type: Type.STRING },
                entries: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      crop: { type: Type.STRING },
                      variety: { type: Type.STRING },
                      mandi: { type: Type.STRING },
                      minPrice: { type: Type.INTEGER },
                      maxPrice: { type: Type.INTEGER },
                      modalPrice: { type: Type.INTEGER },
                      trend: { type: Type.STRING, enum: ["Up", "Steady", "Down"] },
                    },
                    required: [
                      "crop",
                      "variety",
                      "mandi",
                      "minPrice",
                      "maxPrice",
                      "modalPrice",
                      "trend",
                    ],
                  },
                },
              },
              required: ["isStateFallback", "marketTip", "entries"],
            },
          },
        }),
      getRetriesForRequest(req)
    );

    const parsed = JSON.parse((response.text ?? "{}").trim());
    res.json({
      location: `${safeDistrict}, ${safeState}`,
      stateName: safeState,
      isStateFallback: Boolean(parsed.isStateFallback),
      updatedAt: new Date().toISOString(),
      marketTip: parsed.marketTip || "",
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
    });
  } catch (error) {
    const details = getApiErrorDetails(error);
    res.status(details.status).json({
      error: details.message,
      code: details.code,
      retryAfterSeconds: details.retryAfterSeconds,
    });
  }
});

// 7. Multilingual Kisan Voice & Text Advisor Chat
app.post("/api/advisor-chat", async (req: Request, res: Response) => {
  try {
    const {
      messages = [],
      language = "hinglish",
      fieldContext = "",
      locationContext,
    } = req.body as {
      messages?: Array<{ role: "user" | "model"; text: string }>;
      language?: SupportedLang;
      fieldContext?: string;
      locationContext?: {
        locationLabel?: string;
        district?: string;
        stateName?: string;
        village?: string;
        latitude?: number;
        longitude?: number;
        crop?: string;
        soil?: string;
        acreage?: number;
        weatherSummary?: string;
        regionalCrops?: string;
        soilHealthSummary?: string;
      };
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: "Please enter or speak a question first." });
      return;
    }

    const recentMessages = messages.slice(-10).map((m) => ({
      role: m.role === "model" ? "model" : "user",
      parts: [{ text: String(m.text ?? "").slice(0, 2000) }],
    }));

    const structuredLines: string[] = [];
    if (locationContext) {
      if (locationContext.locationLabel || locationContext.district) {
        structuredLines.push(
          `Farmer Location: ${String(
            locationContext.locationLabel ||
              `${locationContext.district}, ${locationContext.stateName}`
          ).slice(0, 120)} (Lat ${Number(locationContext.latitude || 0).toFixed(
            3
          )}, Lon ${Number(locationContext.longitude || 0).toFixed(3)})`
        );
      }
      if (locationContext.crop) {
        structuredLines.push(`Primary Crop: ${String(locationContext.crop).slice(0, 60)}`);
      }
      if (locationContext.soil) {
        structuredLines.push(`Soil Type: ${String(locationContext.soil).slice(0, 60)}`);
      }
      if (locationContext.soilHealthSummary) {
        structuredLines.push(
          `Soil Health Card Readings: ${String(locationContext.soilHealthSummary).slice(0, 200)}`
        );
      }
      if (locationContext.acreage) {
        structuredLines.push(`Farm Size: ${Number(locationContext.acreage)} acres`);
      }
      if (locationContext.weatherSummary) {
        structuredLines.push(
          `Live Local Weather: ${String(locationContext.weatherSummary).slice(0, 220)}`
        );
      }
      if (locationContext.regionalCrops) {
        structuredLines.push(
          `Regional Crops: ${String(locationContext.regionalCrops).slice(0, 160)}`
        );
      }
    }

    const sysInstruction = [
      "You are KisanVision, a warm, practical Indian agricultural advisor specializing in sustainable farming, organic pest control, Jeevamrit, water-saving irrigation, soil health, weather actions, and mandi guidance.",
      "FORMAT RULES: Reply in MAXIMUM 5 short, numbered step-by-step lines (1., 2., 3., ...). Keep total length under 90 words. Use plain spoken-friendly text with ZERO markdown symbols (no *, **, #, or bullets).",
      "Always tailor advice specifically to the farmer's exact district/state, crop, soil, farm size, and live weather provided below.",
      structuredLines.length > 0 ? structuredLines.join("\n") : "",
      fieldContext ? `Additional context: ${String(fieldContext).slice(0, 400)}` : "",
      languageInstruction(language),
    ]
      .filter(Boolean)
      .join("\n");

    const response = await withRetry(
      () =>
        ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: recentMessages,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            systemInstruction: sysInstruction,
          },
        }),
      getRetriesForRequest(req)
    );

    res.json({ reply: (response.text ?? "").replace(/[*#_`]/g, "").trim() });
  } catch (error) {
    const details = getApiErrorDetails(error);
    res.status(details.status).json({
      error: details.message,
      code: details.code,
      retryAfterSeconds: details.retryAfterSeconds,
    });
  }
});

// 8. Audio Transcription via gemini-3.5-transcribe (hi-IN / en-IN)
app.post("/api/transcribe", async (req: Request, res: Response) => {
  try {
    const {
      audioBase64,
      mimeType = "audio/webm",
      language = "hinglish",
      locale = "hi-IN",
    } = req.body as {
      audioBase64?: string;
      mimeType?: string;
      language?: SupportedLang;
      locale?: "hi-IN" | "en-IN";
    };

    if (!audioBase64 || typeof audioBase64 !== "string") {
      res.status(400).json({ error: "No audio recording received." });
      return;
    }

    const hint =
      language === "hi"
        ? `Transcribe this ${locale} farmer's agricultural voice question accurately in pure Hindi (Devanagari script only). Return only the transcript.`
        : language === "hinglish"
          ? `Transcribe this ${locale} farmer's agricultural voice question accurately in Roman Hindi (Hinglish). Return only the transcript.`
          : `Transcribe this ${locale} agricultural voice question accurately in simple English. Return only the transcript.`;

    const response = await withRetry(
      () =>
        ai.models.generateContent({
          model: "gemini-3.5-transcribe",
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: String(mimeType || "audio/webm"),
                  data: audioBase64,
                },
              },
              { text: hint },
            ],
          },
        }),
      getRetriesForRequest(req)
    );

    res.json({ transcript: (response.text ?? "").trim() });
  } catch (error) {
    const details = getApiErrorDetails(error);
    res.status(details.status).json({
      error: details.message,
      code: details.code,
      retryAfterSeconds: details.retryAfterSeconds,
    });
  }
});

// 9. Natural Multilingual Voice Playback via gemini-3.8-flash-lite-tts (hi-IN / en-IN)
app.post("/api/tts", async (req: Request, res: Response) => {
  try {
    const { text, language = "hi", locale } = req.body as {
      text?: string;
      language?: SupportedLang;
      locale?: "hi-IN" | "en-IN";
    };

    const cleanText = String(text ?? "")
      .replace(/[*#_`]/g, "")
      .trim()
      .slice(0, 1200);
    if (!cleanText) {
      res.status(400).json({ error: "No text provided for voice guidance." });
      return;
    }

    const effectiveLocale =
      locale || (language === "en" ? "en-IN" : "hi-IN");

    const stylePrompt =
      effectiveLocale === "hi-IN"
        ? "Warm, clear, reassuring Indian agricultural extension advisor speaking natural hi-IN Hindi at a calm farmer-friendly pace"
        : "Warm, clear, reassuring Indian agricultural advisor speaking natural en-IN English at a steady pace";

    const response = await withRetry(
      () =>
        ttsAi.models.generateContent({
          model: "gemini-3.8-flash-lite-tts",
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: cleanText,
                  speechMetadata: {
                    style: stylePrompt,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: "Kore" },
              },
            },
          },
        }),
      getRetriesForRequest(req)
    );

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      res.status(502).json({ error: "Voice synthesis did not return audio." });
      return;
    }

    res.json({ audioBase64: base64Audio, mimeType: "audio/wav" });
  } catch (error) {
    const details = getApiErrorDetails(error);
    res.status(details.status).json({ error: details.message });
  }
});

// 10. Fasal Salah — AI Smart Crop Recommendation (Top 3 Profitable Regional Crops)
app.post("/api/fasal-salah", async (req: Request, res: Response) => {
  try {
    const {
      locationName = "Gaya, Bihar",
      latitude = 24.7969,
      longitude = 85.0039,
      soilType = "Alluvial Loam",
      soilHealthSummary = "",
      season = "Rabi",
      waterAvailability = "tube-well",
      acreage = 2,
      weatherSummary = "",
      language = "hinglish",
    } = req.body as {
      locationName?: string;
      latitude?: number;
      longitude?: number;
      soilType?: string;
      soilHealthSummary?: string;
      season?: "Kharif" | "Rabi" | "Zaid";
      waterAvailability?: "rain-fed" | "tube-well" | "canal";
      acreage?: number;
      weatherSummary?: string;
      language?: SupportedLang;
    };

    const safeSeason =
      season === "Kharif" || season === "Zaid" ? season : "Rabi";
    const safeWater =
      waterAvailability === "rain-fed" || waterAvailability === "canal"
        ? waterAvailability
        : "tube-well";
    const safeAcres = Math.max(0.25, Math.min(500, Number(acreage) || 2));

    const promptText = [
      "You are KisanVision Indian Crop Planning & Agronomic Economics Advisor.",
      `Location: ${String(locationName).slice(0, 120)} (Lat ${Number(latitude).toFixed(3)}, Lon ${Number(longitude).toFixed(3)})`,
      `Soil Type: ${String(soilType).slice(0, 60)}${soilHealthSummary ? ` | Soil Health Card: ${String(soilHealthSummary).slice(0, 200)}` : ""}`,
      `Target Season: ${safeSeason} | Water Source: ${safeWater} | Farm Size: ${safeAcres} acres`,
      weatherSummary ? `Live Local Weather: ${String(weatherSummary).slice(0, 220)}` : "",
      "Recommend the TOP 3 most practical, profitable crops for this exact district, soil, season, and water source in India.",
      "For EACH crop provide realistic Indian per-acre economics (INR):",
      "- cropName, expectedYieldPerAcre (e.g. '18-22 quintal/acre'), approxCostPerAcreInr, expectedIncomePerAcreInr, expectedProfitPerAcreInr (must equal income - cost).",
      "- sowingWindow and harvestWindow (specific Indian dates/months).",
      "- riskLevel strictly one of: Low, Moderate, High.",
      "- whyThisCrop (1-2 clear, farmer-friendly sentences citing soil, water, weather, and market demand).",
      "- Also provide a warm 3-sentence voiceSummary comparing the top 3 crops.",
      "Keep enum field `riskLevel` strictly in English (Low|Moderate|High).",
      languageInstruction(language),
    ]
      .filter(Boolean)
      .join("\n");

    const response = await withRetry(
      () =>
        ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: promptText,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                crops: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      cropName: { type: Type.STRING },
                      expectedYieldPerAcre: { type: Type.STRING },
                      approxCostPerAcreInr: { type: Type.INTEGER },
                      expectedIncomePerAcreInr: { type: Type.INTEGER },
                      expectedProfitPerAcreInr: { type: Type.INTEGER },
                      sowingWindow: { type: Type.STRING },
                      harvestWindow: { type: Type.STRING },
                      riskLevel: {
                        type: Type.STRING,
                        enum: ["Low", "Moderate", "High"],
                      },
                      whyThisCrop: { type: Type.STRING },
                    },
                    required: [
                      "cropName",
                      "expectedYieldPerAcre",
                      "approxCostPerAcreInr",
                      "expectedIncomePerAcreInr",
                      "expectedProfitPerAcreInr",
                      "sowingWindow",
                      "harvestWindow",
                      "riskLevel",
                      "whyThisCrop",
                    ],
                  },
                },
                voiceSummary: { type: Type.STRING },
              },
              required: ["crops", "voiceSummary"],
            },
          },
        }),
      getRetriesForRequest(req)
    );

    const parsed = JSON.parse((response.text ?? "{}").trim());
    res.json({
      result: {
        season: safeSeason,
        waterAvailability: safeWater,
        locationSummary: String(locationName).slice(0, 120),
        crops: Array.isArray(parsed.crops) ? parsed.crops.slice(0, 3) : [],
        voiceSummary: parsed.voiceSummary || "",
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    const details = getApiErrorDetails(error);
    res.status(details.status).json({
      error: details.message,
      code: details.code,
      retryAfterSeconds: details.retryAfterSeconds,
    });
  }
});

// 11. Keet (Insect) Pehchan — Multimodal Pest vs. Beneficial Insect Identifier
app.post("/api/keet-identify", async (req: Request, res: Response) => {
  try {
    const {
      imageBase64,
      mimeType = "image/jpeg",
      language = "hinglish",
      location = "Gaya, Bihar",
      cropHint = "",
      weatherSummary = "",
    } = req.body as {
      imageBase64?: string;
      mimeType?: string;
      language?: SupportedLang;
      location?: string;
      cropHint?: string;
      weatherSummary?: string;
    };

    if (!imageBase64 || typeof imageBase64 !== "string" || imageBase64.length < 20) {
      res.status(400).json({ error: "Please upload or take an insect photo first." });
      return;
    }

    const allowedMimes = ["image/jpeg", "image/png", "image/webp", "image/heic"];
    const safeMime = allowedMimes.includes(mimeType) ? mimeType : "image/jpeg";

    const promptText = [
      "You are KisanVision, a senior Indian agricultural entomologist and IPM (Integrated Pest Management) specialist.",
      "Examine the uploaded photo of an insect or insect pest damage on a crop.",
      "STEP 1 — PHOTO CLARITY:",
      "- Set isPhotoClear to false if the image is blurry, dark, too far away, or does NOT clearly show an insect or pest damage. When unclear, set confidencePercent below 50 and provide 3 practical photoTips.",
      "STEP 2 — BENEFICIAL vs HARMFUL CLASSIFICATION:",
      "- Classify verdict strictly as one of: Beneficial, Harmful, Neutral.",
      "- CRITICAL: If it is a friendly/beneficial insect (Ladybird beetle / Coccinella, honey bee, lacewing, praying mantis, spider, dragonfly, hoverfly, Trichogramma, ground beetle), set verdict='Beneficial', strongly advise DO NOT SPRAY, and set chemicalOption.needed=false.",
      "- Provide insectName (farmer-friendly local + common name in requested language), Latin scientificName, confidencePercent (0-100), and top 2 alternatePossibilities.",
      "- Provide cropsAttacked (array of crops affected — or crops protected if Beneficial), damageCaused, lifeCycleShort (brief egg->larva->pupa->adult cycle).",
      "- Provide organicControls (3 practical Indian organic remedies: neem oil with exact ml/L, pheromone trap count/acre, yellow/blue sticky traps, NSKE, Bt, or habitat protection if beneficial).",
      "- Provide chemicalOption: set needed=true ONLY for severe harmful pest attacks; ALWAYS include medicineName, exact dosage, preHarvestSafetyGap, and clear safetyWarning (gloves, mask, bee safety, KVK confirmation). If Beneficial or mild, set needed=false.",
      "- Provide preventionSteps (2-3 tips) and a warm 3-sentence voiceSummary.",
      `LIVE CONTEXT: Location = ${String(location).slice(0, 120)}${cropHint ? `, Crop = ${String(cropHint).slice(0, 60)}` : ""}${weatherSummary ? `, Weather = ${String(weatherSummary).slice(0, 180)}` : ""}.`,
      "Keep enum field `verdict` strictly in English (Harmful|Beneficial|Neutral) and `scientificName` in Latin.",
      languageInstruction(language),
    ].join("\n");

    const response = await withRetry(
      () =>
        ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: {
            parts: [
              { inlineData: { mimeType: safeMime, data: imageBase64 } },
              { text: promptText },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                insectName: { type: Type.STRING },
                scientificName: { type: Type.STRING },
                verdict: {
                  type: Type.STRING,
                  enum: ["Harmful", "Beneficial", "Neutral"],
                },
                isPhotoClear: { type: Type.BOOLEAN },
                confidencePercent: { type: Type.INTEGER },
                alternatePossibilities: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      probabilityPercent: { type: Type.INTEGER },
                      note: { type: Type.STRING },
                    },
                    required: ["name", "probabilityPercent", "note"],
                  },
                },
                cropsAttacked: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                damageCaused: { type: Type.STRING },
                lifeCycleShort: { type: Type.STRING },
                organicControls: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                chemicalOption: {
                  type: Type.OBJECT,
                  properties: {
                    needed: { type: Type.BOOLEAN },
                    medicineName: { type: Type.STRING },
                    dosage: { type: Type.STRING },
                    preHarvestSafetyGap: { type: Type.STRING },
                    safetyWarning: { type: Type.STRING },
                  },
                  required: [
                    "needed",
                    "medicineName",
                    "dosage",
                    "preHarvestSafetyGap",
                    "safetyWarning",
                  ],
                },
                preventionSteps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                photoTips: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                voiceSummary: { type: Type.STRING },
              },
              required: [
                "insectName",
                "scientificName",
                "verdict",
                "isPhotoClear",
                "confidencePercent",
                "alternatePossibilities",
                "cropsAttacked",
                "damageCaused",
                "lifeCycleShort",
                "organicControls",
                "chemicalOption",
                "preventionSteps",
                "photoTips",
                "voiceSummary",
              ],
            },
          },
        }),
      getRetriesForRequest(req)
    );

    const parsed = JSON.parse((response.text ?? "{}").trim());
    res.json({ diagnosis: parsed });
  } catch (error) {
    const details = getApiErrorDetails(error);
    res.status(details.status).json({
      error: details.message,
      code: details.code,
      retryAfterSeconds: details.retryAfterSeconds,
    });
  }
});

// 12. Soil Health Card OCR — Extract N, P, K, pH, OC, EC, Zinc, Sulphur, Iron from photo
app.post("/api/soil-card-ocr", async (req: Request, res: Response) => {
  try {
    const {
      imageBase64,
      mimeType = "image/jpeg",
    } = req.body as {
      imageBase64?: string;
      mimeType?: string;
    };

    if (!imageBase64 || typeof imageBase64 !== "string" || imageBase64.length < 20) {
      res.status(400).json({ error: "Please upload or take a photo of your Soil Health Card." });
      return;
    }

    const allowedMimes = ["image/jpeg", "image/png", "image/webp", "image/heic"];
    const safeMime = allowedMimes.includes(mimeType) ? mimeType : "image/jpeg";

    const promptText = [
      "You are an OCR specialist for Indian Government Soil Health Cards and agricultural soil lab reports (English or Hindi).",
      "Read the uploaded photo and extract numeric soil test values for: n (Available Nitrogen kg/ha), p (Available Phosphorus kg/ha), k (Available Potassium kg/ha), ph (pH value 0-14), oc (Organic Carbon %), ec (Electrical Conductivity dS/m), zinc (Zn ppm), sulphur (S ppm), iron (Fe ppm).",
      "If a specific parameter is not visible or unreadable, return -1 for that number.",
      "Set isCardClear to true if at least 2 soil parameters could be read clearly, otherwise false.",
      "Provide a short ocrNote explaining what was read.",
    ].join("\n");

    const response = await withRetry(
      () =>
        ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: {
            parts: [
              { inlineData: { mimeType: safeMime, data: imageBase64 } },
              { text: promptText },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                isCardClear: { type: Type.BOOLEAN },
                ocrNote: { type: Type.STRING },
                n: { type: Type.NUMBER },
                p: { type: Type.NUMBER },
                k: { type: Type.NUMBER },
                ph: { type: Type.NUMBER },
                oc: { type: Type.NUMBER },
                ec: { type: Type.NUMBER },
                zinc: { type: Type.NUMBER },
                sulphur: { type: Type.NUMBER },
                iron: { type: Type.NUMBER },
              },
              required: [
                "isCardClear",
                "ocrNote",
                "n",
                "p",
                "k",
                "ph",
                "oc",
                "ec",
                "zinc",
                "sulphur",
                "iron",
              ],
            },
          },
        }),
      getRetriesForRequest(req)
    );

    const parsed = JSON.parse((response.text ?? "{}").trim()) as Record<string, unknown>;
    const cleanNum = (v: unknown): number | null => {
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
    };

    res.json({
      isCardClear: Boolean(parsed.isCardClear),
      ocrNote: String(parsed.ocrNote ?? ""),
      values: {
        n: cleanNum(parsed.n),
        p: cleanNum(parsed.p),
        k: cleanNum(parsed.k),
        ph: cleanNum(parsed.ph),
        oc: cleanNum(parsed.oc),
        ec: cleanNum(parsed.ec),
        zinc: cleanNum(parsed.zinc),
        sulphur: cleanNum(parsed.sulphur),
        iron: cleanNum(parsed.iron),
      },
    });
  } catch (error) {
    const details = getApiErrorDetails(error);
    res.status(details.status).json({
      error: details.message,
      code: details.code,
      retryAfterSeconds: details.retryAfterSeconds,
    });
  }
});

// 13. Soil Health Card — Crop-Specific Fertilizer & Organic Plan
app.post("/api/soil-plan", async (req: Request, res: Response) => {
  try {
    const {
      values,
      cropName = "Wheat",
      locationName = "Gaya, Bihar",
      soilType = "Alluvial Loam",
      acreage = 2,
      weatherSummary = "",
      language = "hinglish",
    } = req.body as {
      values?: Record<string, number | null>;
      cropName?: string;
      locationName?: string;
      soilType?: string;
      acreage?: number;
      weatherSummary?: string;
      language?: SupportedLang;
    };

    const promptText = [
      "You are KisanVision Soil Fertility & Integrated Nutrient Management (INM) Specialist.",
      `Location: ${String(locationName).slice(0, 120)} | Soil Type: ${String(soilType).slice(0, 60)} | Target Crop: ${String(cropName).slice(0, 60)} | Farm Size: ${Number(acreage) || 2} acres`,
      weatherSummary ? `Live Weather: ${String(weatherSummary).slice(0, 180)}` : "",
      `Soil Test Readings: ${JSON.stringify(values || {})}`,
      "Generate a practical per-acre nutrient correction and fertilizer schedule tailored to Indian farmers:",
      "1. deficiencies: 2-4 concise bullet points stating clearly what is lacking or imbalanced (e.g., low Nitrogen, low Organic Carbon, alkaline pH, zinc deficiency).",
      "2. fertilizerPlan: 4-5 items covering Neem-coated Urea, DAP, MOP (Potash), Zinc Sulphate (if needed), and Organic Compost/Vermicompost with exact qtyPerAcre (kg or ton/acre) and exact application timing (basal / top-dressing days).",
      "3. organicAlternatives: 3 items covering Jeevamrit, vermicompost/compost, and green manure (dhaincha/sunhemp) to restore soil life and reduce chemical dependency.",
      "4. voiceSummary: warm 3-sentence summary suitable for voice playback.",
      languageInstruction(language),
    ]
      .filter(Boolean)
      .join("\n");

    const response = await withRetry(
      () =>
        ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: promptText,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                deficiencies: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                fertilizerPlan: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      fertilizer: { type: Type.STRING },
                      qtyPerAcre: { type: Type.STRING },
                      timing: { type: Type.STRING },
                    },
                    required: ["fertilizer", "qtyPerAcre", "timing"],
                  },
                },
                organicAlternatives: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                voiceSummary: { type: Type.STRING },
              },
              required: [
                "deficiencies",
                "fertilizerPlan",
                "organicAlternatives",
                "voiceSummary",
              ],
            },
          },
        }),
      getRetriesForRequest(req)
    );

    const parsed = JSON.parse((response.text ?? "{}").trim());
    res.json({
      plan: {
        cropName: String(cropName).slice(0, 60),
        deficiencies: Array.isArray(parsed.deficiencies) ? parsed.deficiencies : [],
        fertilizerPlan: Array.isArray(parsed.fertilizerPlan)
          ? parsed.fertilizerPlan
          : [],
        organicAlternatives: Array.isArray(parsed.organicAlternatives)
          ? parsed.organicAlternatives
          : [],
        voiceSummary: parsed.voiceSummary || "",
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    const details = getApiErrorDetails(error);
    res.status(details.status).json({
      error: details.message,
      code: details.code,
      retryAfterSeconds: details.retryAfterSeconds,
    });
  }
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`KisanVision server running at http://localhost:${PORT}`);
  });
}

startServer();
