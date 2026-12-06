import type { FarmLocation, SupportedLanguage } from "../types/kisan";
import type { OpenMeteoWeatherBundle } from "./climateEngine";
import {
  CROP_LABELS,
  SOIL_LABELS,
  getLocationLabel,
  getRegionalCropsForState,
} from "../data/indiaLocations";
import { readOfflineCache, writeOfflineCache } from "./media";

const QA_CACHE_STORAGE_KEY = "kisanvision_advisor_qa_cache_v1";
const MAX_CACHED_QA = 40;

interface CachedQaEntry {
  answer: string;
  savedAt: number;
}

export interface AdvisorFarmContext {
  location: FarmLocation;
  cropKey: string;
  soilKey: string;
  acreage: number;
  liveWeather: OpenMeteoWeatherBundle | null;
}

export function normalizeQuestionKey(question: string): string {
  return question
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140);
}

export function buildAdvisorCacheKey(
  question: string,
  location: FarmLocation,
  language: SupportedLanguage
): string {
  const normQ = normalizeQuestionKey(question);
  const locKey = `${location.stateCode}_${location.district.toLowerCase().replace(/\s+/g, "-")}`;
  return `${normQ}::${locKey}::${language}`;
}

export function getCachedAdvisorAnswer(
  question: string,
  location: FarmLocation,
  language: SupportedLanguage
): string | null {
  const store = readOfflineCache<Record<string, CachedQaEntry>>(
    QA_CACHE_STORAGE_KEY,
    {}
  );
  const key = buildAdvisorCacheKey(question, location, language);
  return store[key]?.answer ?? null;
}

export function saveCachedAdvisorAnswer(
  question: string,
  location: FarmLocation,
  language: SupportedLanguage,
  answer: string
): void {
  const trimmed = answer.trim();
  if (!trimmed) return;
  const store = readOfflineCache<Record<string, CachedQaEntry>>(
    QA_CACHE_STORAGE_KEY,
    {}
  );
  const key = buildAdvisorCacheKey(question, location, language);
  store[key] = { answer: trimmed, savedAt: Date.now() };

  const entries = Object.entries(store);
  if (entries.length > MAX_CACHED_QA) {
    entries.sort((a, b) => b[1].savedAt - a[1].savedAt);
    writeOfflineCache(
      QA_CACHE_STORAGE_KEY,
      Object.fromEntries(entries.slice(0, MAX_CACHED_QA))
    );
    return;
  }
  writeOfflineCache(QA_CACHE_STORAGE_KEY, store);
}

/**
 * Formats structured location + crop + soil + farm size + live weather context
 * so every AI advisor answer is tailored to the farmer's live field conditions.
 */
export function buildAdvisorContextPayload(
  ctx: AdvisorFarmContext,
  language: SupportedLanguage
): {
  locationLabel: string;
  district: string;
  stateName: string;
  village: string;
  latitude: number;
  longitude: number;
  crop: string;
  soil: string;
  acreage: number;
  weatherSummary: string;
  regionalCrops: string;
} {
  const locationLabel = getLocationLabel(ctx.location, language);
  const crop =
    CROP_LABELS[ctx.cropKey]?.[language] ??
    getRegionalCropsForState(ctx.location.stateCode, language)[0]?.label ??
    ctx.cropKey;
  const soil =
    SOIL_LABELS[ctx.soilKey]?.[language] ?? SOIL_LABELS.alluvial[language];
  const regionalCrops = getRegionalCropsForState(
    ctx.location.stateCode,
    language
  )
    .map((c) => c.label)
    .join(", ");

  let weatherSummary = "Live weather not loaded yet";
  if (ctx.liveWeather) {
    const cur = ctx.liveWeather.current;
    const today = ctx.liveWeather.daily[0];
    const rainProb = today ? Math.round(today.precipProbPercent) : 0;
    const rainMm = today ? today.precipSumMm.toFixed(1) : "0.0";
    weatherSummary = `Temp ${cur.tempC.toFixed(1)}°C, Humidity ${Math.round(
      cur.humidityPercent
    )}%, Wind ${cur.windKmh.toFixed(1)} km/h, Today rain chance ${rainProb}% (${rainMm} mm)`;
  }

  return {
    locationLabel,
    district: ctx.location.district,
    stateName: ctx.location.stateName,
    village: ctx.location.village || "",
    latitude: ctx.location.latitude,
    longitude: ctx.location.longitude,
    crop,
    soil,
    acreage: ctx.acreage,
    weatherSummary,
    regionalCrops,
  };
}

type FallbackTopic =
  | "irrigation"
  | "fertilizer"
  | "pest"
  | "weather"
  | "mandi"
  | "scheme"
  | "general";

function detectTopic(question: string): FallbackTopic {
  const q = question.toLowerCase();

  if (
    /(irrigat|water|drip|sinchai|sichai|pani|paani|सिंचाई|पानी|ड्रिप|नमी)/i.test(
      q
    )
  ) {
    return "irrigation";
  }
  if (
    /(fertiliz|manure|urea|dap|npk|jeevamrit|jivamrit|compost|soil|khad|khaad|mitti|उर्वरक|खाद|यूरिया|जीवामृत|मिट्टी|गोबर)/i.test(
      q
    )
  ) {
    return "fertilizer";
  }
  if (
    /(pest|insect|disease|blight|fungus|neem|spray|leaf|spot|rust|keeda|kida|keet|bimari|rog|chhidkav|dawai|patta|पत्ती|कीट|कीड़ा|रोग|बीमारी|नीम|छिड़काव|झुलसा)/i.test(
      q
    )
  ) {
    return "pest";
  }
  if (
    /(weather|rain|heat|temp|wind|forecast|storm|mausam|barish|baarish|garmi|loo|hawa|मौसम|बारिश|गर्मी|लू|तापमान|हवा)/i.test(
      q
    )
  ) {
    return "weather";
  }
  if (
    /(mandi|price|rate|market|sell|bhav|bhaav|daam|bechna|मंडी|भाव|दाम|बाज़ार|कीमत|बेच)/i.test(
      q
    )
  ) {
    return "mandi";
  }
  if (
    /(scheme|yojana|yojna|pm-kisan|pm kisan|kisan|bima|subsidy|loan|kcc|योजना|पीएम|बीमा|सब्सिडी|कर्ज)/i.test(
      q
    )
  ) {
    return "scheme";
  }
  return "general";
}

/**
 * Offline rule-based farming advisor fallback (max 5 short step-by-step lines)
 * in all 3 languages (EN, pure Devanagari HI, Roman HI-EN), grounded in the farmer's
 * live location, crop, soil, farm size, and Open-Meteo weather.
 */
export function buildOfflineAdvisorAnswer(
  question: string,
  ctx: AdvisorFarmContext,
  language: SupportedLanguage
): string {
  const topic = detectTopic(question);
  const loc = getLocationLabel(ctx.location, language);
  const crop =
    CROP_LABELS[ctx.cropKey]?.[language] ??
    getRegionalCropsForState(ctx.location.stateCode, language)[0]?.label ??
    ctx.cropKey;
  const soil =
    SOIL_LABELS[ctx.soilKey]?.[language] ?? SOIL_LABELS.alluvial[language];
  const acres = ctx.acreage;

  const temp = ctx.liveWeather
    ? `${Math.round(ctx.liveWeather.current.tempC)}°C`
    : null;
  const rainProb = ctx.liveWeather?.daily?.[0]
    ? Math.round(ctx.liveWeather.daily[0].precipProbPercent)
    : null;
  const humidity = ctx.liveWeather
    ? `${Math.round(ctx.liveWeather.current.humidityPercent)}%`
    : null;

  if (topic === "irrigation") {
    const rainHold = rainProb !== null && rainProb >= 50;
    if (language === "hi") {
      return [
        `1. ${loc} में ${crop} (${soil}, ${acres} एकड़) के लिए सिंचाई सलाह:`,
        rainHold
          ? `2. आज बारिश की संभावना ${rainProb}% है — अभी सिंचाई रोककर पानी बचाएं।`
          : `2. सुबह 6-8 बजे या शाम 5 बजे के बाद हल्की ड्रिप या नाली से सिंचाई करें।`,
        `3. खेत की ऊपरी 2 इंच मिट्टी दबाकर नमी जांचें, सूखी होने पर ही पानी दें।`,
        `4. जड़ों के पास पुआल की मल्चिंग करने से 30% तक पानी की बचत होती है।`,
      ].join("\n");
    }
    if (language === "hinglish") {
      return [
        `1. ${loc} mein ${crop} (${soil}, ${acres} acre) ke liye sinchai salah:`,
        rainHold
          ? `2. Aaj barish ka chance ${rainProb}% hai — abhi sinchai rokar pani bachayein.`
          : `2. Subah 6-8 baje ya shaam 5 baje ke baad halki drip ya nali se pani dein.`,
        `3. Mitti ki upari 2 inch nami check karein, sookhi hone par hi sinchai karein.`,
        `4. Jadon ke paas pual ki mulching karne se 30% tak pani bachta hai.`,
      ].join("\n");
    }
    return [
      `1. Irrigation plan for ${crop} in ${loc} (${soil}, ${acres} acres):`,
      rainHold
        ? `2. Rain chance today is ${rainProb}% — skip irrigation now to save water.`
        : `2. Irrigate lightly early morning (6-8 AM) or after 5 PM via drip or furrow.`,
      `3. Check soil moisture 2 inches deep before watering to avoid root rot.`,
      `4. Apply straw mulch around roots to cut water loss by up to 30%.`,
    ].join("\n");
  }

  if (topic === "fertilizer") {
    if (language === "hi") {
      return [
        `1. ${loc} की ${soil} में ${crop} (${acres} एकड़) के लिए जैविक खाद सलाह:`,
        `2. जीवामृत बनाएं: 200 लीटर पानी + 10 किग्रा गोबर + 10 लीटर गोमूत्र + 2 किग्रा गुड़ व बेसन (48 घंटे रखें)।`,
        `3. सिंचाई के पानी के साथ ${acres * 200} लीटर जीवामृत हर 15 दिन में खेत में चलाएं।`,
        `4. रासायनिक यूरिया की मात्रा 25% कम करें और केंचुआ खाद या हरी खाद मिलाएं।`,
      ].join("\n");
    }
    if (language === "hinglish") {
      return [
        `1. ${loc} ki ${soil} mein ${crop} (${acres} acre) ke liye organic khad salah:`,
        `2. Jeevamrit banayein: 200 L pani + 10 kg gobar + 10 L gomutra + 2 kg gud aur besan (48 ghante rakhein).`,
        `3. Sinchai ke pani ke saath ${acres * 200} L Jeevamrit har 15 din mein khet mein chalayein.`,
        `4. Chemical urea 25% kam karein aur vermicompost ya hari khad milayein.`,
      ].join("\n");
    }
    return [
      `1. Organic fertilizer plan for ${crop} in ${loc} (${soil}, ${acres} acres):`,
      `2. Prepare Jeevamrit: 200 L water + 10 kg cow dung + 10 L cow urine + 2 kg jaggery & gram flour (ferment 48 hrs).`,
      `3. Apply ${acres * 200} L Jeevamrit with irrigation water every 15 days.`,
      `4. Cut synthetic urea by 25% and add vermicompost to strengthen soil microbes.`,
    ].join("\n");
  }

  if (topic === "pest") {
    if (language === "hi") {
      return [
        `1. ${loc} में ${crop} के कीट व रोग से बचाव के लिए तुरंत जैविक उपाय:`,
        `2. सबसे पहले रोगग्रस्त या पीली पत्तियों को तोड़कर खेत से बाहर नष्ट करें।`,
        `3. 15 लीटर पानी में 45 मि.ली. नीम का तेल (1500 PPM) और 1 चम्मच साबुन मिलाकर छिड़काव करें।`,
        `4. छिड़काव हमेशा सुबह या शाम शांत हवा में करें; बारिश की संभावना हो तो टालें।`,
        `5. गंभीर समस्या में किसान कॉल सेंटर 1800-180-1551 पर निःशुल्क बात करें।`,
      ].join("\n");
    }
    if (language === "hinglish") {
      return [
        `1. ${loc} mein ${crop} ke keet aur rog se bachav ka turant organic upay:`,
        `2. Sabse pehle kharab ya peeli pattiyon ko tod kar khet se bahar hata dein.`,
        `3. 15 L pani mein 45 ml Neem oil (1500 PPM) aur 1 chammach sabun milakar spray karein.`,
        `4. Spray subah ya shaam shaant hawa mein karein; barish ho toh spray taal dein.`,
        `5. Zyada nuksan hone par Kisan Call Center 1800-180-1551 par free call karein.`,
      ].join("\n");
    }
    return [
      `1. Immediate organic pest control for ${crop} in ${loc}:`,
      `2. Remove and destroy heavily infected or yellowing leaves from the field first.`,
      `3. Spray 45 ml Neem oil (1500 PPM) with mild soap per 15 L water evenly under leaves.`,
      `4. Spray only during calm sunrise or evening hours, and avoid spraying before rain.`,
      `5. For severe outbreaks, call Kisan Call Center toll-free at 1800-180-1551.`,
    ].join("\n");
  }

  if (topic === "weather") {
    if (language === "hi") {
      return [
        `1. ${loc} का मौसम सारांश${temp ? `: तापमान ${temp}, नमी ${humidity}` : ""}।`,
        rainProb !== null && rainProb >= 50
          ? `2. बारिश की संभावना ${rainProb}% है — सिंचाई और छिड़काव रोक दें तथा जल निकासी साफ़ रखें।`
          : `2. अगले 24 घंटे छिड़काव के लिए अनुकूल हैं — सुबह 6 से 9 बजे के बीच जैविक स्प्रे करें।`,
        `3. ${crop} में अधिक गर्मी होने पर पुआल की मल्चिंग करें और शाम को हल्की सिंचाई दें।`,
        `4. पूरे 5 दिन के लाइव अलर्ट के लिए 'मौसम और अलर्ट' टैब देखें।`,
      ].join("\n");
    }
    if (language === "hinglish") {
      return [
        `1. ${loc} ka live mausam${temp ? `: tapman ${temp}, nami ${humidity}` : ""}.`,
        rainProb !== null && rainProb >= 50
          ? `2. Barish ka chance ${rainProb}% hai — sinchai aur spray rokein aur khet se pani nikasi saaf rakhein.`
          : `2. Agle 24 ghante spray ke liye theek hain — subah 6 se 9 baje ke beech organic spray karein.`,
        `3. ${crop} mein garmi badhne par pual ki mulching karein aur shaam ko halki sinchai dein.`,
        `4. Poore 5 din ke live weather alerts ke liye 'Mausam & Alerts' tab dekhein.`,
      ].join("\n");
    }
    return [
      `1. Weather guidance for ${loc}${temp ? ` (${temp}, humidity ${humidity})` : ""}:`,
      rainProb !== null && rainProb >= 50
        ? `2. Rain probability is ${rainProb}% — skip irrigation, pause sprays, and clear drainage channels.`
        : `2. Calm conditions ahead — best organic spray window is 6 AM to 9 AM tomorrow.`,
      `3. Protect ${crop} from heat stress with straw mulching and light evening watering.`,
      `4. Open the Climate & Alerts tab for the full 5-day Open-Meteo irrigation table.`,
    ].join("\n");
  }

  if (topic === "mandi") {
    if (language === "hi") {
      return [
        `1. ${loc} में ${crop} बेचने से पहले मंडी सुझाव:`,
        `2. 'मंडी भाव' टैब में अपने ज़िले और राज्य के ताज़ा थोक भाव (₹/क्विंटल) जांचें।`,
        `3. उपज की सफ़ाई और ग्रेडिंग करके ले जाने पर ₹100–250 प्रति क्विंटल अधिक दाम मिलते हैं।`,
        `4. ई-नाम (e-NAM) पोर्टल या नज़दीकी एपीएमसी मंडी में न्यूनतम समर्थन मूल्य (MSP) से तुलना करें।`,
      ].join("\n");
    }
    if (language === "hinglish") {
      return [
        `1. ${loc} mein ${crop} bechne se pehle mandi salah:`,
        `2. 'Mandi Bhav' tab mein apne zila aur state ke taaza thok rate (₹/quintal) check karein.`,
        `3. Fasal ko saaf aur grade karke le jaane par ₹100–250/quintal zyada bhav milta hai.`,
        `4. Bechte samay APMC mandi aur e-NAM par MSP se rate zaroor compare karein.`,
      ].join("\n");
    }
    return [
      `1. Mandi selling tips for ${crop} near ${loc}:`,
      `2. Check the Mandi Bhav tab for nearby APMC district and state-level wholesale rates (₹/quintal).`,
      `3. Clean and grade your produce before transport to earn ₹100–250/quintal better prices.`,
      `4. Compare local mandi offers with government MSP and e-NAM rates before selling.`,
    ].join("\n");
  }

  if (topic === "scheme") {
    if (language === "hi") {
      return [
        `1. ${loc} के किसानों के लिए प्रमुख सरकारी योजनाएं:`,
        `2. पीएम-किसान: सालाना ₹6,000 (तीन किस्तों में) सीधे बैंक खाते में — आधार व खतौनी ज़रूरी।`,
        `3. पीएम फसल बीमा (PMFBY): खरीफ 2% व रबी 1.5% प्रीमियम पर बाढ़, सूखा और कीट से सुरक्षा।`,
        `4. मृदा स्वास्थ्य कार्ड व ड्रिप सब्सिडी के लिए नज़दीकी सीएससी या कृषि कार्यालय में आवेदन करें।`,
      ].join("\n");
    }
    if (language === "hinglish") {
      return [
        `1. ${loc} ke kisano ke liye mukhya sarkari yojanaayein:`,
        `2. PM-KISAN: saalana ₹6,000 (3 kiston mein) seedhe bank khate mein — Aadhaar aur zameen kagaz chahiye.`,
        `3. PM Fasal Bima (PMFBY): Kharif 2% aur Rabi 1.5% premium par barish, sookha aur keet se suraksha.`,
        `4. Soil Health Card aur drip subsidy ke liye nazdeeki CSC center ya krishi karyalay mein apply karein.`,
      ].join("\n");
    }
    return [
      `1. Key government schemes for farmers in ${loc}:`,
      `2. PM-KISAN: ₹6,000/year directly to your bank account — keep Aadhaar and land records linked.`,
      `3. PM Fasal Bima Yojana: Crop insurance at 2% Kharif / 1.5% Rabi premium against weather and pests.`,
      `4. Apply via your nearest CSC center or KVK for Soil Health Cards and drip irrigation subsidies.`,
    ].join("\n");
  }

  // General location-aware fallback
  if (language === "hi") {
    return [
      `1. ${loc} में ${crop} (${soil}, ${acres} एकड़) के लिए व्यावहारिक सलाह:`,
      `2. हर 15 दिन में जीवामृत और सुबह के समय नीम के तेल का छिड़काव फसल को स्वस्थ रखता है।`,
      `3. पत्ती पर दाग दिखें तो 'फसल डॉक्टर' में फोटो लेकर तुरंत जैविक इलाज जानें।`,
      `4. विशेषज्ञ सहायता के लिए निःशुल्क किसान कॉल सेंटर 1800-180-1551 पर कॉल करें।`,
    ].join("\n");
  }
  if (language === "hinglish") {
    return [
      `1. ${loc} mein ${crop} (${soil}, ${acres} acre) ke liye kheti salah:`,
      `2. Har 15 din mein Jeevamrit aur subah Neem oil spray karne se fasal swasth rehti hai.`,
      `3. Patte par daag dikhein toh 'Fasal Doctor' mein photo daalkar turant organic ilaj dekhein.`,
      `4. Free expert madad ke liye Kisan Call Center 1800-180-1551 par call karein.`,
    ].join("\n");
  }
  return [
    `1. Practical farming guidance for ${crop} in ${loc} (${soil}, ${acres} acres):`,
    `2. Apply Jeevamrit every 15 days and preventive morning Neem oil spray to protect yield.`,
    `3. If you spot leaf damage, scan a clear daylight photo in Crop Doctor for organic recipes.`,
    `4. For free 24x7 expert support, call the Kisan Call Center at 1800-180-1551.`,
  ].join("\n");
}
