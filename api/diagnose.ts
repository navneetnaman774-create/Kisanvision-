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
      images,
      language = "hinglish",
      cropHint = "",
      location = "Gaya, Bihar",
      soilType = "",
      soilHealthSummary = "",
      weatherSummary = "",
      acreage = 2,
    } = getJsonBody<{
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
    }>(req);

    // Support up to 3 photos (leaf + fruit + whole plant) as well as single legacy imageBase64
    const normalizedImages: Array<{ data: string; mimeType: string }> = [];
    if (Array.isArray(images) && images.length > 0) {
      for (const img of images.slice(0, 3)) {
        if (img && typeof img.imageBase64 === "string" && img.imageBase64.length > 20) {
          normalizedImages.push({
            data: img.imageBase64,
            mimeType: ALLOWED_MIMES.includes(img.mimeType || "")
              ? (img.mimeType as string)
              : "image/jpeg",
          });
        }
      }
    } else if (
      imageBase64 &&
      typeof imageBase64 === "string" &&
      imageBase64.length > 20
    ) {
      normalizedImages.push({
        data: imageBase64,
        mimeType: ALLOWED_MIMES.includes(mimeType) ? mimeType : "image/jpeg",
      });
    }

    if (normalizedImages.length === 0) {
      res
        .status(400)
        .json({ error: "Please upload or take at least one plant photo first." });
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

    const ai = getAiClient();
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
    res.status(200).json({ diagnosis: parsed });
  } catch (error) {
    sendApiError(res, error);
  }
}
