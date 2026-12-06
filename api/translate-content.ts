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

const ALLOWED_TYPES = ["diagnosis", "messages", "fasal", "keet", "soil"] as const;

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, "POST")) return;

  try {
    const {
      type,
      payload,
      targetLanguage = "hinglish",
    } = getJsonBody<{
      type?: (typeof ALLOWED_TYPES)[number];
      payload?: unknown;
      targetLanguage?: SupportedLang;
    }>(req);

    if (!payload || !type || !ALLOWED_TYPES.includes(type)) {
      res.status(400).json({ error: "Invalid translation payload." });
      return;
    }

    const ai = getAiClient();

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
      res.status(200).json({ translated });
      return;
    }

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
    res.status(200).json({ translated });
  } catch (error) {
    sendApiError(res, error);
  }
}
