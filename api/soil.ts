import { ThinkingLevel, Type } from "@google/genai";
import {
  type ApiRequest,
  type ApiResponse,
  type SupportedLang,
  enforceMethod,
  getAiClient,
  getJsonBody,
  getQueryParam,
  getRetriesForRequest,
  languageInstruction,
  sendApiError,
  withRetry,
} from "../server-lib/gemini.js";

const ALLOWED_MIMES = ["image/jpeg", "image/png", "image/webp", "image/heic"];

async function handleSoilCardOcr(req: ApiRequest, res: ApiResponse) {
  const { imageBase64, mimeType = "image/jpeg" } = getJsonBody<{
    imageBase64?: string;
    mimeType?: string;
  }>(req);

  if (
    !imageBase64 ||
    typeof imageBase64 !== "string" ||
    imageBase64.length < 20
  ) {
    res
      .status(400)
      .json({ error: "Please upload or take a photo of your Soil Health Card." });
    return;
  }

  const safeMime = ALLOWED_MIMES.includes(mimeType) ? mimeType : "image/jpeg";

  const promptText = [
    "You are an OCR specialist for Indian Government Soil Health Cards and agricultural soil lab reports (English or Hindi).",
    "Read the uploaded photo and extract numeric soil test values for: n (Available Nitrogen kg/ha), p (Available Phosphorus kg/ha), k (Available Potassium kg/ha), ph (pH value 0-14), oc (Organic Carbon %), ec (Electrical Conductivity dS/m), zinc (Zn ppm), sulphur (S ppm), iron (Fe ppm).",
    "If a specific parameter is not visible or unreadable, return -1 for that number.",
    "Set isCardClear to true if at least 2 soil parameters could be read clearly, otherwise false.",
    "Provide a short ocrNote explaining what was read.",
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

  const parsed = JSON.parse((response.text ?? "{}").trim()) as Record<
    string,
    unknown
  >;
  const cleanNum = (v: unknown): number | null => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
  };

  res.status(200).json({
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
}

async function handleSoilPlan(req: ApiRequest, res: ApiResponse) {
  const {
    values,
    cropName = "Wheat",
    locationName = "Gaya, Bihar",
    soilType = "Alluvial Loam",
    acreage = 2,
    weatherSummary = "",
    language = "hinglish",
  } = getJsonBody<{
    values?: Record<string, number | null>;
    cropName?: string;
    locationName?: string;
    soilType?: string;
    acreage?: number;
    weatherSummary?: string;
    language?: SupportedLang;
  }>(req);

  const promptText = [
    "You are KisanVision Soil Fertility & Integrated Nutrient Management (INM) Specialist.",
    `Location: ${String(locationName).slice(0, 120)} | Soil Type: ${String(soilType).slice(0, 60)} | Target Crop: ${String(cropName).slice(0, 60)} | Farm Size: ${Number(acreage) || 2} acres`,
    weatherSummary
      ? `Live Weather: ${String(weatherSummary).slice(0, 180)}`
      : "",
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
  res.status(200).json({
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
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, "POST")) return;

  try {
    const action = getQueryParam(req, "action").toLowerCase();
    const urlPath = (req.url ?? "").toLowerCase();

    if (action === "ocr" || urlPath.includes("soil-card-ocr")) {
      await handleSoilCardOcr(req, res);
      return;
    }

    await handleSoilPlan(req, res);
  } catch (error) {
    sendApiError(res, error);
  }
}
