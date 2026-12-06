import type {
  FarmLocation,
  FasalCropRecommendation,
  FasalSalahResult,
  FarmSeason,
  KeetDiagnosis,
  KharchCategory,
  SoilHealthPlan,
  SoilHealthValues,
  SoilParameterKey,
  SoilRating,
  SupportedLanguage,
  WaterAvailability,
} from "../types/kisan";
import {
  CROP_LABELS,
  SOIL_LABELS,
  getRegionalCropsForState,
} from "../data/indiaLocations";

/**
 * Auto-detect Indian agricultural season from current date:
 * - Kharif (Monsoon): June – October
 * - Rabi (Winter): November – February
 * - Zaid (Summer): March – May
 */
export function detectCurrentSeason(date = new Date()): FarmSeason {
  const month = date.getMonth() + 1; // 1-12
  if (month >= 6 && month <= 10) return "Kharif";
  if (month >= 3 && month <= 5) return "Zaid";
  return "Rabi";
}

interface CropEconProfile {
  yieldPerAcre: Record<SupportedLanguage, string>;
  costPerAcre: number;
  incomePerAcre: number;
  seasons: FarmSeason[];
  waterNeed: WaterAvailability[];
  sowing: Record<FarmSeason, Record<SupportedLanguage, string>>;
  harvest: Record<FarmSeason, Record<SupportedLanguage, string>>;
  risk: "Low" | "Moderate" | "High";
  why: Record<SupportedLanguage, string>;
}

const CROP_ECON_DB: Record<string, CropEconProfile> = {
  paddy: {
    yieldPerAcre: { en: "20–24 quintal/acre", hi: "20–24 क्विंटल/एकड़", hinglish: "20–24 quintal/acre" },
    costPerAcre: 16500,
    incomePerAcre: 51000,
    seasons: ["Kharif"],
    waterNeed: ["canal", "tube-well"],
    sowing: {
      Kharif: { en: "June 15 – July 15", hi: "15 जून – 15 जुलाई", hinglish: "15 June – 15 July" },
      Rabi: { en: "Nov 15 – Dec 10", hi: "15 नवंबर – 10 दिसंबर", hinglish: "15 Nov – 10 Dec" },
      Zaid: { en: "Feb 15 – Mar 10", hi: "15 फरवरी – 10 मार्च", hinglish: "15 Feb – 10 March" },
    },
    harvest: {
      Kharif: { en: "Oct 15 – Nov 15", hi: "15 अक्टूबर – 15 नवंबर", hinglish: "15 Oct – 15 Nov" },
      Rabi: { en: "Mar 20 – Apr 15", hi: "20 मार्च – 15 अप्रैल", hinglish: "20 March – 15 April" },
      Zaid: { en: "May 25 – June 15", hi: "25 मई – 15 जून", hinglish: "25 May – 15 June" },
    },
    risk: "Low",
    why: {
      en: "Assured MSP procurement, strong monsoon suitability, and steady local mandi demand.",
      hi: "सुनिश्चित एमएसपी खरीद, मानसून के लिए उपयुक्त और स्थानीय मंडी में पक्की मांग।",
      hinglish: "MSP kharid pakki hai, monsoon ke liye best hai aur mandi mein steady demand rehti hai.",
    },
  },
  wheat: {
    yieldPerAcre: { en: "18–21 quintal/acre", hi: "18–21 क्विंटल/एकड़", hinglish: "18–21 quintal/acre" },
    costPerAcre: 14500,
    incomePerAcre: 47500,
    seasons: ["Rabi"],
    waterNeed: ["tube-well", "canal", "rain-fed"],
    sowing: {
      Kharif: { en: "Nov 5 – Nov 30", hi: "5 नवंबर – 30 नवंबर", hinglish: "5 Nov – 30 Nov" },
      Rabi: { en: "Nov 5 – Nov 30", hi: "5 नवंबर – 30 नवंबर", hinglish: "5 Nov – 30 Nov" },
      Zaid: { en: "Nov 10 – Nov 30", hi: "10 नवंबर – 30 नवंबर", hinglish: "10 Nov – 30 Nov" },
    },
    harvest: {
      Kharif: { en: "Mar 25 – Apr 20", hi: "25 मार्च – 20 अप्रैल", hinglish: "25 March – 20 April" },
      Rabi: { en: "Mar 25 – Apr 20", hi: "25 मार्च – 20 अप्रैल", hinglish: "25 March – 20 April" },
      Zaid: { en: "Mar 25 – Apr 20", hi: "25 मार्च – 20 अप्रैल", hinglish: "25 March – 20 April" },
    },
    risk: "Low",
    why: {
      en: "Low pest risk in winter, reliable MSP rate, and good return with 4–5 timely irrigations.",
      hi: "सर्दियों में कीट का खतरा कम, भरोसेमंद एमएसपी भाव और 4–5 सिंचाई में अच्छा मुनाफा।",
      hinglish: "Sardiyon mein keede kam lagte hain, MSP pakka milta hai aur 4–5 sinchai mein achha munafa hai.",
    },
  },
  mustard: {
    yieldPerAcre: { en: "7–9 quintal/acre", hi: "7–9 क्विंटल/एकड़", hinglish: "7–9 quintal/acre" },
    costPerAcre: 9500,
    incomePerAcre: 44000,
    seasons: ["Rabi"],
    waterNeed: ["rain-fed", "tube-well", "canal"],
    sowing: {
      Kharif: { en: "Oct 10 – Nov 5", hi: "10 अक्टूबर – 5 नवंबर", hinglish: "10 Oct – 5 Nov" },
      Rabi: { en: "Oct 10 – Nov 5", hi: "10 अक्टूबर – 5 नवंबर", hinglish: "10 Oct – 5 Nov" },
      Zaid: { en: "Oct 15 – Nov 5", hi: "15 अक्टूबर – 5 नवंबर", hinglish: "15 Oct – 5 Nov" },
    },
    harvest: {
      Kharif: { en: "Feb 20 – Mar 15", hi: "20 फरवरी – 15 मार्च", hinglish: "20 Feb – 15 March" },
      Rabi: { en: "Feb 20 – Mar 15", hi: "20 फरवरी – 15 मार्च", hinglish: "20 Feb – 15 March" },
      Zaid: { en: "Feb 20 – Mar 15", hi: "20 फरवरी – 15 मार्च", hinglish: "20 Feb – 15 March" },
    },
    risk: "Low",
    why: {
      en: "Needs very little water (only 1–2 irrigations), low input cost, and high oilseed mandi price.",
      hi: "बहुत कम पानी (केवल 1–2 सिंचाई) की ज़रूरत, कम लागत और मंडी में ऊंचा तिलहन भाव।",
      hinglish: "Bahut kam pani (sirf 1–2 sinchai) lagta hai, kharch kam hai aur mandi bhav achha milta hai.",
    },
  },
  gram: {
    yieldPerAcre: { en: "7–8 quintal/acre", hi: "7–8 क्विंटल/एकड़", hinglish: "7–8 quintal/acre" },
    costPerAcre: 10000,
    incomePerAcre: 43000,
    seasons: ["Rabi"],
    waterNeed: ["rain-fed", "tube-well", "canal"],
    sowing: {
      Kharif: { en: "Oct 15 – Nov 15", hi: "15 अक्टूबर – 15 नवंबर", hinglish: "15 Oct – 15 Nov" },
      Rabi: { en: "Oct 15 – Nov 15", hi: "15 अक्टूबर – 15 नवंबर", hinglish: "15 Oct – 15 Nov" },
      Zaid: { en: "Oct 15 – Nov 15", hi: "15 अक्टूबर – 15 नवंबर", hinglish: "15 Oct – 15 Nov" },
    },
    harvest: {
      Kharif: { en: "Feb 25 – Mar 25", hi: "25 फरवरी – 25 मार्च", hinglish: "25 Feb – 25 March" },
      Rabi: { en: "Feb 25 – Mar 25", hi: "25 फरवरी – 25 मार्च", hinglish: "25 Feb – 25 March" },
      Zaid: { en: "Feb 25 – Mar 25", hi: "25 फरवरी – 25 मार्च", hinglish: "25 Feb – 25 March" },
    },
    risk: "Low",
    why: {
      en: "Drought-tolerant pulse that fixes natural nitrogen in soil and cuts next crop's urea cost.",
      hi: "कम पानी में होने वाली दलहनी फसल जो मिट्टी में प्राकृतिक नाइट्रोजन बढ़ाकर यूरिया खर्च घटाती है।",
      hinglish: "Kam pani mein chalne wali dalhani fasal hai, mitti mein nitrogen badhati hai aur urea kharch ghatati hai.",
    },
  },
  maize: {
    yieldPerAcre: { en: "22–26 quintal/acre", hi: "22–26 क्विंटल/एकड़", hinglish: "22–26 quintal/acre" },
    costPerAcre: 15000,
    incomePerAcre: 52000,
    seasons: ["Kharif", "Rabi", "Zaid"],
    waterNeed: ["rain-fed", "tube-well", "canal"],
    sowing: {
      Kharif: { en: "June 15 – July 10", hi: "15 जून – 10 जुलाई", hinglish: "15 June – 10 July" },
      Rabi: { en: "Oct 20 – Nov 15", hi: "20 अक्टूबर – 15 नवंबर", hinglish: "20 Oct – 15 Nov" },
      Zaid: { en: "Feb 20 – Mar 15", hi: "20 फरवरी – 15 मार्च", hinglish: "20 Feb – 15 March" },
    },
    harvest: {
      Kharif: { en: "Sept 25 – Oct 20", hi: "25 सितंबर – 20 अक्टूबर", hinglish: "25 Sept – 20 Oct" },
      Rabi: { en: "Mar 10 – Apr 5", hi: "10 मार्च – 5 अप्रैल", hinglish: "10 March – 5 April" },
      Zaid: { en: "May 25 – June 15", hi: "25 मई – 15 जून", hinglish: "25 May – 15 June" },
    },
    risk: "Low",
    why: {
      en: "Grows well across Kharif, Rabi, and Zaid with strong poultry-feed and ethanol buyer demand.",
      hi: "खरीफ, रबी और ज़ायद तीनों मौसम में बढ़िया उपज और पोल्ट्री व एथेनॉल बाज़ार में तेज़ मांग।",
      hinglish: "Kharif, Rabi aur Zaid teeno mein achha chalta hai aur mandi mein steady demand rehti hai.",
    },
  },
  cotton: {
    yieldPerAcre: { en: "9–11 quintal/acre", hi: "9–11 क्विंटल/एकड़", hinglish: "9–11 quintal/acre" },
    costPerAcre: 20500,
    incomePerAcre: 68000,
    seasons: ["Kharif"],
    waterNeed: ["rain-fed", "tube-well", "canal"],
    sowing: {
      Kharif: { en: "May 25 – June 30", hi: "25 मई – 30 जून", hinglish: "25 May – 30 June" },
      Rabi: { en: "May 25 – June 30", hi: "25 मई – 30 जून", hinglish: "25 May – 30 June" },
      Zaid: { en: "May 15 – June 15", hi: "15 मई – 15 जून", hinglish: "15 May – 15 June" },
    },
    harvest: {
      Kharif: { en: "Oct 20 – Jan 15", hi: "20 अक्टूबर – 15 जनवरी", hinglish: "20 Oct – 15 Jan" },
      Rabi: { en: "Oct 20 – Jan 15", hi: "20 अक्टूबर – 15 जनवरी", hinglish: "20 Oct – 15 Jan" },
      Zaid: { en: "Oct 15 – Dec 30", hi: "15 अक्टूबर – 30 दिसंबर", hinglish: "15 Oct – 30 Dec" },
    },
    risk: "Moderate",
    why: {
      en: "High cash return in black/loamy soil; use pheromone traps early to prevent pink bollworm.",
      hi: "काली व दोमट मिट्टी में ऊंची नकद आमदनी; गुलाबी सुंडी से बचाव हेतु फेरोमोन ट्रैप शुरू से लगाएं।",
      hinglish: "Kali aur domat mitti mein badhiya cash return deta hai; pink bollworm se bachav ke liye pheromone trap lagayein.",
    },
  },
  soybean: {
    yieldPerAcre: { en: "8–10 quintal/acre", hi: "8–10 क्विंटल/एकड़", hinglish: "8–10 quintal/acre" },
    costPerAcre: 12500,
    incomePerAcre: 43000,
    seasons: ["Kharif"],
    waterNeed: ["rain-fed", "tube-well", "canal"],
    sowing: {
      Kharif: { en: "June 20 – July 10", hi: "20 जून – 10 जुलाई", hinglish: "20 June – 10 July" },
      Rabi: { en: "June 20 – July 10", hi: "20 जून – 10 जुलाई", hinglish: "20 June – 10 July" },
      Zaid: { en: "June 20 – July 10", hi: "20 जून – 10 जुलाई", hinglish: "20 June – 10 July" },
    },
    harvest: {
      Kharif: { en: "Sept 25 – Oct 15", hi: "25 सितंबर – 15 अक्टूबर", hinglish: "25 Sept – 15 Oct" },
      Rabi: { en: "Sept 25 – Oct 15", hi: "25 सितंबर – 15 अक्टूबर", hinglish: "25 Sept – 15 Oct" },
      Zaid: { en: "Sept 25 – Oct 15", hi: "25 सितंबर – 15 अक्टूबर", hinglish: "25 Sept – 15 Oct" },
    },
    risk: "Low",
    why: {
      en: "Short 95-day monsoon crop ideal for rain-fed fields, leaving plenty of time for Rabi sowing.",
      hi: "95 दिन की कम अवधि की वर्षा आधारित फसल, जिसके बाद रबी बुवाई समय पर हो जाती है।",
      hinglish: "95 din ki rain-fed fasal hai, iske baad Rabi ki buvai bilkul samay par ho jati hai.",
    },
  },
  groundnut: {
    yieldPerAcre: { en: "9–11 quintal/acre", hi: "9–11 क्विंटल/एकड़", hinglish: "9–11 quintal/acre" },
    costPerAcre: 16500,
    incomePerAcre: 59000,
    seasons: ["Kharif", "Zaid"],
    waterNeed: ["rain-fed", "tube-well", "canal"],
    sowing: {
      Kharif: { en: "June 15 – July 10", hi: "15 जून – 10 जुलाई", hinglish: "15 June – 10 July" },
      Rabi: { en: "Nov 15 – Dec 10", hi: "15 नवंबर – 10 दिसंबर", hinglish: "15 Nov – 10 Dec" },
      Zaid: { en: "Feb 15 – Mar 10", hi: "15 फरवरी – 10 मार्च", hinglish: "15 Feb – 10 March" },
    },
    harvest: {
      Kharif: { en: "Oct 10 – Nov 5", hi: "10 अक्टूबर – 5 नवंबर", hinglish: "10 Oct – 5 Nov" },
      Rabi: { en: "Mar 15 – Apr 10", hi: "15 मार्च – 10 अप्रैल", hinglish: "15 March – 10 April" },
      Zaid: { en: "June 5 – June 25", hi: "5 जून – 25 जून", hinglish: "5 June – 25 June" },
    },
    risk: "Low",
    why: {
      en: "Strong MSP support, thrives in sandy/red loamy soils, and enriches soil with nitrogen.",
      hi: "मजबूत एमएसपी समर्थन, बलुई व लाल दोमट मिट्टी में उत्तम उपज और मिट्टी की उर्वरता बढ़ाती है।",
      hinglish: "MSP achha milta hai, balui aur lal mitti mein badhiya ugti hai aur mitti ki taqat badhati hai.",
    },
  },
  vegetables: {
    yieldPerAcre: { en: "75–95 quintal/acre", hi: "75–95 क्विंटल/एकड़", hinglish: "75–95 quintal/acre" },
    costPerAcre: 24000,
    incomePerAcre: 82000,
    seasons: ["Kharif", "Rabi", "Zaid"],
    waterNeed: ["tube-well", "canal"],
    sowing: {
      Kharif: { en: "June 20 – July 20", hi: "20 जून – 20 जुलाई", hinglish: "20 June – 20 July" },
      Rabi: { en: "Oct 10 – Nov 10", hi: "10 अक्टूबर – 10 नवंबर", hinglish: "10 Oct – 10 Nov" },
      Zaid: { en: "Feb 15 – Mar 20", hi: "15 फरवरी – 20 मार्च", hinglish: "15 Feb – 20 March" },
    },
    harvest: {
      Kharif: { en: "Aug 25 – Oct 30", hi: "25 अगस्त – 30 अक्टूबर", hinglish: "25 Aug – 30 Oct" },
      Rabi: { en: "Dec 15 – Feb 28", hi: "15 दिसंबर – 28 फरवरी", hinglish: "15 Dec – 28 Feb" },
      Zaid: { en: "Apr 15 – June 15", hi: "15 अप्रैल – 15 जून", hinglish: "15 April – 15 June" },
    },
    risk: "Moderate",
    why: {
      en: "Quick 55–70 day cash flow with multiple pickings; best suited when tube-well or drip irrigation is available.",
      hi: "55–70 दिन में नकद आमदनी और कई तुड़ाइयाँ; ट्यूबवेल या ड्रिप सिंचाई होने पर सर्वाधिक लाभदायक।",
      hinglish: "55–70 din mein cash aane lagta hai; tube-well ya drip sinchai ho toh sabse zyada munafa deti hai.",
    },
  },
  potato: {
    yieldPerAcre: { en: "95–115 quintal/acre", hi: "95–115 क्विंटल/एकड़", hinglish: "95–115 quintal/acre" },
    costPerAcre: 32000,
    incomePerAcre: 92000,
    seasons: ["Rabi"],
    waterNeed: ["tube-well", "canal"],
    sowing: {
      Kharif: { en: "Oct 15 – Nov 10", hi: "15 अक्टूबर – 10 नवंबर", hinglish: "15 Oct – 10 Nov" },
      Rabi: { en: "Oct 15 – Nov 10", hi: "15 अक्टूबर – 10 नवंबर", hinglish: "15 Oct – 10 Nov" },
      Zaid: { en: "Oct 15 – Nov 10", hi: "15 अक्टूबर – 10 नवंबर", hinglish: "15 Oct – 10 Nov" },
    },
    harvest: {
      Kharif: { en: "Jan 25 – Feb 25", hi: "25 जनवरी – 25 फरवरी", hinglish: "25 Jan – 25 Feb" },
      Rabi: { en: "Jan 25 – Feb 25", hi: "25 जनवरी – 25 फरवरी", hinglish: "25 Jan – 25 Feb" },
      Zaid: { en: "Jan 25 – Feb 25", hi: "25 जनवरी – 25 फरवरी", hinglish: "25 Jan – 25 Feb" },
    },
    risk: "Moderate",
    why: {
      en: "High per-acre profit in cool alluvial loam; watch for late blight in foggy December weather.",
      hi: "ठंडी जलोढ़ दोमट मिट्टी में प्रति एकड़ अधिक लाभ; दिसंबर के कोहरे में झुलसा रोग से सावधान रहें।",
      hinglish: "Thandi domat mitti mein achha munafa deti hai; December ke kohre mein jhulsa rog ka dhyan rakhein.",
    },
  },
  tur: {
    yieldPerAcre: { en: "6–8 quintal/acre", hi: "6–8 क्विंटल/एकड़", hinglish: "6–8 quintal/acre" },
    costPerAcre: 11000,
    incomePerAcre: 52000,
    seasons: ["Kharif"],
    waterNeed: ["rain-fed", "tube-well", "canal"],
    sowing: {
      Kharif: { en: "June 20 – July 15", hi: "20 जून – 15 जुलाई", hinglish: "20 June – 15 July" },
      Rabi: { en: "June 20 – July 15", hi: "20 जून – 15 जुलाई", hinglish: "20 June – 15 July" },
      Zaid: { en: "June 20 – July 15", hi: "20 जून – 15 जुलाई", hinglish: "20 June – 15 July" },
    },
    harvest: {
      Kharif: { en: "Dec 15 – Jan 25", hi: "15 दिसंबर – 25 जनवरी", hinglish: "15 Dec – 25 Jan" },
      Rabi: { en: "Dec 15 – Jan 25", hi: "15 दिसंबर – 25 जनवरी", hinglish: "15 Dec – 25 Jan" },
      Zaid: { en: "Dec 15 – Jan 25", hi: "15 दिसंबर – 25 जनवरी", hinglish: "15 Dec – 25 Jan" },
    },
    risk: "Low",
    why: {
      en: "Deep-rooted drought-hardy pulse with strong dal market prices and minimal irrigation need.",
      hi: "गहरी जड़ वाली सूखा-सहिष्णु दलहनी फसल, कम सिंचाई में बढ़िया दाल बाज़ार भाव।",
      hinglish: "Kam pani mein chalne wali dalhani fasal hai aur dal mandi mein bhav tez rehta hai.",
    },
  },
  tomato: {
    yieldPerAcre: { en: "110–130 quintal/acre", hi: "110–130 क्विंटल/एकड़", hinglish: "110–130 quintal/acre" },
    costPerAcre: 28000,
    incomePerAcre: 94000,
    seasons: ["Kharif", "Rabi", "Zaid"],
    waterNeed: ["tube-well", "canal"],
    sowing: {
      Kharif: { en: "June 25 – July 20", hi: "25 जून – 20 जुलाई", hinglish: "25 June – 20 July" },
      Rabi: { en: "Oct 10 – Nov 5", hi: "10 अक्टूबर – 5 नवंबर", hinglish: "10 Oct – 5 Nov" },
      Zaid: { en: "Feb 10 – Mar 5", hi: "10 फरवरी – 5 मार्च", hinglish: "10 Feb – 5 March" },
    },
    harvest: {
      Kharif: { en: "Sept 10 – Nov 20", hi: "10 सितंबर – 20 नवंबर", hinglish: "10 Sept – 20 Nov" },
      Rabi: { en: "Jan 5 – Mar 20", hi: "5 जनवरी – 20 मार्च", hinglish: "5 Jan – 20 March" },
      Zaid: { en: "Apr 20 – June 15", hi: "20 अप्रैल – 15 जून", hinglish: "20 April – 15 June" },
    },
    risk: "High",
    why: {
      en: "High income potential with staking and mulching, though mandi prices fluctuate sharply.",
      hi: "बांस सहारा व मल्चिंग से ऊंची कमाई संभव, हालांकि मंडी भाव में उतार-चढ़ाव रहता है।",
      hinglish: "Staking aur mulching se bahut achhi kamai hoti hai, par mandi bhav upar-neeche hota rehta hai.",
    },
  },
  bajra: {
    yieldPerAcre: { en: "10–12 quintal/acre", hi: "10–12 क्विंटल/एकड़", hinglish: "10–12 quintal/acre" },
    costPerAcre: 8500,
    incomePerAcre: 29500,
    seasons: ["Kharif", "Zaid"],
    waterNeed: ["rain-fed", "tube-well"],
    sowing: {
      Kharif: { en: "June 25 – July 20", hi: "25 जून – 20 जुलाई", hinglish: "25 June – 20 July" },
      Rabi: { en: "June 25 – July 20", hi: "25 जून – 20 जुलाई", hinglish: "25 June – 20 July" },
      Zaid: { en: "Mar 1 – Mar 25", hi: "1 मार्च – 25 मार्च", hinglish: "1 March – 25 March" },
    },
    harvest: {
      Kharif: { en: "Sept 20 – Oct 15", hi: "20 सितंबर – 15 अक्टूबर", hinglish: "20 Sept – 15 Oct" },
      Rabi: { en: "Sept 20 – Oct 15", hi: "20 सितंबर – 15 अक्टूबर", hinglish: "20 Sept – 15 Oct" },
      Zaid: { en: "May 25 – June 15", hi: "25 मई – 15 जून", hinglish: "25 May – 15 June" },
    },
    risk: "Low",
    why: {
      en: "Heat-tolerant and rain-fed friendly millet giving grain plus valuable cattle fodder.",
      hi: "गर्मी और कम वर्षा में टिकाऊ श्री अन्न फसल, अनाज के साथ पशुओं का बढ़िया चारा भी मिलता है।",
      hinglish: "Garmi aur kam barish mein badhiya chalta hai, dane ke saath pashuon ka chara bhi milta hai.",
    },
  },
};

export function buildOfflineFasalSalah(params: {
  location: FarmLocation;
  soilKey: string;
  season: FarmSeason;
  waterAvailability: WaterAvailability;
  acreage: number;
  language: SupportedLanguage;
}): FasalSalahResult {
  const { location, soilKey, season, waterAvailability, acreage, language } = params;
  const regional = getRegionalCropsForState(location.stateCode, language).map(
    (c) => c.key
  );

  // Build candidate pool: regional crops present in CROP_ECON_DB + season defaults
  const seasonFallbacks: Record<FarmSeason, string[]> = {
    Kharif: ["paddy", "maize", "soybean", "tur", "groundnut", "cotton", "bajra"],
    Rabi: ["wheat", "mustard", "gram", "potato", "maize", "vegetables"],
    Zaid: ["vegetables", "maize", "groundnut", "tomato", "bajra"],
  };

  const pool = Array.from(
    new Set([...regional, ...seasonFallbacks[season]])
  ).filter((k) => Boolean(CROP_ECON_DB[k]));

  // Score candidates by season fit, water fit, and regional priority
  const scored = pool.map((key) => {
    const prof = CROP_ECON_DB[key];
    let score = 0;
    if (prof.seasons.includes(season)) score += 5;
    if (prof.waterNeed.includes(waterAvailability)) score += 3;
    if (regional.includes(key)) score += 2;
    if (waterAvailability === "rain-fed" && key === "paddy") score -= 4;
    if (waterAvailability === "rain-fed" && (key === "mustard" || key === "gram" || key === "tur" || key === "bajra")) {
      score += 3;
    }
    return { key, prof, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const top3 = scored.slice(0, 3);

  const crops: FasalCropRecommendation[] = top3.map(({ key, prof }) => {
    const name = CROP_LABELS[key]?.[language] ?? key;
    const profit = Math.max(5000, prof.incomePerAcre - prof.costPerAcre);
    return {
      cropName: name,
      expectedYieldPerAcre: prof.yieldPerAcre[language],
      approxCostPerAcreInr: prof.costPerAcre,
      expectedIncomePerAcreInr: prof.incomePerAcre,
      expectedProfitPerAcreInr: profit,
      sowingWindow: prof.sowing[season][language],
      harvestWindow: prof.harvest[season][language],
      riskLevel: prof.risk,
      whyThisCrop: prof.why[language],
    };
  });

  const soilName = SOIL_LABELS[soilKey]?.[language] ?? soilKey;
  const topNames = crops.map((c) => c.cropName).join(", ");
  const voiceSummary =
    language === "hi"
      ? `${location.district} में ${soilName} और ${season} मौसम के लिए शीर्ष तीन फसलें हैं: ${topNames}। ${crops[0].cropName} से प्रति एकड़ लगभग ${crops[0].expectedProfitPerAcreInr} रुपये शुद्ध लाभ का अनुमान है। ${acreage} एकड़ के लिए बुवाई से पहले बीज उपचार ज़रूर करें।`
      : language === "hinglish"
        ? `${location.district} mein ${soilName} aur ${season} season ke liye top 3 fasalein hain: ${topNames}. ${crops[0].cropName} se har acre lagbhag ${crops[0].expectedProfitPerAcreInr} rupaye shuddh munafa ho sakta hai. Apne ${acreage} acre khet mein buvai se pehle beej upchar zaroor karein.`
        : `For ${location.district} with ${soilName} in ${season} season, top 3 recommended crops are ${topNames}. ${crops[0].cropName} offers around Rs ${crops[0].expectedProfitPerAcreInr} net profit per acre. Treat seeds organically before sowing your ${acreage} acre plot.`;

  return {
    season,
    waterAvailability,
    locationSummary: `${location.district}, ${location.stateName}`,
    crops,
    voiceSummary,
    generatedAt: new Date().toISOString(),
  };
}

// --- KEET PEHCHAN (INSECT IDENTIFICATION) OFFLINE SAMPLES & FALLBACKS ---

export type KeetDemoId = "ladybird" | "aphid" | "armyworm";

export const OFFLINE_KEET_SAMPLES: Record<
  KeetDemoId,
  Record<SupportedLanguage, KeetDiagnosis>
> = {
  ladybird: {
    en: {
      insectName: "Ladybird Beetle (Friend Insect)",
      scientificName: "Coccinella septempunctata",
      verdict: "Beneficial",
      isPhotoClear: true,
      confidencePercent: 95,
      alternatePossibilities: [
        { name: "Six-Spotted Zigzag Ladybird", probabilityPercent: 4, note: "Also a helpful predator of aphids." },
        { name: "Epilachna Beetle (Hadda)", probabilityPercent: 1, note: "Duller orange with 12–28 tiny spots; feeds on leaves." },
      ],
      cropsAttacked: ["Does NOT harm crops — protects Mustard, Wheat, Cotton, Tomato, Okra, and Vegetables"],
      damageCaused: "Zero crop damage! One ladybird beetle eats 40–60 harmful aphids, whiteflies, and mites every single day.",
      lifeCycleShort: "Egg (3–5 days) → Grubs (15–20 days, also eat pests!) → Pupa (5 days) → Adult beetle lives 2–3 months.",
      organicControls: [
        "DO NOT spray any pesticide (chemical or strong neem) — protect this friend insect!",
        "Plant marigold or coriander on field bunds to invite more ladybirds naturally.",
        "Avoid spraying during morning hours when beneficial beetles are active.",
      ],
      chemicalOption: {
        needed: false,
        medicineName: "No chemical needed",
        dosage: "Do not spray",
        preHarvestSafetyGap: "Not applicable",
        safetyWarning: "Never spray insecticides when beneficial ladybirds are present — spraying kills natural pest control.",
      },
      preventionSteps: [
        "Keep flowering border plants (marigold, mustard, sunflower) around field edges.",
        "Reduce unnecessary chemical sprays to let beneficial insects multiply.",
      ],
      photoTips: [],
      voiceSummary:
        "Good news! This is a Ladybird Beetle, a helpful friend insect. Do not spray any pesticide because it eats 40 to 60 harmful aphids every day and protects your crop for free.",
    },
    hi: {
      insectName: "लेडीबर्ड बीटल / सोनपांखी (मित्र कीट)",
      scientificName: "Coccinella septempunctata",
      verdict: "Beneficial",
      isPhotoClear: true,
      confidencePercent: 95,
      alternatePossibilities: [
        { name: "ज़िगज़ैग लेडीबर्ड", probabilityPercent: 4, note: "यह भी माहू खाने वाला लाभदायक मित्र कीट है।" },
        { name: "हड्डा भृंग (एपिलैक्ना)", probabilityPercent: 1, note: "फीके नारंगी रंग का होता है और 12–28 छोटे धब्बे होते हैं।" },
      ],
      cropsAttacked: ["फसल को कोई नुकसान नहीं — सरसों, गेहूँ, कपास, टमाटर और सब्ज़ियों की रक्षा करता है"],
      damageCaused: "शून्य नुकसान! एक लेडीबर्ड मित्र कीट रोज़ाना 40 से 60 हानिकारक माहू (चेपा) और सफेद मक्खी को खा जाता है।",
      lifeCycleShort: "अंडा (3–5 दिन) → लार्वा (15–20 दिन, यह भी कीट खाता है) → प्यूपा (5 दिन) → वयस्क 2–3 माह जीता है।",
      organicControls: [
        "कृपया कोई भी कीटनाशक छिड़काव न करें — यह किसान का मित्र कीट है!",
        "खेत की मेड़ पर गेंदा या धनिया लगाएं ताकि मित्र कीटों की संख्या बढ़े।",
        "सुबह के समय किसी भी छिड़काव से बचें जब मित्र कीट सक्रिय होते हैं।",
      ],
      chemicalOption: {
        needed: false,
        medicineName: "दवा की कोई आवश्यकता नहीं",
        dosage: "छिड़काव न करें",
        preHarvestSafetyGap: "लागू नहीं",
        safetyWarning: "मित्र कीट दिखने पर रासायनिक दवा न छिड़कें, इससे प्राकृतिक कीट नियंत्रण नष्ट हो जाता है।",
      },
      preventionSteps: [
        "खेत के किनारों पर गेंदा, सरसों या सूरजमुखी जैसे फूलदार पौधे लगाएं।",
        "अनावश्यक रासायनिक छिड़काव बंद करें ताकि मित्र कीट खेत में बने रहें।",
      ],
      photoTips: [],
      voiceSummary:
        "खुशखबरी! यह लेडीबर्ड बीटल है जो किसान का मित्र कीट है। इस पर कोई भी दवा न छिड़कें क्योंकि यह रोज़ 40 से 60 हानिकारक माहू खाकर आपकी फसल की मुफ्त रक्षा करता है।",
    },
    hinglish: {
      insectName: "Ladybird Beetle / Sonpankhi (Mitra Keet)",
      scientificName: "Coccinella septempunctata",
      verdict: "Beneficial",
      isPhotoClear: true,
      confidencePercent: 95,
      alternatePossibilities: [
        { name: "Zigzag Ladybird", probabilityPercent: 4, note: "Ye bhi mahoo khane wala faydemand mitra keet hai." },
        { name: "Hadda Beetle (Epilachna)", probabilityPercent: 1, note: "Halke narangi rang ka aur 12–28 chhote dhabbe hote hain." },
      ],
      cropsAttacked: ["Fasal ko koi nuksan nahi — Sarson, Gehu, Kapas, Tamatar aur Sabziyon ki raksha karta hai"],
      damageCaused: "Zero nuksan! Ek ladybird mitra keet roz 40 se 60 nuksandayak mahoo (aphids) aur safed makkhi kha jata hai.",
      lifeCycleShort: "Anda (3–5 din) -> Larva (15–20 din, ye bhi keede khata hai) -> Pupa (5 din) -> Adult 2–3 mahine jeeta hai.",
      organicControls: [
        "Koi bhi dawai ya spray NA karein — ye kisan ka dost (mitra keet) hai!",
        "Khet ki medh par genda ya dhaniya lagayein taki mitra keet aur badhein.",
        "Subah ke samay koi spray na karein jab mitra keet active rehte hain.",
      ],
      chemicalOption: {
        needed: false,
        medicineName: "Koi chemical dawai nahi chahiye",
        dosage: "Spray na karein",
        preHarvestSafetyGap: "Laagu nahi",
        safetyWarning: "Mitra keet dikhne par chemical spray bilkul na karein — isse natural keet niyantran khatam ho jata hai.",
      },
      preventionSteps: [
        "Khet ki medh par genda, sarson ya surajmukhi jaise phool wale paudhe lagayein.",
        "Faltu chemical spray rokein taki mitra keet khet mein badh sakein.",
      ],
      photoTips: [],
      voiceSummary:
        "Khushkhabri! Ye Ladybird Beetle hai jo kisan ka mitra keet hai. Is par koi dawai spray na karein kyunki ye roz 40 se 60 mahoo khakar aapki fasal ki muft raksha karta hai.",
    },
  },
  aphid: {
    en: {
      insectName: "Crop Aphids (Chepa / Mahoo)",
      scientificName: "Aphis gossypii / Lipaphis erysimi",
      verdict: "Harmful",
      isPhotoClear: true,
      confidencePercent: 91,
      alternatePossibilities: [
        { name: "Whitefly (Safed Makkhi)", probabilityPercent: 6, note: "Tiny white winged flies on leaf underside." },
        { name: "Jassids (Leafhopper)", probabilityPercent: 3, note: "Wedge-shaped green hoppers causing leaf curling." },
      ],
      cropsAttacked: ["Mustard", "Wheat", "Cotton", "Tomato", "Chilli", "Okra", "Peas"],
      damageCaused: "Sucks plant sap from tender shoots and underside of leaves, causing yellowing, leaf curling, sticky honeydew, and black sooty mold.",
      lifeCycleShort: "Multiplies very fast in cool humid weather — nymphs mature into reproducing adults in 7–10 days.",
      organicControls: [
        "Install 8–10 Yellow Sticky Traps per acre just above crop canopy.",
        "Spray Neem Oil 1500 ppm (3 ml per liter water + 1 ml liquid soap = 600 ml/acre) in late afternoon.",
        "Use 5% Neem Seed Kernel Extract (NSKE) or 10% sour buttermilk spray after 7 days if needed.",
      ],
      chemicalOption: {
        needed: true,
        medicineName: "Imidacloprid 17.8% SL (ONLY if severe infestation > 30% shoots)",
        dosage: "0.5 ml per liter water (100 ml in 200 L water per acre)",
        preHarvestSafetyGap: "Wait 15–21 days after spray before harvest",
        safetyWarning: "Use ONLY when organic control fails and damage is severe. Wear gloves and mask; avoid spraying during bee foraging (morning). Confirm with KVK.",
      },
      preventionSteps: [
        "Avoid excess urea fertilizer, which produces soft juicy shoots that attract aphids.",
        "Protect natural predators like Ladybird beetles and Lacewings on field borders.",
        "Remove heavily infested weed hosts along field bunds.",
      ],
      photoTips: [],
      voiceSummary:
        "This is a harmful Aphid or Mahoo infestation that sucks plant sap. First install 8 to 10 yellow sticky traps per acre and spray 3 ml neem oil per liter of water in the evening. Use chemical spray only if attack is very severe.",
    },
    hi: {
      insectName: "माहू / चेपा (रस चूसक कीट)",
      scientificName: "Aphis gossypii / Lipaphis erysimi",
      verdict: "Harmful",
      isPhotoClear: true,
      confidencePercent: 91,
      alternatePossibilities: [
        { name: "सफेद मक्खी (व्हाइटफ्लाई)", probabilityPercent: 6, note: "पत्ती के नीचे छोटे सफेद पंख वाले कीट।" },
        { name: "हरा तेला (जैसिड)", probabilityPercent: 3, note: "पत्ती किनारों से पीली होकर मुड़ती है।" },
      ],
      cropsAttacked: ["सरसों", "गेहूँ", "कपास", "टमाटर", "मिर्च", "भिंडी", "मटर"],
      damageCaused: "कोमल टहनियों और पत्तियों की निचली सतह से रस चूसता है, जिससे पत्तियाँ पीली पड़कर मुड़ जाती हैं और चिपचिपा पदार्थ (काली फफूंद) जम जाता है।",
      lifeCycleShort: "ठंडे और नमी वाले मौसम में तेज़ी से बढ़ता है — मात्र 7–10 दिनों में नई पीढ़ी तैयार हो जाती है।",
      organicControls: [
        "प्रति एकड़ 8–10 पीले चिपचिपे ट्रैप (येलो स्टिकी ट्रैप) फसल की ऊंचाई पर लगाएं।",
        "शाम के समय नीम का तेल 1500 पीपीएम (3 मिली प्रति लीटर पानी + 1 मिली साबुन घोल = 600 मिली/एकड़) छिड़कें।",
        "ज़रूरत होने पर 7 दिन बाद 5% नीम निंबोली अर्क या 10% खट्टी छाछ का छिड़काव करें।",
      ],
      chemicalOption: {
        needed: true,
        medicineName: "इमिडाक्लोप्रिड 17.8% एसएल (केवल गंभीर प्रकोप > 30% पौधों पर)",
        dosage: "0.5 मिली प्रति लीटर पानी (100 मिली दवा 200 लीटर पानी प्रति एकड़)",
        preHarvestSafetyGap: "छिड़काव के 15–21 दिन बाद ही तुड़ाई करें",
        safetyWarning: "केवल गंभीर स्थिति में ही उपयोग करें। दस्ताने व मास्क पहनें, मधुमक्खियों के समय (सुबह) छिड़काव न करें और कृषि विज्ञान केंद्र से पुष्टि करें।",
      },
      preventionSteps: [
        "अधिक यूरिया खाद न डालें — कोमल नई पत्तियों पर माहू जल्दी लगता है।",
        "लेडीबर्ड जैसे मित्र कीटों को बचाएं और मेड़ की खरपतवार साफ रखें।",
        "समय पर बुवाई करें ताकि कोहरे के समय फसल मज़बूत रहे।",
      ],
      photoTips: [],
      voiceSummary:
        "यह हानिकारक माहू या चेपा कीट है जो पत्तियों का रस चूसता है। प्रति एकड़ 8 से 10 पीले चिपचिपे ट्रैप लगाएं और शाम को 3 मिली नीम का तेल प्रति लीटर पानी में छिड़कें। रासायनिक दवा केवल गंभीर प्रकोप में ही डालें।",
    },
    hinglish: {
      insectName: "Mahoo / Chepa (Aphids)",
      scientificName: "Aphis gossypii / Lipaphis erysimi",
      verdict: "Harmful",
      isPhotoClear: true,
      confidencePercent: 91,
      alternatePossibilities: [
        { name: "Safed Makkhi (Whitefly)", probabilityPercent: 6, note: "Patte ke neeche chhoti safed pankh wali makkhi." },
        { name: "Hara Tela (Jassids)", probabilityPercent: 3, note: "Patte kinaron se peele hokar mudne lagte hain." },
      ],
      cropsAttacked: ["Sarson", "Gehu", "Kapas", "Tamatar", "Mirch", "Bhindi", "Matar"],
      damageCaused: "Komal tahniyon aur patton ke neeche se ras choosta hai, jisse patte peele hokar mud jate hain aur chipchipa kala fungus lag jata hai.",
      lifeCycleShort: "Thande aur nami wale mausam mein tezi se badhta hai — sirf 7–10 din mein nayi peedhi ban jati hai.",
      organicControls: [
        "Har acre 8–10 Yellow Sticky Traps fasal ki oonchai par lagayein.",
        "Shaam ko Neem Oil 1500 ppm (3 ml per liter pani + 1 ml sabun = 600 ml/acre) spray karein.",
        "Zaroorat ho toh 7 din baad 5% Neem Nimboli Ark ya 10% khatti chhachh spray karein.",
      ],
      chemicalOption: {
        needed: true,
        medicineName: "Imidacloprid 17.8% SL (SIRF gambhir hamla > 30% paudhon par)",
        dosage: "0.5 ml per liter pani (100 ml dawai 200 L pani per acre)",
        preHarvestSafetyGap: "Spray ke 15–21 din baad hi tudai karein",
        safetyWarning: "Sirf gambhir case mein use karein. Gloves aur mask pehnein, subah madhumakkhi ke samay spray na karein aur KVK se confirm karein.",
      },
      preventionSteps: [
        "Zyada urea khad na dalein — komal patton par mahoo jaldi lagta hai.",
        "Ladybird jaise mitra keet bachayein aur medh ki ghaas saaf rakhein.",
        "Samay par buvai karein taki sardi ke kohre tak fasal mazboot ho.",
      ],
      photoTips: [],
      voiceSummary:
        "Ye nuksandayak Mahoo ya Chepa keeda hai jo patton ka ras choosta hai. Har acre 8 se 10 yellow sticky trap lagayein aur shaam ko 3 ml neem oil per liter pani mein spray karein. Chemical dawai sirf gambhir case mein hi dalein.",
    },
  },
  armyworm: {
    en: {
      insectName: "Fall Armyworm (Sainik Keet / Sundi)",
      scientificName: "Spodoptera frugiperda",
      verdict: "Harmful",
      isPhotoClear: true,
      confidencePercent: 89,
      alternatePossibilities: [
        { name: "Stem Borer (Tana Chedak)", probabilityPercent: 7, note: "Causes dead-heart inside central stem." },
        { name: "Helicoverpa Fruit Borer", probabilityPercent: 4, note: "Bores round holes into cobs, pods, or tomatoes." },
      ],
      cropsAttacked: ["Maize", "Sorghum (Jowar)", "Paddy", "Sugarcane", "Cotton"],
      damageCaused: "Caterpillar chews irregular ragged holes in leaf whorls and leaves sawdust-like frass inside the central funnel, cutting yield by 25–40% if unchecked.",
      lifeCycleShort: "Egg mass (3 days) → Hungry larva (14–21 days, main damage stage) → Soil pupa (9 days) → Night-flying moth.",
      organicControls: [
        "Install 5–6 Spodoptera Pheromone Traps per acre to catch male moths early.",
        "Spray Neem Oil 1500 ppm (5 ml/L) or Bacillus thuringiensis (Bt) 2 g/L directed into the leaf whorl in the evening.",
        "Sprinkle dry sand + lime (9:1) or fine ash mixed with wood charcoal into affected maize whorls (traditional low-cost remedy).",
      ],
      chemicalOption: {
        needed: true,
        medicineName: "Emamectin Benzoate 5% SG (ONLY if > 20% plants show whorl damage)",
        dosage: "0.4 g per liter water (80 g in 200 L water per acre)",
        preHarvestSafetyGap: "Wait 14 days after spray before harvesting cobs/fodder",
        safetyWarning: "Use ONLY in severe outbreak. Do NOT feed sprayed green fodder to cattle for 14 days. Wear mask & gloves; confirm with KVK.",
      },
      preventionSteps: [
        "Deep summer ploughing exposes soil pupae to sunlight and birds.",
        "Intercrop maize with pulses (moong/cowpea) and install bird perches (10/acre).",
      ],
      photoTips: [],
      voiceSummary:
        "This is Fall Armyworm caterpillar, a harmful pest of maize and cereals. Install 5 to 6 pheromone traps per acre and spray neem oil or Bt bio-pesticide directly into the leaf whorl in the evening.",
    },
    hi: {
      insectName: "फॉल आर्मीवर्म / सैनिक कीट (सुंडी)",
      scientificName: "Spodoptera frugiperda",
      verdict: "Harmful",
      isPhotoClear: true,
      confidencePercent: 89,
      alternatePossibilities: [
        { name: "तना छेदक (स्टेम बोरर)", probabilityPercent: 7, note: "बीच की गोभ सूख जाती है।" },
        { name: "फल छेदक सुंडी (हेलिकोवर्पा)", probabilityPercent: 4, note: "भुट्टे, फली या टमाटर में गोल छेद करती है।" },
      ],
      cropsAttacked: ["मक्का", "ज्वार", "धान", "गन्ना", "कपास"],
      damageCaused: "सुंडी पौधे की गोभ और पत्तियों में बड़े छेद कर देती है और गोभ में बुरादे जैसी बीट छोड़ती है। समय पर रोकथाम न करने पर 25–40% उपज घट सकती है।",
      lifeCycleShort: "अंडे (3 दिन) → सुंडी (14–21 दिन, मुख्य नुकसान अवस्था) → मिट्टी में प्यूपा (9 दिन) → रात में उड़ने वाला पतंगा।",
      organicControls: [
        "प्रति एकड़ 5–6 फेरोमोन ट्रैप (स्पॉडोप्टेरा ल्योर) लगाकर नर पतंगे पकड़ें।",
        "शाम के समय नीम का तेल 1500 पीपीएम (5 मिली/लीटर) या बीटी जैविक दवा (2 ग्राम/लीटर) पौधे की गोभ में छिड़कें।",
        "सस्ता देसी उपाय: प्रभावित मक्के की गोभ में सूखी रेत और चूना (9:1) या लकड़ी की राख की चुटकी डालें।",
      ],
      chemicalOption: {
        needed: true,
        medicineName: "इमामेक्टिन बेंज़ोएट 5% एसजी (केवल > 20% पौधे प्रभावित होने पर)",
        dosage: "0.4 ग्राम प्रति लीटर पानी (80 ग्राम दवा 200 लीटर पानी प्रति एकड़)",
        preHarvestSafetyGap: "छिड़काव के 14 दिन बाद ही भुट्टा या चारा काटें",
        safetyWarning: "केवल गंभीर प्रकोप में उपयोग करें। छिड़काव के 14 दिन तक हरा चारा पशुओं को न खिलाएं। मास्क व दस्ताने पहनें और कृषि विज्ञान केंद्र से सलाह लें।",
      },
      preventionSteps: [
        "गर्मियों में गहरी जुताई करें ताकि मिट्टी में छिपे प्यूपा धूप और पक्षियों से नष्ट हों।",
        "मक्के के साथ मूंग या लोबिया की सह-फसल लगाएं और खेत में 10 बर्ड पर्च (पक्षी बैठने के डंडे) लगाएं।",
      ],
      photoTips: [],
      voiceSummary:
        "यह मक्के का हानिकारक फॉल आर्मीवर्म या सैनिक कीट है। प्रति एकड़ 5 से 6 फेरोमोन ट्रैप लगाएं और शाम को नीम का तेल या बीटी जैविक दवा पौधे की गोभ में छिड़कें।",
    },
    hinglish: {
      insectName: "Fall Armyworm / Sainik Keet (Sundi)",
      scientificName: "Spodoptera frugiperda",
      verdict: "Harmful",
      isPhotoClear: true,
      confidencePercent: 89,
      alternatePossibilities: [
        { name: "Tana Chedak (Stem Borer)", probabilityPercent: 7, note: "Beech ki gobh sookh jati hai." },
        { name: "Phal Chedak Sundi (Helicoverpa)", probabilityPercent: 4, note: "Bhutte, phali ya tamatar mein gol chhed karti hai." },
      ],
      cropsAttacked: ["Makka", "Jowar", "Dhaan", "Ganna", "Kapas"],
      damageCaused: "Sundi paudhe ki gobh aur patton mein bade chhed kar deti hai aur burade jaisi beet chhodti hai. Samay par ilaj na karne par 25–40% upaj ghat sakti hai.",
      lifeCycleShort: "Anda (3 din) -> Sundi (14–21 din, sabse zyada nuksan) -> Mitti mein pupa (9 din) -> Raat mein udne wala patanga.",
      organicControls: [
        "Har acre 5–6 Pheromone Traps (Spodoptera lure) lagakar nar patange pakdein.",
        "Shaam ko Neem Oil 1500 ppm (5 ml/L) ya Bt bio-pesticide (2 g/L) seedha paudhe ki gobh mein spray karein.",
        "Sasta desi upay: prabhavit makke ki gobh mein sookhi ret + choona (9:1) ya rakh ki chutki dalein.",
      ],
      chemicalOption: {
        needed: true,
        medicineName: "Emamectin Benzoate 5% SG (SIRF > 20% paudhon mein gambhir hamla hone par)",
        dosage: "0.4 g per liter pani (80 g dawai 200 L pani per acre)",
        preHarvestSafetyGap: "Spray ke 14 din baad hi bhutta ya chara katein",
        safetyWarning: "Sirf gambhir case mein use karein. Spray ke 14 din tak hara chara pashuon ko na khilayein. Mask aur gloves pehnein aur KVK se confirm karein.",
      },
      preventionSteps: [
        "Garmi mein gehri jutai karein taki mitti ke pupa dhoop aur pakshiyon se khatam hon.",
        "Makke ke saath moong ya lobia lagayein aur khet mein 10 bird perch lagayein.",
      ],
      photoTips: [],
      voiceSummary:
        "Ye makke ka nuksandayak Fall Armyworm ya Sainik Keet hai. Har acre 5 se 6 pheromone trap lagayein aur shaam ko neem oil ya Bt jaivik dawai paudhe ki gobh mein spray karein.",
    },
  },
};

// --- SOIL HEALTH CARD EVALUATOR (ICAR INDIAN STANDARDS) & OFFLINE FERTILIZER PLAN ---

export const DEFAULT_SOIL_VALUES: SoilHealthValues = {
  n: 210,
  p: 14,
  k: 165,
  ph: 7.4,
  oc: 0.42,
  ec: 0.45,
  zinc: 0.52,
  sulphur: 9.2,
  iron: 4.1,
};

export interface SoilParamMeta {
  key: SoilParameterKey;
  unit: string;
  label: Record<SupportedLanguage, string>;
  idealRange: string;
}

export const SOIL_PARAM_LIST: SoilParamMeta[] = [
  { key: "n", unit: "kg/ha", label: { en: "Nitrogen (N)", hi: "नाइट्रोजन (N)", hinglish: "Nitrogen (N)" }, idealRange: "280 – 560" },
  { key: "p", unit: "kg/ha", label: { en: "Phosphorus (P)", hi: "फॉस्फोरस (P)", hinglish: "Phosphorus (P)" }, idealRange: "11 – 25" },
  { key: "k", unit: "kg/ha", label: { en: "Potassium (K)", hi: "पोटाश (K)", hinglish: "Potash (K)" }, idealRange: "120 – 280" },
  { key: "ph", unit: "pH", label: { en: "Soil pH", hi: "मिट्टी का पीएच (pH)", hinglish: "Mitti ka pH" }, idealRange: "6.5 – 7.5" },
  { key: "oc", unit: "%", label: { en: "Organic Carbon (OC)", hi: "जैविक कार्बन (OC)", hinglish: "Organic Carbon (OC)" }, idealRange: "0.50 – 0.75" },
  { key: "ec", unit: "dS/m", label: { en: "Electrical Conductivity (EC)", hi: "विद्युत चालकता (EC)", hinglish: "EC (Lavanta)" }, idealRange: "< 1.0" },
  { key: "zinc", unit: "ppm", label: { en: "Zinc (Zn)", hi: "जिंक (Zn)", hinglish: "Zinc (Zn)" }, idealRange: "0.60 – 1.20" },
  { key: "sulphur", unit: "ppm", label: { en: "Sulphur (S)", hi: "सल्फर (S)", hinglish: "Sulphur (S)" }, idealRange: "10 – 20" },
  { key: "iron", unit: "ppm", label: { en: "Iron (Fe)", hi: "लोहा / आयरन (Fe)", hinglish: "Iron (Fe)" }, idealRange: "4.5 – 9.0" },
];

export function rateSoilParameter(key: SoilParameterKey, value: number | null): SoilRating {
  if (value === null || !Number.isFinite(value)) return "Medium";
  switch (key) {
    case "n":
      return value < 280 ? "Low" : value <= 560 ? "Medium" : "High";
    case "p":
      return value < 11 ? "Low" : value <= 25 ? "Medium" : "High";
    case "k":
      return value < 120 ? "Low" : value <= 280 ? "Medium" : "High";
    case "ph":
      return value < 6.5 ? "Low" : value <= 7.5 ? "Medium" : "High";
    case "oc":
      return value < 0.5 ? "Low" : value <= 0.75 ? "Medium" : "High";
    case "ec":
      return value < 0.2 ? "Low" : value <= 1.0 ? "Medium" : "High";
    case "zinc":
      return value < 0.6 ? "Low" : value <= 1.2 ? "Medium" : "High";
    case "sulphur":
      return value < 10 ? "Low" : value <= 20 ? "Medium" : "High";
    case "iron":
      return value < 4.5 ? "Low" : value <= 9.0 ? "Medium" : "High";
  }
}

export function evaluateSoilRatings(
  values: SoilHealthValues
): Record<SoilParameterKey, SoilRating> {
  return {
    n: rateSoilParameter("n", values.n),
    p: rateSoilParameter("p", values.p),
    k: rateSoilParameter("k", values.k),
    ph: rateSoilParameter("ph", values.ph),
    oc: rateSoilParameter("oc", values.oc),
    ec: rateSoilParameter("ec", values.ec),
    zinc: rateSoilParameter("zinc", values.zinc),
    sulphur: rateSoilParameter("sulphur", values.sulphur),
    iron: rateSoilParameter("iron", values.iron),
  };
}

export function buildSoilProfileSummary(values: SoilHealthValues): string {
  const ratings = evaluateSoilRatings(values);
  const parts: string[] = [];
  if (values.ph !== null) parts.push(`pH ${values.ph} (${ratings.ph})`);
  if (values.n !== null) parts.push(`N ${values.n} kg/ha (${ratings.n})`);
  if (values.p !== null) parts.push(`P ${values.p} kg/ha (${ratings.p})`);
  if (values.k !== null) parts.push(`K ${values.k} kg/ha (${ratings.k})`);
  if (values.oc !== null) parts.push(`OC ${values.oc}% (${ratings.oc})`);
  if (values.zinc !== null && ratings.zinc === "Low") parts.push(`Low Zinc (${values.zinc} ppm)`);
  if (values.sulphur !== null && ratings.sulphur === "Low") parts.push(`Low Sulphur (${values.sulphur} ppm)`);
  if (values.iron !== null && ratings.iron === "Low") parts.push(`Low Iron (${values.iron} ppm)`);
  return parts.join(", ");
}

export function buildOfflineSoilPlan(params: {
  values: SoilHealthValues;
  cropName: string;
  language: SupportedLanguage;
}): SoilHealthPlan {
  const { values, cropName, language } = params;
  const r = evaluateSoilRatings(values);

  const deficiencies: string[] = [];
  if (r.n === "Low") {
    deficiencies.push(
      language === "hi"
        ? "नाइट्रोजन (N) कम है — पत्तियाँ हल्की पीली पड़ सकती हैं और पौधे की बढ़वार धीमी होगी।"
        : language === "hinglish"
          ? "Nitrogen (N) kam hai — patte halke peele pad sakte hain aur paudhe ki badhvar dheemi hogi."
          : "Nitrogen (N) is Low — crops may show pale yellowing and slower vegetative growth."
    );
  }
  if (r.p === "Low") {
    deficiencies.push(
      language === "hi"
        ? "फॉस्फोरस (P) कम है — जड़ों का विकास और फूल-दाने बनना कमजोर हो सकता है।"
        : language === "hinglish"
          ? "Phosphorus (P) kam hai — jadon ka vikas aur phool-dane banna kamzor ho sakta hai."
          : "Phosphorus (P) is Low — root development and flowering/grain setting may be weak."
    );
  }
  if (r.k === "Low") {
    deficiencies.push(
      language === "hi"
        ? "पोटाश (K) कम है — रोग प्रतिरोधक क्षमता और दाने का वजन कम रह सकता है।"
        : language === "hinglish"
          ? "Potash (K) kam hai — rog se ladne ki taqat aur dane ka wazan kam reh sakta hai."
          : "Potassium (K) is Low — crop disease resistance and grain weight may drop."
    );
  }
  if (r.oc === "Low") {
    deficiencies.push(
      language === "hi"
        ? "जैविक कार्बन (OC) कम है — मिट्टी में नमी रोकने की क्षमता घट रही है, गोबर व केंचुआ खाद बढ़ाएं।"
        : language === "hinglish"
          ? "Organic Carbon (OC) kam hai — mitti mein nami rokne ki taqat kam hai, gobar aur vermicompost badhayein."
          : "Organic Carbon (OC) is Low — soil moisture retention is weak; add compost and green manure."
    );
  }
  if (r.zinc === "Low") {
    deficiencies.push(
      language === "hi"
        ? "जिंक (Zn) की कमी है — धान, मक्का और फलों में खैरा या पत्ती सिकुड़ने का खतरा।"
        : language === "hinglish"
          ? "Zinc (Zn) ki kami hai — dhaan, makka aur phalon mein khaira rog ya patti sikudne ka khatra."
          : "Zinc (Zn) is Low — risk of Khaira disease in paddy and stunted leaves in maize/fruits."
    );
  }
  if (r.sulphur === "Low") {
    deficiencies.push(
      language === "hi"
        ? "सल्फर (S) की कमी है — सरसों व दलहनी फसलों में तेल व प्रोटीन की मात्रा घट सकती है।"
        : language === "hinglish"
          ? "Sulphur (S) ki kami hai — sarson aur dalhani fasalon mein tel aur upaj ghat sakti hai."
          : "Sulphur (S) is Low — oilseeds and pulses need sulphur for oil content and grain quality."
    );
  }
  if (r.ph === "High") {
    deficiencies.push(
      language === "hi"
        ? "मिट्टी क्षारीय (pH > 7.5) है — जिप्सम और अधिक जैविक खाद से सुधार करें।"
        : language === "hinglish"
          ? "Mitti kshariya (pH > 7.5) hai — gypsum aur zyada jaivik khad se sudhar karein."
          : "Soil is Alkaline (pH > 7.5) — apply gypsum and organic compost to unlock nutrients."
    );
  } else if (r.ph === "Low") {
    deficiencies.push(
      language === "hi"
        ? "मिट्टी अम्लीय (pH < 6.5) है — बुवाई से पहले कृषि चूना (डोलोमाइट) मिलाएं।"
        : language === "hinglish"
          ? "Mitti amliya (pH < 6.5) hai — buvai se pehle krishi choona (lime) milayein."
          : "Soil is Acidic (pH < 6.5) — apply agricultural lime before sowing."
    );
  }

  if (deficiencies.length === 0) {
    deficiencies.push(
      language === "hi"
        ? "मिट्टी के मुख्य पोषक तत्व संतुलित हैं — केवल रखरखाव खुराक और जैविक खाद दें।"
        : language === "hinglish"
          ? "Mitti ke mukhya poshak tatva santulit hain — sirf maintenance dose aur jaivik khad dein."
          : "Core soil nutrients are well balanced — apply standard maintenance dose with organic compost."
    );
  }

  const ureaKg = r.n === "Low" ? 95 : r.n === "Medium" ? 75 : 50;
  const dapKg = r.p === "Low" ? 55 : r.p === "Medium" ? 40 : 25;
  const mopKg = r.k === "Low" ? 35 : r.k === "Medium" ? 25 : 15;
  const zincKg = r.zinc === "Low" ? 10 : 5;

  const fertilizerPlan = [
    {
      fertilizer:
        language === "hi" ? "यूरिया (नीम लेपित)" : language === "hinglish" ? "Neem-Coated Urea" : "Neem-Coated Urea",
      qtyPerAcre: `${ureaKg} kg/acre`,
      timing:
        language === "hi"
          ? "3 बराबर किश्तों में: बुवाई, 25 दिन और 45 दिन पर"
          : language === "hinglish"
            ? "3 barabar hisson mein: buvai, 25 din aur 45 din par"
            : "3 split doses: basal at sowing, 25 days, and 45 days",
    },
    {
      fertilizer:
        language === "hi" ? "डी.ए.पी. (DAP 18:46:0)" : "DAP (18:46:0)",
      qtyPerAcre: `${dapKg} kg/acre`,
      timing:
        language === "hi"
          ? "पूरी मात्रा बुवाई के समय मिट्टी में मिलाकर दें"
          : language === "hinglish"
            ? "Poori matra buvai ke samay mitti mein milakar dein"
            : "Apply full dose as basal application in soil during sowing",
    },
    {
      fertilizer:
        language === "hi" ? "पोटाश (MOP)" : "Potash (MOP)",
      qtyPerAcre: `${mopKg} kg/acre`,
      timing:
        language === "hi"
          ? "बुवाई के समय (या आधा बुवाई व आधा फूल आने पर)"
          : language === "hinglish"
            ? "Buvai ke samay (ya aadha buvai aur aadha phool aate samay)"
            : "Apply at sowing (or half basal and half at flowering)",
    },
    {
      fertilizer:
        language === "hi" ? "जिंक सल्फेट (21%)" : "Zinc Sulphate (21%)",
      qtyPerAcre: `${zincKg} kg/acre`,
      timing:
        language === "hi"
          ? "अंतिम जुताई पर अलग से डालें (DAP के साथ न मिलाएं)"
          : language === "hinglish"
            ? "Aakhiri jutai par alag se dalein (DAP ke saath na milayein)"
            : "Apply separately during final ploughing (do not mix directly with DAP)",
    },
    {
      fertilizer:
        language === "hi" ? "सड़ी गोबर खाद / केंचुआ खाद" : language === "hinglish" ? "Gobar Khad / Vermicompost" : "Organic Compost / Vermicompost",
      qtyPerAcre: r.oc === "Low" ? "2.5–3 ton/acre (or 600 kg vermicompost)" : "1.5–2 ton/acre (or 400 kg vermicompost)",
      timing:
        language === "hi"
          ? "बुवाई से 15 दिन पहले खेत की जुताई में मिलाएं"
          : language === "hinglish"
            ? "Buvai se 15 din pehle khet ki jutai mein milayein"
            : "Incorporate into soil 15 days before sowing",
    },
  ];

  const organicAlternatives =
    language === "hi"
      ? [
          "जीवामृत (200 लीटर/एकड़): हर 15 दिन में सिंचाई के पानी के साथ चलाएं — इससे मिट्टी में सूक्ष्मजीव बढ़ते हैं और रासायनिक खाद 25–30% कम लगती है।",
          "हरी खाद (ढैंचा या सनई): मानसून से पहले उगाकर 45 दिन में खेत में पलट दें — जैविक कार्बन व नाइट्रोजन दोनों बढ़ते हैं।",
          "केंचुआ खाद + नीम खली (100 किग्रा/एकड़): धीमी गति से पोषण देती है और जड़ के कीटों से बचाती है।",
        ]
      : language === "hinglish"
        ? [
            "Jeevamrit (200 L/acre): har 15 din mein sinchai ke pani ke saath chalayein — isse mitti ki taqat badhti hai aur chemical khad 25–30% kam lagti hai.",
            "Hari Khad (Dhaincha ya Sanai): monsoon se pehle ugakar 45 din mein khet mein palat dein — organic carbon aur nitrogen badhta hai.",
            "Vermicompost + Neem Khali (100 kg/acre): dheere-dheere poshan deti hai aur jad ke keedon se bachati hai.",
          ]
        : [
            "Jeevamrit (200 L/acre): pour into irrigation water every 15 days to boost soil microbes and cut chemical fertilizer by 25–30%.",
            "Green Manure (Dhaincha / Sunhemp): grow for 45 days before monsoon and plough back into soil to boost Organic Carbon and Nitrogen.",
            "Vermicompost + Neem Cake (100 kg/acre): provides slow-release nutrients and protects roots from soil pests.",
          ];

  const voiceSummary =
    language === "hi"
      ? `${cropName} के लिए आपकी मिट्टी जाँच के अनुसार प्रति एकड़ ${ureaKg} किलो यूरिया तीन किश्तों में, ${dapKg} किलो डीएपी, ${mopKg} किलो पोटाश और ${zincKg} किलो जिंक सल्फेट देना लाभदायक रहेगा। साथ में गोबर खाद और 200 लीटर जीवामृत ज़रूर चलाएं।`
      : language === "hinglish"
        ? `${cropName} ke liye aapki mitti jaanch ke hisaab se har acre ${ureaKg} kg urea 3 hisson mein, ${dapKg} kg DAP, ${mopKg} kg potash aur ${zincKg} kg zinc sulphate dena best rahega. Saath mein gobar khad aur 200 liter Jeevamrit zaroor chalayein.`
        : `Based on your soil report for ${cropName}, apply ${ureaKg} kg urea in 3 split doses, ${dapKg} kg DAP, ${mopKg} kg potash, and ${zincKg} kg zinc sulphate per acre, paired with organic compost and 200 liters of Jeevamrit.`;

  return {
    cropName,
    deficiencies,
    fertilizerPlan,
    organicAlternatives,
    voiceSummary,
    generatedAt: new Date().toISOString(),
  };
}

// --- VOICE EXPENSE PARSER (KHARCH-MUNAFA TRACKER) ---

const HINDI_DIGIT_MAP: Record<string, string> = {
  "०": "0",
  "१": "1",
  "२": "2",
  "३": "3",
  "४": "4",
  "५": "5",
  "६": "6",
  "७": "7",
  "८": "8",
  "९": "9",
};

function normalizeDigits(text: string): string {
  return text.replace(/[०-९]/g, (d) => HINDI_DIGIT_MAP[d] ?? d);
}

function parseSpokenAmount(text: string): number {
  const norm = normalizeDigits(text).toLowerCase();
  // Match standard numbers with optional commas (e.g., "2,500", "2000")
  const numMatch = norm.match(/\b(\d{1,3}(?:,\d{2,3})+|\d+(?:\.\d{1,2})?)\b/);
  if (numMatch) {
    const raw = Number(numMatch[1].replace(/,/g, ""));
    if (Number.isFinite(raw) && raw > 0) {
      // Handle "2 hazar" or "5 thousand" if number is small like 2 followed by hazar
      const after = norm.slice((numMatch.index ?? 0) + numMatch[0].length).trim();
      if (raw < 100 && /^(hazar|hazaar|हज़ार|हजार|thousand|k)\b/.test(after)) {
        return Math.round(raw * 1000);
      }
      if (raw < 100 && /^(sau|सौ|hundred)\b/.test(after)) {
        return Math.round(raw * 100);
      }
      return Math.round(raw);
    }
  }
  // Word-based fallback for common spoken Hindi/English amounts
  if (/(ek hazar|एक हज़ार|एक हजार|one thousand)/.test(norm)) return 1000;
  if (/(do hazar|दो हज़ार|दो हजार|two thousand)/.test(norm)) return 2000;
  if (/(teen hazar|तीन हज़ार|तीन हजार|three thousand)/.test(norm)) return 3000;
  if (/(panch hazar|paanch hazar|पाँच हज़ार|पांच हजार|five thousand)/.test(norm)) return 5000;
  if (/(paanch sau|panch sau|पाँच सौ|पांच सौ|five hundred)/.test(norm)) return 500;
  return 0;
}

export function parseVoiceExpense(transcript: string): {
  category: KharchCategory;
  amount: number;
  date: string;
  note: string;
} {
  const clean = transcript.trim();
  const lower = normalizeDigits(clean).toLowerCase();

  let category: KharchCategory = "other";

  if (
    /(becha|bikri|bech|mandi|kamai|aay|income|sale|sold|बेचा|बिक्री|मंडी|कमाई|आय|बिका)/.test(
      lower
    )
  ) {
    category = "sale_income";
  } else if (
    /(beej|seed|paudh|nursery|बीज|पौध|नर्सरी)/.test(lower)
  ) {
    category = "seed";
  } else if (
    /(khaad|khad|urea|dap|potash|mop|zinc|fertilizer|compost|gobar|खाद|यूरिया|डीएपी|पोटाश|जिंक|गोबर)/.test(
      lower
    )
  ) {
    category = "fertilizer";
  } else if (
    /(dawai|dawa|spray|pesticide|neem|keet|fungicide|दवाई|दवा|छिड़काव|कीटनाशक|नीम)/.test(
      lower
    )
  ) {
    category = "pesticide";
  } else if (
    /(mazdoor|majdoor|mazdoori|labour|labor|majduri|katai|nirai|ropai|मज़दूर|मजदूर|मज़दूरी|मजदूरी|निराई|रोपाई|कटाई)/.test(
      lower
    )
  ) {
    category = "labour";
  } else if (
    /(sinchai|pani|water|irrigation|borewell|tubewell|bijli|सिंचाई|पानी|ट्यूबवेल|बिजली)/.test(
      lower
    )
  ) {
    category = "irrigation";
  } else if (
    /(tractor|jutai|diesel|machine|harvester|thresher|rotavator|ट्रैक्टर|जुताई|डीज़ल|डीजल|मशीन|थ्रेशर)/.test(
      lower
    )
  ) {
    category = "machinery";
  } else if (
    /(bhada|transport|gaadi|tempo|truck|kiraya|भाड़ा|किराया|गाड़ी|ट्रांसपोर्ट)/.test(
      lower
    )
  ) {
    category = "transport";
  }

  const today = new Date();
  if (/(kal|yesterday|कल)/.test(lower) && !/(aaj|आज|today)/.test(lower)) {
    today.setDate(today.getDate() - 1);
  }
  const date = today.toISOString().slice(0, 10);

  return {
    category,
    amount: parseSpokenAmount(clean),
    date,
    note: clean,
  };
}
