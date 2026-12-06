import type {
  ClimateAdvisory,
  ClimateAdvisoryResponse,
  FarmLocation,
  IrrigationDayPlan,
  SupportedLanguage,
  WeatherCurrent,
  WeatherDay,
} from "../types/kisan";
import { CROP_LABELS, SOIL_LABELS } from "../data/indiaLocations";
import { formatShortDate } from "../i18n/translations";
import { callProtectedApi } from "./apiClient";

export const WEATHER_CACHE_TTL_MS = 3 * 60 * 60 * 1000; // 3 hours

export interface OpenMeteoWeatherBundle {
  current: WeatherCurrent;
  daily: WeatherDay[];
  fetchedAt: string;
}

const HIGH_WATER_CROPS = new Set([
  "paddy",
  "sugarcane",
  "banana",
  "vegetables",
  "tomato",
  "potato",
  "onion",
  "tea",
]);

const HARDY_LOW_WATER_CROPS = new Set([
  "bajra",
  "jowar",
  "gram",
  "mustard",
  "groundnut",
  "cumin",
  "ragi",
  "barley",
  "cotton",
  "tur",
]);

/**
 * Fetches live 5-day weather directly from the free Open-Meteo API (no API key, no Gemini quota).
 */
export async function fetchOpenMeteoWeather(
  latitude: number,
  longitude: number
): Promise<OpenMeteoWeatherBundle> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(
    latitude.toFixed(4)
  )}&longitude=${encodeURIComponent(
    longitude.toFixed(4)
  )}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,et0_fao_evapotranspiration,wind_speed_10m_max&timezone=auto&forecast_days=5`;

  const raw = await callProtectedApi<{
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
  }>(url, { method: "GET", isAiEndpoint: false, maxRetries: 2 });

  const daily: WeatherDay[] = (raw.daily?.time ?? []).map((date, idx) => ({
    date,
    tempMax: Number(raw.daily?.temperature_2m_max?.[idx] ?? 30),
    tempMin: Number(raw.daily?.temperature_2m_min?.[idx] ?? 20),
    precipSumMm: Number(raw.daily?.precipitation_sum?.[idx] ?? 0),
    precipProbPercent: Number(raw.daily?.precipitation_probability_max?.[idx] ?? 0),
    evapotranspirationMm: Number(raw.daily?.et0_fao_evapotranspiration?.[idx] ?? 4),
    windMaxKmh: Number(raw.daily?.wind_speed_10m_max?.[idx] ?? 10),
  }));

  const current: WeatherCurrent = {
    tempC: Number(raw.current?.temperature_2m ?? daily[0]?.tempMax ?? 29),
    humidityPercent: Number(raw.current?.relative_humidity_2m ?? 60),
    precipMm: Number(raw.current?.precipitation ?? 0),
    windKmh: Number(raw.current?.wind_speed_10m ?? 10),
  };

  return {
    current,
    daily,
    fetchedAt: new Date().toISOString(),
  };
}

/**
 * Generates a complete, agronomically grounded 5-day irrigation schedule, risk score,
 * water-saving calculation, and voice brief locally using deterministic rules — ZERO Gemini calls.
 * Fully localized in EN, pure Devanagari HI, and Roman HI-EN.
 */
export function buildRuleBasedClimateAdvisory(params: {
  weather: OpenMeteoWeatherBundle;
  cropKey: string;
  soilKey: string;
  acreage: number;
  locationLabel: string;
  language: SupportedLanguage;
}): ClimateAdvisoryResponse {
  const { weather, cropKey, soilKey, acreage, locationLabel, language } = params;
  const cropName = CROP_LABELS[cropKey]?.[language] ?? cropKey;
  const soilName = SOIL_LABELS[soilKey]?.[language] ?? soilKey;
  const safeAcres = Math.max(0.5, Math.min(200, Number(acreage) || 2));

  // Soil retention factor: sandy drains fastest (needs more frequent light water); black/clay retains longer
  const soilMultiplier =
    soilKey === "sandy"
      ? 1.2
      : soilKey === "red" || soilKey === "laterite"
        ? 1.1
        : soilKey === "black" || soilKey === "clay"
          ? 0.85
          : 1.0;

  // Crop water demand factor
  const cropMultiplier = HIGH_WATER_CROPS.has(cropKey)
    ? 1.2
    : HARDY_LOW_WATER_CROPS.has(cropKey)
      ? 0.78
      : 1.0;

  let skipOrConserveDays = 0;
  let totalRecommendedMm = 0;

  const irrigationPlan: IrrigationDayPlan[] = weather.daily.map((day) => {
    const rainProb = day.precipProbPercent;
    const rainMm = day.precipSumMm;
    const maxT = day.tempMax;
    const et0 = day.evapotranspirationMm || 4;
    const baseMm = Math.round(Math.max(4, et0 * 1.45 * soilMultiplier * cropMultiplier));

    let action: IrrigationDayPlan["action"] = "Normal Irrigation";
    let recommendedMm = baseMm;
    let reason = "";

    if (rainProb >= 55 || rainMm >= 8) {
      action = "Skip Irrigation";
      recommendedMm = 0;
      skipOrConserveDays += 1;
      reason =
        language === "hi"
          ? `बारिश की संभावना ${Math.round(rainProb)}% (${rainMm.toFixed(1)} मिमी) है — सिंचाई रोककर पानी बचाएं।`
          : language === "hinglish"
            ? `Barish ka chance ${Math.round(rainProb)}% (${rainMm.toFixed(1)} mm) hai — sinchai rokar pani bachayein.`
            : `${Math.round(rainProb)}% rain expected (${rainMm.toFixed(1)} mm) — skip irrigation to save water and avoid waterlogging.`;
    } else if (maxT >= 38) {
      action = "Mulch & Conserve";
      recommendedMm = Math.round(baseMm * 0.75);
      skipOrConserveDays += 0.6;
      const totalLiters = Math.round(recommendedMm * 4046 * safeAcres * 0.001);
      reason =
        language === "hi"
          ? `अधिकतम तापमान ${Math.round(maxT)}°C है — ${soilName} में पुआल की मल्चिंग करें और शाम को लगभग ${recommendedMm} मिमी (${totalLiters} हज़ार लीटर/${safeAcres} एकड़) हल्की सिंचाई दें।`
          : language === "hinglish"
            ? `Tapman ${Math.round(maxT)}°C tak jayega — ${soilName} mein pual ki mulching karein aur shaam ko ${recommendedMm} mm (${totalLiters}k L/${safeAcres} acre) halki sinchai dein.`
            : `High heat (${Math.round(maxT)}°C) — spread straw mulch on ${soilName} and give ${recommendedMm} mm (~${totalLiters}k L for ${safeAcres} acres) light evening irrigation.`;
    } else if (
      rainProb >= 30 ||
      soilKey === "black" ||
      soilKey === "clay" ||
      HARDY_LOW_WATER_CROPS.has(cropKey)
    ) {
      action = "Light Drip";
      recommendedMm = Math.round(baseMm * 0.65);
      skipOrConserveDays += 0.5;
      reason =
        language === "hi"
          ? `${cropName} और ${soilName} के लिए सुबह ${recommendedMm} मिमी हल्की ड्रिप/नाली सिंचाई पर्याप्त है।`
          : language === "hinglish"
            ? `${cropName} aur ${soilName} ke liye subah ${recommendedMm} mm halki drip ya nali sinchai kaafi hai.`
            : `Apply ${recommendedMm} mm light morning drip/furrow irrigation suited for ${cropName} in ${soilName}.`;
    } else {
      action = "Normal Irrigation";
      recommendedMm = baseMm;
      reason =
        language === "hi"
          ? `मौसम शुष्क है (${Math.round(maxT)}°C) — ${cropName} के लिए सुबह ${recommendedMm} मिमी नियमित सिंचाई करें।`
          : language === "hinglish"
            ? `Mausam sookha hai (${Math.round(maxT)}°C) — ${cropName} ke liye subah ${recommendedMm} mm niyamit sinchai karein.`
            : `Dry weather (${Math.round(maxT)}°C) — provide ${recommendedMm} mm regular morning irrigation for ${cropName}.`;
    }

    totalRecommendedMm += recommendedMm;

    return {
      dayLabel: formatShortDate(day.date, language),
      action,
      recommendedMm,
      reason,
    };
  });

  // Compute fungal / disease risk from humidity, rain, and temperature
  const avgHumidity = weather.current.humidityPercent;
  const maxRainProb = Math.max(
    0,
    ...weather.daily.map((d) => d.precipProbPercent)
  );
  const peakTemp = Math.max(
    weather.current.tempC,
    ...weather.daily.map((d) => d.tempMax)
  );
  const peakWind = Math.max(
    weather.current.windKmh,
    ...weather.daily.map((d) => d.windMaxKmh)
  );

  let riskLevel: ClimateAdvisory["riskLevel"] = "Low";
  if ((avgHumidity >= 78 && maxRainProb >= 45) || maxRainProb >= 75) {
    riskLevel = "High";
  } else if (avgHumidity >= 65 || maxRainProb >= 35 || peakTemp >= 39) {
    riskLevel = "Moderate";
  }

  const estimatedWeeklyWaterSavedPercent = Math.min(
    55,
    Math.max(12, Math.round(14 + skipOrConserveDays * 9))
  );

  const fungalRiskSummary =
    riskLevel === "High"
      ? language === "hi"
        ? `अधिक नमी (${Math.round(avgHumidity)}%) और बारिश के कारण ${cropName} में झुलसा व फफूंद रोग का खतरा अधिक है। बारिश रुकने पर नीम का तेल या ट्राइकोडर्मा छिड़कें।`
        : language === "hinglish"
          ? `Zyada nami (${Math.round(avgHumidity)}%) aur barish ke kaaran ${cropName} mein jhulsa aur fungus ka khatra zyada hai. Barish rukne par Neem oil ya Trichoderma spray karein.`
          : `High humidity (${Math.round(avgHumidity)}%) and rain increase blight and fungal risk in ${cropName}. Spray Neem oil or Trichoderma once leaves dry.`
      : riskLevel === "Moderate"
        ? language === "hi"
          ? `नमी मध्यम (${Math.round(avgHumidity)}%) है — ${cropName} की निचली पत्तियों की हर 3 दिन में जाँच करें।`
          : language === "hinglish"
            ? `Nami madhyam (${Math.round(avgHumidity)}%) hai — ${cropName} ke neeche ke patton ki har 3 din mein jaanch karein.`
            : `Moderate humidity (${Math.round(avgHumidity)}%) — inspect lower leaves of ${cropName} every 3 days for early spots.`
        : language === "hi"
          ? `मौसम अनुकूल है — ${cropName} में फफूंद रोग का जोखिम कम है।`
          : language === "hinglish"
            ? `Mausam anukool hai — ${cropName} mein fungus rog ka khatra kam hai.`
            : `Favorable dry airflow keeps fungal disease pressure low for ${cropName}.`;

  const heatStressAlert =
    peakTemp >= 38
      ? language === "hi"
        ? `अगले 5 दिनों में तापमान ${Math.round(peakTemp)}°C तक जा सकता है — दोपहर में छिड़काव न करें और शाम को हल्की सिंचाई दें।`
        : language === "hinglish"
          ? `Agle 5 dinon mein tapman ${Math.round(peakTemp)}°C tak ja sakta hai — dopahar mein spray na karein aur shaam ko halki sinchai dein.`
          : `Temperatures may reach ${Math.round(peakTemp)}°C — avoid midday sprays and irrigate lightly in the evening.`
      : language === "hi"
        ? "अगले 5 दिनों में अत्यधिक लू की आशंका नहीं है।"
        : language === "hinglish"
          ? "Agle 5 dinon mein tez loo ka khatra nahi hai."
          : "No severe heatwave stress expected over the next 5 days.";

  const bestSprayWindow =
    peakWind >= 24
      ? language === "hi"
        ? "सुबह 6:00 – 8:00 बजे (शांत हवा में)"
        : language === "hinglish"
          ? "Subah 6:00 – 8:00 baje (shaant hawa mein)"
          : "6:00 AM – 8:00 AM (calm morning breeze)"
      : language === "hi"
        ? "सुबह 6:30 – 9:00 बजे या शाम 4:30 – 6:00 बजे"
        : language === "hinglish"
          ? "Subah 6:30 – 9:00 baje ya shaam 4:30 – 6:00 baje"
          : "6:30 AM – 9:00 AM or 4:30 PM – 6:00 PM";

  const climateSmartTips =
    language === "hi"
      ? [
          `${safeAcres} एकड़ ${cropName} (${soilName}) के लिए अगले 5 दिनों में कुल लगभग ${totalRecommendedMm} मिमी सिंचाई पर्याप्त रहेगी।`,
          "कतारों के बीच 3 इंच पुआल की मल्चिंग करने से नमी लंबे समय तक बनी रहती है।",
          "बारिश से पहले किसी भी जैविक दवाई या खाद का छिड़काव न करें।",
        ]
      : language === "hinglish"
        ? [
            `${safeAcres} acre ${cropName} (${soilName}) ke liye agle 5 din mein lagbhag ${totalRecommendedMm} mm sinchai kaafi rahegi.`,
            "Katar ke beech 3 inch pual ki mulching karne se mitti ki nami bani rehti hai.",
            "Barish se pehle kisi bhi organic spray ya khad ka chhidkav na karein.",
          ]
        : [
            `For ${safeAcres} acres of ${cropName} in ${soilName}, about ${totalRecommendedMm} mm total irrigation over 5 days is sufficient.`,
            "Spread 3 inches of straw mulch between rows to cut evaporation by up to 30%.",
            "Avoid spraying organic inputs within 12 hours before expected rainfall.",
          ];

  const voiceBrief =
    language === "hi"
      ? `${locationLabel} में अभी तापमान ${Math.round(weather.current.tempC)} डिग्री और नमी ${Math.round(avgHumidity)} प्रतिशत है। ${cropName} के लिए स्मार्ट सिंचाई अपनाकर आप इस सप्ताह लगभग ${estimatedWeeklyWaterSavedPercent} प्रतिशत पानी बचा सकते हैं। ${fungalRiskSummary}`
      : language === "hinglish"
        ? `${locationLabel} mein abhi tapman ${Math.round(weather.current.tempC)} degree aur nami ${Math.round(avgHumidity)} percent hai. ${cropName} ke liye smart sinchai apnakar aap is hafte lagbhag ${estimatedWeeklyWaterSavedPercent} percent pani bacha sakte hain. ${fungalRiskSummary}`
        : `In ${locationLabel}, current temperature is ${Math.round(weather.current.tempC)} degrees with ${Math.round(avgHumidity)} percent humidity. Following this irrigation schedule for ${cropName} can save roughly ${estimatedWeeklyWaterSavedPercent} percent water this week.`;

  return {
    weather: {
      current: weather.current,
      daily: weather.daily,
    },
    advisory: {
      riskLevel,
      fungalRiskSummary,
      heatStressAlert,
      bestSprayWindow,
      estimatedWeeklyWaterSavedPercent,
      irrigationPlan,
      climateSmartTips,
      voiceBrief,
    },
    fetchedAt: weather.fetchedAt,
  };
}

export function buildWeatherCacheKey(
  loc: FarmLocation,
  cropKey: string,
  soilKey: string,
  language: SupportedLanguage
): string {
  const lat = loc.latitude.toFixed(2);
  const lon = loc.longitude.toFixed(2);
  return `kisanvision_climate_v3_${lat}_${lon}_${cropKey}_${soilKey}_${language}`;
}

export function buildRawWeatherCacheKey(loc: FarmLocation): string {
  return `kisanvision_openmeteo_raw_v1_${loc.latitude.toFixed(2)}_${loc.longitude.toFixed(2)}`;
}
