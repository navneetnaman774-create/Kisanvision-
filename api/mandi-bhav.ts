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
      district = "Gaya",
      stateName = "Bihar",
      regionalCrops = [],
      language = "hinglish",
    } = getJsonBody<{
      district?: string;
      stateName?: string;
      regionalCrops?: string[];
      language?: SupportedLang;
    }>(req);

    const safeDistrict = String(district).slice(0, 60);
    const safeState = String(stateName).slice(0, 60);
    const cropHint = Array.isArray(regionalCrops)
      ? regionalCrops.slice(0, 8).join(", ")
      : "";

    const promptText = [
      `Provide realistic current Indian APMC Mandi wholesale crop prices (INR per quintal / 100 kg) for mandis in or near ${safeDistrict} district, ${safeState}.`,
      cropHint
        ? `Focus on these major regional crops for ${safeState}: ${cropHint}.`
        : "",
      `If ${safeDistrict} is a small or remote district without major APMC reporting yards (like high Himalayan, island, or tiny UT districts), set isStateFallback to true and show ${safeState} state-level benchmark mandi prices; otherwise set isStateFallback to false and name real nearby APMC mandis of ${safeDistrict} and neighboring districts in ${safeState}.`,
      "Return 7 to 8 entries with realistic MSP/market minPrice, maxPrice, and modalPrice.",
      "Keep `trend` strictly one of: Up, Steady, Down.",
      "Write crop names, variety, mandi names, and marketTip strictly in the requested language and script.",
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
    res.status(200).json({
      location: `${safeDistrict}, ${safeState}`,
      stateName: safeState,
      isStateFallback: Boolean(parsed.isStateFallback),
      updatedAt: new Date().toISOString(),
      marketTip: parsed.marketTip || "",
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
    });
  } catch (error) {
    sendApiError(res, error);
  }
}
