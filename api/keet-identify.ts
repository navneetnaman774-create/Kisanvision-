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

const ALLOWED_MIMES = ["image/jpeg", "image/png", "image/webp", "image/heic"];

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, "POST")) return;

  try {
    const {
      imageBase64,
      mimeType = "image/jpeg",
      language = "hinglish",
      location = "Gaya, Bihar",
      cropHint = "",
      weatherSummary = "",
    } = getJsonBody<{
      imageBase64?: string;
      mimeType?: string;
      language?: SupportedLang;
      location?: string;
      cropHint?: string;
      weatherSummary?: string;
    }>(req);

    if (
      !imageBase64 ||
      typeof imageBase64 !== "string" ||
      imageBase64.length < 20
    ) {
      res
        .status(400)
        .json({ error: "Please upload or take an insect photo first." });
      return;
    }

    const safeMime = ALLOWED_MIMES.includes(mimeType) ? mimeType : "image/jpeg";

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

    const ai = getAiClient();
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
    res.status(200).json({ diagnosis: parsed });
  } catch (error) {
    sendApiError(res, error);
  }
}
