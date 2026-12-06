import { ThinkingLevel, Type } from "@google/genai";
import {
  type ApiRequest,
  type ApiResponse,
  type SupportedLang,
  enforceMethod,
  getAiClient,
  getJsonBody,
  getRetriesForRequest,
  languageInstruction,
  sendApiError,
  withRetry,
} from "../server-lib/gemini.js";

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, "POST")) return;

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
    } = getJsonBody<{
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
    }>(req);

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
      weatherSummary
        ? `Live Local Weather: ${String(weatherSummary).slice(0, 220)}`
        : "",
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

    const ai = getAiClient();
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
    res.status(200).json({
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
    sendApiError(res, error);
  }
}
