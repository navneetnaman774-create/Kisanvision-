import type { LocalizedText, SupportedLanguage } from "../types/kisan";

export interface PlantCatalogEntry {
  key: string;
  category: "fruit" | "vegetable" | "cereal" | "pulse_oilseed" | "cash_flower";
  label: LocalizedText;
}

/**
 * Comprehensive Indian plant catalog for auto-suggest & user plant correction in Crop Doctor.
 * Covers fruit trees, vegetables, cereals, pulses, oilseeds, cash crops, spices, and flowers.
 */
export const INDIAN_PLANT_CATALOG: PlantCatalogEntry[] = [
  // Fruit trees
  { key: "guava", category: "fruit", label: { en: "Guava (Amrud)", hi: "अमरूद", hinglish: "Amrud (Guava)" } },
  { key: "mango", category: "fruit", label: { en: "Mango (Aam)", hi: "आम", hinglish: "Aam (Mango)" } },
  { key: "banana", category: "fruit", label: { en: "Banana (Kela)", hi: "केला", hinglish: "Kela (Banana)" } },
  { key: "papaya", category: "fruit", label: { en: "Papaya (Papita)", hi: "पपीता", hinglish: "Papita (Papaya)" } },
  { key: "lemon", category: "fruit", label: { en: "Lemon / Citrus (Nimbu)", hi: "नींबू", hinglish: "Nimbu (Lemon)" } },
  { key: "pomegranate", category: "fruit", label: { en: "Pomegranate (Anar)", hi: "अनार", hinglish: "Anar (Pomegranate)" } },
  { key: "apple", category: "fruit", label: { en: "Apple (Seb)", hi: "सेब", hinglish: "Seb (Apple)" } },
  { key: "grapes", category: "fruit", label: { en: "Grapes (Angoor)", hi: "अंगूर", hinglish: "Angoor (Grapes)" } },
  { key: "litchi", category: "fruit", label: { en: "Litchi", hi: "लीची", hinglish: "Litchi" } },
  { key: "orange", category: "fruit", label: { en: "Orange / Kinnow (Santra)", hi: "संतरा / किन्नू", hinglish: "Santra / Kinnow" } },
  { key: "coconut", category: "fruit", label: { en: "Coconut (Nariyal)", hi: "नारियल", hinglish: "Nariyal (Coconut)" } },
  { key: "ber", category: "fruit", label: { en: "Indian Jujube (Ber)", hi: "बेर", hinglish: "Ber" } },
  { key: "aonla", category: "fruit", label: { en: "Amla / Indian Gooseberry", hi: "आँवला", hinglish: "Amla" } },

  // Vegetables
  { key: "tomato", category: "vegetable", label: { en: "Tomato (Tamatar)", hi: "टमाटर", hinglish: "Tamatar (Tomato)" } },
  { key: "brinjal", category: "vegetable", label: { en: "Brinjal / Eggplant (Baingan)", hi: "बैंगन", hinglish: "Baingan (Brinjal)" } },
  { key: "chilli", category: "vegetable", label: { en: "Chilli (Mirch)", hi: "मिर्च", hinglish: "Mirch (Chilli)" } },
  { key: "potato", category: "vegetable", label: { en: "Potato (Aloo)", hi: "आलू", hinglish: "Aloo (Potato)" } },
  { key: "okra", category: "vegetable", label: { en: "Okra / Ladyfinger (Bhindi)", hi: "भिंडी", hinglish: "Bhindi (Okra)" } },
  { key: "onion", category: "vegetable", label: { en: "Onion (Pyaz)", hi: "प्याज़", hinglish: "Pyaz (Onion)" } },
  { key: "garlic", category: "vegetable", label: { en: "Garlic (Lahsun)", hi: "लहसुन", hinglish: "Lahsun (Garlic)" } },
  { key: "cauliflower", category: "vegetable", label: { en: "Cauliflower (Phool Gobhi)", hi: "फूलगोभी", hinglish: "Phool Gobhi" } },
  { key: "cabbage", category: "vegetable", label: { en: "Cabbage (Patta Gobhi)", hi: "पत्तागोभी", hinglish: "Patta Gobhi" } },
  { key: "bottle-gourd", category: "vegetable", label: { en: "Bottle Gourd (Lauki)", hi: "लौकी", hinglish: "Lauki (Bottle Gourd)" } },
  { key: "bitter-gourd", category: "vegetable", label: { en: "Bitter Gourd (Karela)", hi: "करेला", hinglish: "Karela (Bitter Gourd)" } },
  { key: "cucumber", category: "vegetable", label: { en: "Cucumber (Kheera)", hi: "खीरा", hinglish: "Kheera (Cucumber)" } },
  { key: "peas", category: "vegetable", label: { en: "Green Peas (Matar)", hi: "मटर", hinglish: "Matar (Peas)" } },
  { key: "spinach", category: "vegetable", label: { en: "Spinach (Palak)", hi: "पालक", hinglish: "Palak (Spinach)" } },
  { key: "pumpkin", category: "vegetable", label: { en: "Pumpkin (Kaddu)", hi: "कद्दू", hinglish: "Kaddu (Pumpkin)" } },

  // Cereals
  { key: "paddy", category: "cereal", label: { en: "Paddy Rice (Dhaan)", hi: "धान", hinglish: "Dhaan (Paddy Rice)" } },
  { key: "wheat", category: "cereal", label: { en: "Wheat (Gehu)", hi: "गेहूँ", hinglish: "Gehu (Wheat)" } },
  { key: "maize", category: "cereal", label: { en: "Maize / Corn (Makka)", hi: "मक्का", hinglish: "Makka (Maize)" } },
  { key: "bajra", category: "cereal", label: { en: "Pearl Millet (Bajra)", hi: "बाजरा", hinglish: "Bajra" } },
  { key: "jowar", category: "cereal", label: { en: "Sorghum (Jowar)", hi: "ज्वार", hinglish: "Jowar" } },
  { key: "ragi", category: "cereal", label: { en: "Finger Millet (Ragi)", hi: "रागी", hinglish: "Ragi" } },

  // Pulses & Oilseeds
  { key: "gram", category: "pulse_oilseed", label: { en: "Chickpea (Chana)", hi: "चना", hinglish: "Chana (Chickpea)" } },
  { key: "tur", category: "pulse_oilseed", label: { en: "Pigeon Pea (Arhar / Tur)", hi: "अरहर / तूर", hinglish: "Arhar / Tur Dal" } },
  { key: "moong", category: "pulse_oilseed", label: { en: "Green Gram (Moong)", hi: "मूँग", hinglish: "Moong" } },
  { key: "urad", category: "pulse_oilseed", label: { en: "Black Gram (Urad)", hi: "उड़द", hinglish: "Urad" } },
  { key: "mustard", category: "pulse_oilseed", label: { en: "Mustard (Sarson)", hi: "सरसों", hinglish: "Sarson (Mustard)" } },
  { key: "soybean", category: "pulse_oilseed", label: { en: "Soybean", hi: "सोयाबीन", hinglish: "Soybean" } },
  { key: "groundnut", category: "pulse_oilseed", label: { en: "Groundnut (Moongfali)", hi: "मूँगफली", hinglish: "Moongfali (Groundnut)" } },
  { key: "sesame", category: "pulse_oilseed", label: { en: "Sesame (Til)", hi: "तिल", hinglish: "Til (Sesame)" } },

  // Commercial crops, spices & flowers
  { key: "sugarcane", category: "cash_flower", label: { en: "Sugarcane (Ganna)", hi: "गन्ना", hinglish: "Ganna (Sugarcane)" } },
  { key: "cotton", category: "cash_flower", label: { en: "Cotton (Kapas)", hi: "कपास", hinglish: "Kapas (Cotton)" } },
  { key: "tea", category: "cash_flower", label: { en: "Tea (Chai)", hi: "चाय", hinglish: "Chai (Tea)" } },
  { key: "turmeric", category: "cash_flower", label: { en: "Turmeric (Haldi)", hi: "हल्दी", hinglish: "Haldi (Turmeric)" } },
  { key: "ginger", category: "cash_flower", label: { en: "Ginger (Adrak)", hi: "अदरक", hinglish: "Adrak (Ginger)" } },
  { key: "marigold", category: "cash_flower", label: { en: "Marigold (Genda)", hi: "गेंदा फूल", hinglish: "Genda (Marigold)" } },
  { key: "rose", category: "cash_flower", label: { en: "Rose (Gulab)", hi: "गुलाब", hinglish: "Gulab (Rose)" } },
  { key: "hibiscus", category: "cash_flower", label: { en: "Hibiscus (Gudhal)", hi: "गुड़हल", hinglish: "Gudhal (Hibiscus)" } },
  { key: "jasmine", category: "cash_flower", label: { en: "Jasmine (Mogra / Chameli)", hi: "मोगरा / चमेली", hinglish: "Mogra / Chameli" } },
  { key: "tulsi", category: "cash_flower", label: { en: "Holy Basil (Tulsi)", hi: "तुलसी", hinglish: "Tulsi" } },
];

export function getAllPlantOptions(lang: SupportedLanguage): Array<{ key: string; label: string }> {
  return INDIAN_PLANT_CATALOG.map((item) => ({
    key: item.key,
    label: item.label[lang],
  }));
}
