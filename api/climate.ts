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

async function handleClimateAiTips(req: ApiRequest, res: ApiResponse) {
  const {
    locationName = "Gaya, Bihar",
    crop = "Paddy Rice",
    soilType = "Alluvial Loam",
    soilHealthSummary = "",
    acreage = 2,
    weatherSummary = "",
    language = "hinglish",
  } = getJsonBody<{
    locationName?: string;
    crop?: string;
    soilType?: string;
    soilHealthSummary?: string;
    acreage?: number;
    weatherSummary?: string;
    language?: SupportedLang;
  }>(req);

  const promptText = [
    "You are KisanVision Organic Climate Advisor for Indian farmers.",
    `Location: ${String(locationName).slice(0, 100)}`,
    `Crop: ${String(crop).slice(0, 60)}, Soil: ${String(soilType).slice(0, 60)}${soilHealthSummary ? `, Soil Card: ${String(soilHealthSummary).slice(0, 180)}` : ""}, Farm Size: ${Number(acreage) || 2} acres`,
    `5-Day Forecast Summary: ${String(weatherSummary).slice(0, 600)}`,
    "Return 3 short, specific, actionable organic farming and water-conservation tips tailored to this forecast, plus a 1-sentence preventive disease tip.",
    languageInstruction(language),
  ].join("\n");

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
  res.status(200).json({
    tips: Array.isArray(parsed.tips) ? parsed.tips : [],
    preventiveNote: parsed.preventiveNote || "",
    generatedAt: new Date().toISOString(),
  });
}

async function handleClimateAdvisory(req: ApiRequest, res: ApiResponse) {
  const {
    locationName = "Gaya, Bihar",
    latitude = 24.7969,
    longitude = 85.0039,
    crop = "Paddy Rice",
    soilType = "Alluvial Loam",
    language = "hinglish",
  } = getJsonBody<{
    locationName?: string;
    latitude?: number;
    longitude?: number;
    crop?: string;
    soilType?: string;
    language?: SupportedLang;
  }>(req);

  const lat = Number(latitude);
  const lon = Number(longitude);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    res.status(400).json({ error: "Valid geographic coordinates are required." });
    return;
  }

  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,et0_fao_evapotranspiration,wind_speed_10m_max&timezone=auto&forecast_days=5`;

  const weatherRes = await fetch(weatherUrl);
  if (!weatherRes.ok) {
    res
      .status(502)
      .json({ error: "Could not fetch live weather from Open-Meteo." });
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
    precipProbPercent:
      weatherData.daily?.precipitation_probability_max?.[idx] ?? 0,
    evapotranspirationMm:
      weatherData.daily?.et0_fao_evapotranspiration?.[idx] ?? 0,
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

  const ai = getAiClient();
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
              riskLevel: {
                type: Type.STRING,
                enum: ["Low", "Moderate", "High"],
              },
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
  res.status(200).json({
    weather: {
      current: currentWeather,
      daily: dailyForecast,
    },
    advisory,
    fetchedAt: new Date().toISOString(),
  });
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, "POST")) return;

  try {
    const action = getQueryParam(req, "action").toLowerCase();
    const urlPath = (req.url ?? "").toLowerCase();

    if (action === "advisory" || urlPath.includes("climate-advisory")) {
      await handleClimateAdvisory(req, res);
      return;
    }

    await handleClimateAiTips(req, res);
  } catch (error) {
    sendApiError(res, error);
  }
}
