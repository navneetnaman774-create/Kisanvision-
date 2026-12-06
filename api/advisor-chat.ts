import { ThinkingLevel } from "@google/genai";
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
      messages = [],
      language = "hinglish",
      fieldContext = "",
      locationContext,
    } = getJsonBody<{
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
    }>(req);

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
        structuredLines.push(
          `Primary Crop: ${String(locationContext.crop).slice(0, 60)}`
        );
      }
      if (locationContext.soil) {
        structuredLines.push(
          `Soil Type: ${String(locationContext.soil).slice(0, 60)}`
        );
      }
      if (locationContext.soilHealthSummary) {
        structuredLines.push(
          `Soil Health Card Readings: ${String(
            locationContext.soilHealthSummary
          ).slice(0, 200)}`
        );
      }
      if (locationContext.acreage) {
        structuredLines.push(
          `Farm Size: ${Number(locationContext.acreage)} acres`
        );
      }
      if (locationContext.weatherSummary) {
        structuredLines.push(
          `Live Local Weather: ${String(locationContext.weatherSummary).slice(
            0,
            220
          )}`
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

    const ai = getAiClient();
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

    res
      .status(200)
      .json({ reply: (response.text ?? "").replace(/[*#_`]/g, "").trim() });
  } catch (error) {
    sendApiError(res, error);
  }
}
