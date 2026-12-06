import type {
  CropDiagnosis,
  FarmLocation,
  MandiBhavData,
  SampleLeafSpecimen,
  SupportedLanguage,
} from "../types/kisan";
import {
  CROP_LABELS,
  findStateByCode,
  getLocationLabel,
  getStateDisplayName,
} from "./indiaLocations";

export const SAMPLE_LEAF_SPECIMENS: SampleLeafSpecimen[] = [
  {
    id: "tomato-blight",
    cropKey: "tomato",
    cropLabel: { en: "Tomato", hi: "टमाटर", hinglish: "Tamatar" },
    fieldNote: {
      en: "Early blight spots",
      hi: "अगेती झुलसा धब्बे",
      hinglish: "Early blight dhabbe",
    },
    imageUrl: "/src/assets/images/sample_tomato_blight_1796533521474.jpg",
  },
  {
    id: "rice-blast",
    cropKey: "paddy",
    cropLabel: { en: "Paddy Rice", hi: "धान", hinglish: "Dhaan" },
    fieldNote: {
      en: "Diamond blast lesions",
      hi: "ब्लास्ट रोग के धब्बे",
      hinglish: "Blast rog ke dhabbe",
    },
    imageUrl: "/src/assets/images/sample_rice_blast_1796533523338.jpg",
  },
  {
    id: "wheat-rust",
    cropKey: "wheat",
    cropLabel: { en: "Wheat", hi: "गेहूँ", hinglish: "Gehu" },
    fieldNote: {
      en: "Yellow stripe rust",
      hi: "पीला रतुआ रोग",
      hinglish: "Peela ratua (rust)",
    },
    imageUrl: "/src/assets/images/sample_wheat_rust_1796533523501.jpg",
  },
  {
    id: "healthy-cotton",
    cropKey: "cotton",
    cropLabel: { en: "Cotton", hi: "कपास", hinglish: "Kapas" },
    fieldNote: {
      en: "Healthy green leaf",
      hi: "स्वस्थ हरा पत्ता",
      hinglish: "Swasth hara patta",
    },
    imageUrl: "/src/assets/images/sample_healthy_cotton_1796533524698.jpg",
  },
];

/**
 * Complete pre-written offline diagnosis results for all 4 built-in sample leaves
 * in all 3 languages (EN, pure Devanagari HI, Roman HI-EN) so demo & fallback work with ZERO API calls.
 */
export const SAMPLE_OFFLINE_DIAGNOSES: Record<
  string,
  Record<SupportedLanguage, CropDiagnosis>
> = {
  "tomato-blight": {
    en: {
      cropName: "Tomato",
      plantConfidencePercent: 97,
      plantPartShown: "Leaf",
      conditionName: "Early Blight (Target Spot)",
      problemType: "Disease",
      scientificName: "Alternaria solani",
      isHealthy: false,
      isPhotoClear: true,
      imageQualityNote: "Clear close-up showing brown concentric rings on leaf tissue.",
      photoTips: [],
      severity: "Moderate",
      confidencePercent: 94,
      alternatePossibilities: [
        {
          name: "Septoria Leaf Spot",
          probabilityPercent: 18,
          note: "Produces smaller pinpoint spots with grey centers rather than large concentric target rings.",
        },
        {
          name: "Magnesium Deficiency",
          probabilityPercent: 8,
          note: "Causes yellowing between veins without dark circular brown lesions.",
        },
      ],
      visualSymptoms: [
        "Dark brown circular spots with concentric target-like rings on lower leaves.",
        "Yellow halo spreading around older lesions toward leaf edges.",
        "Early tissue drying visible on mature lower foliage.",
      ],
      whyItHappened:
        "Caused by Alternaria solani fungus surviving in soil and old plant debris. Warm humid weather (24–29°C), morning dew, and soil splashing onto lower leaves during watering trigger rapid spore infection.",
      spreadAndRisk:
        "Spores spread quickly via wind, rain splash, and wet hands or tools. If ignored, lower leaves drop within 10–14 days, exposing fruits to sunscald and reducing tomato yield by 25–40%.",
      immediateAction:
        "Pluck and bury the heavily spotted lower leaves away from the field today, then spray cold-pressed Neem oil + Trichoderma at sunrise tomorrow.",
      organicTreatments: [
        {
          name: "Cold-Pressed Neem Oil + Soap Emulsion",
          dosage: "3 ml Neem oil + 1 ml mild soap per liter water (450 ml/acre)",
          preparation:
            "Mix 450 ml Neem oil with 150 ml liquid soap in 150 L water for 1 acre. Spray thoroughly on both upper and lower leaf surfaces.",
          frequency: "Every 7 days (2 sprays)",
          estimatedCostInr: 160,
        },
        {
          name: "Trichoderma viride Bio-Fungicide",
          dosage: "5 g per liter water (750 g/acre) or 1 kg in 25 kg compost",
          preparation:
            "Dissolve 750 g Trichoderma viride in 150 L water for foliar spray, or apply near the root zone with moist cow dung compost.",
          frequency: "Once every 12 days",
          estimatedCostInr: 140,
        },
        {
          name: "Sour Buttermilk (Khatti Chhachh) Spray",
          dosage: "100 ml fermented buttermilk per liter water (15 L/acre)",
          preparation:
            "Filter 5-day-old sour buttermilk through cotton cloth and dilute 1:10 with clean water to suppress fungal spores naturally.",
          frequency: "Every 10 days",
          estimatedCostInr: 60,
        },
      ],
      chemicalOption: {
        needed: false,
        medicineName: "Copper Oxychloride 50% WP (only if infection turns severe)",
        dosage: "2.5 g per liter water",
        preHarvestSafetyGap: "Wait 7 days before harvesting ripe tomatoes.",
        safetyWarning:
          "Not needed at Moderate stage. Use only if >35% canopy is affected after confirming with KVK; wear gloves and mask.",
      },
      lowCostConventionalBackup:
        "If infection exceeds 35% of plants during continuous rain, consult your KVK before using Copper Oxychloride (2.5 g/L).",
      nutrientCorrection:
        "Avoid excess nitrogen; top-dress 250 kg vermicompost + 50 kg neem cake per acre or spray 200 L Jeevamrit to strengthen leaf immunity.",
      irrigationGuidance:
        "Irrigate strictly at the root base via drip or furrow in the morning; never wet leaves in the evening to prevent fungal spore spread.",
      pruningAndSanitation:
        "Prune all leaves within 15 cm of the soil surface, remove fallen infected foliage from rows, and wash hands/shears before touching healthy plants.",
      preventionSteps: [
        "Stake tomato plants so lower leaves stay off moist soil.",
        "Spread 3-inch straw mulch between rows to block soil splash.",
        "Rotate with legumes or cereals next season instead of potato/brinjal.",
      ],
      recoveryTimeline: "New healthy shoots appear in 10–14 days once lower infected leaves are removed and organic sprays begin.",
      rescanAfterDays: 7,
      estimatedTotalCostInr: 360,
      voiceSummary:
        "Your tomato leaf shows early blight caused by fungus with 94 percent confidence. Remove badly spotted lower leaves today and spray Neem oil at 3 ml per liter tomorrow morning. Water only at the roots and re-scan after 7 days.",
      sustainabilityImpact: {
        waterSavedLitersPerAcre: 2400,
        chemicalPesticideAvoidedGramsPerAcre: 480,
        estimatedYieldProtectedPercent: 28,
        estimatedIncomeProtectedInrPerAcre: 14500,
        co2eAvoidedKgPerAcre: 22,
      },
    },
    hi: {
      cropName: "टमाटर",
      plantConfidencePercent: 97,
      plantPartShown: "पत्ती",
      conditionName: "अगेती झुलसा रोग",
      problemType: "Disease",
      scientificName: "Alternaria solani",
      isHealthy: false,
      isPhotoClear: true,
      imageQualityNote: "पत्ती पर गोल भूरे धब्बे और पीला घेरा स्पष्ट दिखाई दे रहा है।",
      photoTips: [],
      severity: "Moderate",
      confidencePercent: 94,
      alternatePossibilities: [
        {
          name: "सेप्टोरिया पत्ती धब्बा रोग",
          probabilityPercent: 18,
          note: "इसमें गोल छल्लों के बजाय बीच से सलेटी रंग के बहुत छोटे धब्बे बनते हैं।",
        },
        {
          name: "मैग्नीशियम की कमी",
          probabilityPercent: 8,
          note: "इसमें केवल नसों के बीच पीलापन आता है, भूरे धब्बे नहीं बनते।",
        },
      ],
      visualSymptoms: [
        "निचली पत्तियों पर गहरे भूरे रंग के गोल और छल्लेदार धब्बे।",
        "धब्बों के चारों ओर पीलापन फैल रहा है।",
        "पुरानी पत्तियों के किनारे सूखने लगे हैं।",
      ],
      whyItHappened:
        "यह रोग मिट्टी और पुराने पौधों के अवशेषों में मौजूद फफूंद के कारण होता है। गर्म व नम मौसम (24–29°C), सुबह की ओस और सिंचाई के समय मिट्टी के छींटे निचली पत्तियों पर पड़ने से यह तेजी से फैलता है।",
      spreadAndRisk:
        "फफूंद के कण हवा, बारिश के छींटों और गीले हाथों से अन्य पौधों तक पहुँचते हैं। समय पर इलाज न करने पर 10–14 दिनों में पत्तियाँ झड़ने लगती हैं और उपज 25–40% तक घट सकती है।",
      immediateAction:
        "आज ही अधिक संक्रमित निचली पत्तियाँ तोड़कर खेत से दूर दबा दें और कल सुबह नीम के तेल व ट्राइकोडर्मा का जैविक छिड़काव करें।",
      organicTreatments: [
        {
          name: "नीम का तेल (कोल्ड-प्रेस्ड) छिड़काव",
          dosage: "3 मिली नीम तेल + 1 मिली हल्का साबुन प्रति लीटर पानी (450 मिली/एकड़)",
          preparation:
            "एक एकड़ के लिए 150 लीटर पानी में 450 मिली नीम का तेल और 150 मिली तरल साबुन मिलाकर पत्तियों के ऊपर-नीचे छिड़कें।",
          frequency: "हर 7 दिन पर (2 बार)",
          estimatedCostInr: 160,
        },
        {
          name: "ट्राइकोडर्मा विरिडी जैव-फफूंदनाशी",
          dosage: "5 ग्राम प्रति लीटर पानी (750 ग्राम/एकड़)",
          preparation:
            "750 ग्राम ट्राइकोडर्मा को 150 लीटर पानी में घोलकर शाम को छिड़कें या नमी वाली खाद के साथ जड़ों के पास डालें।",
          frequency: "हर 12 दिन पर एक बार",
          estimatedCostInr: 140,
        },
        {
          name: "खट्टी छाछ (मट्ठा) का छिड़काव",
          dosage: "100 मिली खट्टी छाछ प्रति लीटर पानी (15 लीटर/एकड़)",
          preparation:
            "5 दिन पुरानी खट्टी छाछ को सूती कपड़े से छानकर 10 गुना पानी में मिलाकर छिड़काव करें।",
          frequency: "हर 10 दिन पर",
          estimatedCostInr: 60,
        },
      ],
      chemicalOption: {
        needed: false,
        medicineName: "कॉपर ऑक्सीक्लोराइड 50% (केवल गंभीर स्थिति में)",
        dosage: "2.5 ग्राम प्रति लीटर पानी",
        preHarvestSafetyGap: "टमाटर तोड़ने से कम से कम 7 दिन पहले छिड़काव रोकें।",
        safetyWarning:
          "मध्यम अवस्था में इसकी ज़रूरत नहीं है। यदि रोग 35% से अधिक फैले तभी कृषि विज्ञान केंद्र से पूछकर दस्ताने व मास्क पहनकर उपयोग करें।",
      },
      lowCostConventionalBackup:
        "यदि लगातार बारिश में रोग 35% से अधिक फैले तो कृषि विज्ञान केंद्र की सलाह पर कॉपर ऑक्सीक्लोराइड (2.5 ग्राम/लीटर) का उपयोग करें।",
      nutrientCorrection:
        "अधिक यूरिया न डालें; पौधों की ताकत बढ़ाने के लिए प्रति एकड़ 250 किग्रा केंचुआ खाद + 50 किग्रा नीम खली या 200 लीटर जीवामृत जड़ों में दें।",
      irrigationGuidance:
        "सुबह के समय केवल जड़ों के पास ड्रिप या नाली से सिंचाई करें; शाम को पत्तियों पर पानी न डालें।",
      pruningAndSanitation:
        "ज़मीन से 15 सेमी ऊंचाई तक की पुरानी निचली पत्तियाँ काट दें, गिरी हुई पत्तियाँ खेत से बाहर दबा दें और स्वस्थ पौधों को छूने से पहले हाथ धोएं।",
      preventionSteps: [
        "पौधों को लकड़ी का सहारा दें ताकि निचली पत्तियाँ गीली मिट्टी से न छूएं।",
        "कतारों के बीच 3 इंच पुआल की मल्चिंग बिछाएं।",
        "अगले मौसम में आलू या बैंगन के बजाय दलहन फसल चक्र अपनाएं।",
      ],
      recoveryTimeline: "संक्रमित पत्तियाँ हटाने और जैविक छिड़काव के 10–14 दिनों में नई स्वस्थ पत्तियाँ आने लगती हैं।",
      rescanAfterDays: 7,
      estimatedTotalCostInr: 360,
      voiceSummary:
        "टमाटर की पत्ती में 94 प्रतिशत सटीकता के साथ अगेती झुलसा फफूंद रोग मिला है। आज संक्रमित निचली पत्तियाँ हटा दें और कल सुबह 3 मिली प्रति लीटर नीम के तेल का छिड़काव करें। केवल जड़ों में सिंचाई करें और 7 दिन बाद दोबारा स्कैन करें।",
      sustainabilityImpact: {
        waterSavedLitersPerAcre: 2400,
        chemicalPesticideAvoidedGramsPerAcre: 480,
        estimatedYieldProtectedPercent: 28,
        estimatedIncomeProtectedInrPerAcre: 14500,
        co2eAvoidedKgPerAcre: 22,
      },
    },
    hinglish: {
      cropName: "Tamatar (Tomato)",
      plantConfidencePercent: 97,
      plantPartShown: "Patta (Leaf)",
      conditionName: "Ageti Jhulsa (Early Blight)",
      problemType: "Disease",
      scientificName: "Alternaria solani",
      isHealthy: false,
      isPhotoClear: true,
      imageQualityNote: "Patte par goal bhure dhabbe aur peela ghera saaf dikh raha hai.",
      photoTips: [],
      severity: "Moderate",
      confidencePercent: 94,
      alternatePossibilities: [
        {
          name: "Septoria Leaf Spot",
          probabilityPercent: 18,
          note: "Isme bade chhalle ke bajay bahut chhote grey center wale dhabbe bante hain.",
        },
        {
          name: "Magnesium Ki Kami",
          probabilityPercent: 8,
          note: "Isme sirf nason ke beech peelapan aata hai, bhure gol dhabbe nahi bante.",
        },
      ],
      visualSymptoms: [
        "Neeche ke patton par gahre bhure goal chhalle jaise dhabbe.",
        "Dhabbon ke chaaron taraf peelapan fail raha hai.",
        "Purane patton ke kinare sookhne lage hain.",
      ],
      whyItHappened:
        "Ye Alternaria solani fungus se hota hai jo mitti aur purane patton mein rehta hai. Garm aur nam mausam (24–29°C), subah ki os, aur pani dete samay mitti ke chheente neeche ke patton par padne se ye tezi se badhta hai.",
      spreadAndRisk:
        "Fungus ke beejanu hawa, barish ke chheenton aur geele haathon se paas ke paudhon mein failte hain. Dhyan na dene par 10–14 din mein patte jhadne lagte hain aur 25–40% fasal ka nuksan ho sakta hai.",
      immediateAction:
        "Aaj hi zyada kharab neeche ke patte todkar khet se door daba dein, aur kal subah Neem oil + Trichoderma ka organic spray karein.",
      organicTreatments: [
        {
          name: "Neem Oil + Sabun Spray",
          dosage: "3 ml Neem oil + 1 ml halka sabun per liter pani (450 ml/acre)",
          preparation:
            "1 acre ke liye 150 L pani mein 450 ml Neem oil aur 150 ml liquid sabun milakar patton ke upar-neeche achhe se spray karein.",
          frequency: "Har 7 din par (2 baar)",
          estimatedCostInr: 160,
        },
        {
          name: "Trichoderma viride Bio-Fungicide",
          dosage: "5 g per liter pani (750 g/acre)",
          preparation:
            "750 g Trichoderma ko 150 L pani mein gholkar shaam ko spray karein ya nami wali khad ke saath jadon mein dalein.",
          frequency: "Har 12 din par ek baar",
          estimatedCostInr: 140,
        },
        {
          name: "Khatti Chhachh (Buttermilk) Spray",
          dosage: "100 ml khatti chhachh per liter pani (15 L/acre)",
          preparation:
            "5 din purani khatti chhachh ko kapde se chhankar 10 guna pani mein milakar spray karein.",
          frequency: "Har 10 din par",
          estimatedCostInr: 60,
        },
      ],
      chemicalOption: {
        needed: false,
        medicineName: "Copper Oxychloride 50% WP (sirf severe case mein)",
        dosage: "2.5 g per liter pani",
        preHarvestSafetyGap: "Tamatar todne se kam se kam 7 din pehle spray band karein.",
        safetyWarning:
          "Madhyam awastha mein zaroorat nahi hai. Sirf 35% se zyada fasal kharab ho toh KVK se poochhkar gloves aur mask pehankar use karein.",
      },
      lowCostConventionalBackup:
        "Agar lagatar barish mein rog 35% se zyada faile toh KVK ki salah par Copper Oxychloride (2.5 g/L) use karein.",
      nutrientCorrection:
        "Zyada urea na dalein; paudhe ki immunity badhane ke liye 250 kg vermicompost + 50 kg neem khali per acre ya 200 L Jeevamrit jadon mein dein.",
      irrigationGuidance:
        "Subah sirf jadon ke paas drip ya nali se sinchai karein; shaam ko patton par pani na dalein taki fungus na faile.",
      pruningAndSanitation:
        "Zameen se 15 cm unchai tak ke purane neeche ke patte kaat dein, gire hue patte khet se bahar daba dein, aur swasth paudhon ko chhoone se pehle haath dho lein.",
      preventionSteps: [
        "Paudhon ko lakdi ka sahara dein taki neeche ke patte geeli mitti se na lagein.",
        "Katar ke beech 3 inch pual ki mulching bichhayein.",
        "Agle season mein aloo ya baingan ki jagah dalhan fasal lagayein.",
      ],
      recoveryTimeline: "Kharab patte hatane aur organic spray ke 10–14 din mein nayi hari pattiyan nikalne lagti hain.",
      rescanAfterDays: 7,
      estimatedTotalCostInr: 360,
      voiceSummary:
        "Tamatar ke patte mein 94 percent sure ageti jhulsa fungus rog mila hai. Aaj kharab neeche ke patte hata dein aur kal subah 3 ml per liter Neem oil ka spray karein. Sinchai sirf jadon mein karein aur 7 din baad dobara scan karein.",
      sustainabilityImpact: {
        waterSavedLitersPerAcre: 2400,
        chemicalPesticideAvoidedGramsPerAcre: 480,
        estimatedYieldProtectedPercent: 28,
        estimatedIncomeProtectedInrPerAcre: 14500,
        co2eAvoidedKgPerAcre: 22,
      },
    },
  },

  "rice-blast": {
    en: {
      cropName: "Paddy Rice",
      plantConfidencePercent: 96,
      plantPartShown: "Leaf",
      conditionName: "Paddy Leaf Blast",
      problemType: "Disease",
      scientificName: "Magnaporthe oryzae",
      isHealthy: false,
      isPhotoClear: true,
      imageQualityNote: "Sharp leaf image showing spindle/diamond grey-centered blast spots.",
      photoTips: [],
      severity: "High",
      confidencePercent: 92,
      alternatePossibilities: [
        {
          name: "Brown Spot (Helminthosporium)",
          probabilityPercent: 21,
          note: "Produces oval brown spots without pointed diamond ends and occurs in potash-deficient soil.",
        },
        {
          name: "Bacterial Leaf Blight",
          probabilityPercent: 10,
          note: "Causes wavy yellowing along leaf margins starting from tips rather than isolated eye spots.",
        },
      ],
      visualSymptoms: [
        "Diamond or eye-shaped lesions with ash-grey centers and dark brown borders.",
        "Spots merging along the midrib causing early tip drying.",
        "High spread risk during humid nights and excess urea application.",
      ],
      whyItHappened:
        "Caused by Magnaporthe oryzae fungus triggered by excess urea (nitrogen), high night humidity (>90%), heavy morning dew, and moisture stress in paddy soil.",
      spreadAndRisk:
        "Airborne spores travel rapidly across neighboring plots during cool humid nights. If left untreated, neck blast can break panicles and cut rice yield by 35–60%.",
      immediateAction:
        "Stop urea top-dressing immediately, maintain shallow uniform water, and spray Pseudomonas fluorescens at calm sunrise hours.",
      organicTreatments: [
        {
          name: "Pseudomonas fluorescens Bio-Spray",
          dosage: "10 g per liter water (1.5 kg per acre)",
          preparation:
            "Mix 1.5 kg Pseudomonas fluorescens powder in 150 L clean water with 100 g jaggery as natural sticker; spray in early morning.",
          frequency: "Repeat after 10 days",
          estimatedCostInr: 220,
        },
        {
          name: "Neem Leaf & Cow Urine Extract (Neemastra)",
          dosage: "100 ml extract per liter water",
          preparation:
            "Soak 5 kg crushed Neem leaves + 5 L desi cow urine in 100 L water for 48 hours, filter thoroughly, and mist onto foliage.",
          frequency: "Every 7 days",
          estimatedCostInr: 90,
        },
      ],
      chemicalOption: {
        needed: true,
        medicineName: "Tricyclazole 75% WP (Severe Outbreak Backup)",
        dosage: "0.6 g per liter water (120 g in 200 L water per acre)",
        preHarvestSafetyGap: "Minimum 21 days before harvest.",
        safetyWarning:
          "Use ONLY if >25% leaf area is damaged before panicle emergence. Confirm dose with KVK, wear gloves and mask, and avoid spraying near fish ponds.",
      },
      lowCostConventionalBackup:
        "For severe outbreak (>25% leaf damage) before panicle emergence, consult your district KVK for Tricyclazole 75% WP (0.6 g/L).",
      nutrientCorrection:
        "Halt all urea immediately. Apply 20 kg MOP (potash) or wood ash / organic potash per acre to toughen leaf cell walls against fungal entry.",
      irrigationGuidance:
        "Avoid letting paddy soil crack dry during blast outbreaks; keep 2–3 cm shallow moisture and stop excess nitrogen fertilizer.",
      pruningAndSanitation:
        "Clear grassy weeds from field bunds where blast spores hide, and burn or compost heavily blighted straw away from nursery areas after harvest.",
      preventionSteps: [
        "Treat paddy seeds with Trichoderma (4 g/kg) or Beejamrit before sowing.",
        "Split nitrogen into 3 small doses instead of heavy single urea broadcasts.",
        "Keep field bunds weed-free so blast spores cannot overwinter.",
      ],
      recoveryTimeline: "Spread halts within 5–7 days after stopping urea and spraying Pseudomonas; new leaves emerge clean in 12–15 days.",
      rescanAfterDays: 7,
      estimatedTotalCostInr: 310,
      voiceSummary:
        "Paddy leaf blast is detected with 92 percent confidence. Stop urea immediately and spray Pseudomonas fluorescens at 10 grams per liter tomorrow morning. Maintain light standing moisture and re-scan after 7 days.",
      sustainabilityImpact: {
        waterSavedLitersPerAcre: 3600,
        chemicalPesticideAvoidedGramsPerAcre: 620,
        estimatedYieldProtectedPercent: 34,
        estimatedIncomeProtectedInrPerAcre: 16800,
        co2eAvoidedKgPerAcre: 31,
      },
    },
    hi: {
      cropName: "धान",
      plantConfidencePercent: 96,
      plantPartShown: "पत्ती",
      conditionName: "धान का झोंका (ब्लास्ट) रोग",
      problemType: "Disease",
      scientificName: "Magnaporthe oryzae",
      isHealthy: false,
      isPhotoClear: true,
      imageQualityNote: "पत्ती पर आँख के आकार के राख जैसे धब्बे स्पष्ट दिख रहे हैं।",
      photoTips: [],
      severity: "High",
      confidencePercent: 92,
      alternatePossibilities: [
        {
          name: "भूरा धब्बा रोग (ब्राउन स्पॉट)",
          probabilityPercent: 21,
          note: "इसमें नुकीले छोर के बजाय अंडाकार भूरे धब्बे होते हैं जो पोटाश की कमी में दिखते हैं।",
        },
        {
          name: "जीवाणु झुलसा रोग",
          probabilityPercent: 10,
          note: "इसमें पत्ती की नोक व किनारों से लहरदार पीलापन शुरू होता है।",
        },
      ],
      visualSymptoms: [
        "पत्तियों पर आँख या नाव के आकार के बीच से राख जैसे व किनारों से भूरे धब्बे।",
        "धब्बे आपस में जुड़कर पत्ती की नोक को सुखा रहे हैं।",
        "अधिक नमी और ज़्यादा यूरिया से रोग तेज़ी से फैलने का खतरा।",
      ],
      whyItHappened:
        "अधिक यूरिया डालने, रात में ज़्यादा नमी (90% से ऊपर), सुबह की भारी ओस और खेत की मिट्टी सूखकर चटकने से फफूंद का प्रकोप अचानक बढ़ जाता है।",
      spreadAndRisk:
        "इसके बीजाणु ठंडी नम रातों में हवा से पूरे खेत में फैलते हैं। अनदेखा करने पर गर्दन तोड़ ब्लास्ट से बालियाँ सूख सकती हैं और 35–60% उपज का नुकसान हो सकता है।",
      immediateAction:
        "तुरंत यूरिया का छिड़काव बंद करें, खेत में 2–3 सेमी हल्की नमी बनाए रखें और कल सुबह स्यूडोमोनास फ्लोरेसेंस का छिड़काव करें।",
      organicTreatments: [
        {
          name: "स्यूडोमोनास फ्लोरेसेंस जैविक छिड़काव",
          dosage: "10 ग्राम प्रति लीटर पानी (1.5 किग्रा प्रति एकड़)",
          preparation:
            "150 लीटर साफ़ पानी में 1.5 किग्रा स्यूडोमोनास पाउडर और 100 ग्राम गुड़ मिलाकर सुबह शांत हवा में छिड़काव करें।",
          frequency: "10 दिन बाद दोहराएं",
          estimatedCostInr: 220,
        },
        {
          name: "नीमास्त्र (नीम पत्ती व गोमूत्र अर्क)",
          dosage: "100 मिली अर्क प्रति लीटर पानी",
          preparation:
            "5 किग्रा कुटी नीम पत्तियाँ और 5 लीटर देसी गोमूत्र को 100 लीटर पानी में 48 घंटे भिगोकर छान लें और छिड़कें।",
          frequency: "हर 7 दिन पर",
          estimatedCostInr: 90,
        },
      ],
      chemicalOption: {
        needed: true,
        medicineName: "ट्राइसाइक्लाज़ोल 75% (केवल गंभीर प्रकोप में)",
        dosage: "0.6 ग्राम प्रति लीटर पानी (120 ग्राम प्रति एकड़)",
        preHarvestSafetyGap: "कटाई से कम से कम 21 दिन पहले छिड़काव बंद करें।",
        safetyWarning:
          "केवल 25% से अधिक पत्तियाँ प्रभावित होने पर ही केवीके सलाह से उपयोग करें; दस्ताने और मास्क पहनें तथा मछली तालाब के पास न छिड़कें।",
      },
      lowCostConventionalBackup:
        "यदि बाली निकलने से पहले 25% से अधिक पत्तियाँ खराब हों तो नज़दीकी कृषि विज्ञान केंद्र से सलाह लेकर ट्राइसाइक्लाज़ोल (0.6 ग्राम/लीटर) का उपयोग करें।",
      nutrientCorrection:
        "यूरिया तुरंत रोकें। पत्तियों को मज़बूत बनाने के लिए प्रति एकड़ 20 किग्रा पोटाश या जैविक पोटाश (राख) दें।",
      irrigationGuidance:
        "ब्लास्ट के समय खेत की मिट्टी में दरार न पड़ने दें; 2–3 सेमी हल्का पानी रखें और अतिरिक्त यूरिया रोकें।",
      pruningAndSanitation:
        "मेड़ों पर उगी घास साफ़ करें जहाँ फफूंद छिपती है और कटाई के बाद रोगग्रस्त पुआल को नर्सरी स्थल से दूर कंपोस्ट करें।",
      preventionSteps: [
        "बुवाई से पहले बीज को ट्राइकोडर्मा (4 ग्राम/किग्रा) या बीजामृत से उपचारित करें।",
        "यूरिया एक साथ न डालकर 3 छोटी किश्तों में दें।",
        "मेड़ों से खरपतवार साफ़ रखें ताकि फफूंद के बीजाणु न पनपें।",
      ],
      recoveryTimeline: "यूरिया रोकने और जैविक छिड़काव के 5–7 दिनों में फैलाव रुकता है और 12–15 दिनों में नई स्वस्थ पत्तियाँ आती हैं।",
      rescanAfterDays: 7,
      estimatedTotalCostInr: 310,
      voiceSummary:
        "धान की पत्ती में 92 प्रतिशत सटीकता के साथ ब्लास्ट रोग मिला है। तुरंत यूरिया डालना बंद करें और कल सुबह 10 ग्राम प्रति लीटर स्यूडोमोनास का जैविक छिड़काव करें। 7 दिन बाद दोबारा स्कैन करें।",
      sustainabilityImpact: {
        waterSavedLitersPerAcre: 3600,
        chemicalPesticideAvoidedGramsPerAcre: 620,
        estimatedYieldProtectedPercent: 34,
        estimatedIncomeProtectedInrPerAcre: 16800,
        co2eAvoidedKgPerAcre: 31,
      },
    },
    hinglish: {
      cropName: "Dhaan (Paddy Rice)",
      plantConfidencePercent: 96,
      plantPartShown: "Patta (Leaf)",
      conditionName: "Dhaan Ka Blast (Jhonka) Rog",
      problemType: "Disease",
      scientificName: "Magnaporthe oryzae",
      isHealthy: false,
      isPhotoClear: true,
      imageQualityNote: "Patte par aankh jaise raakh rang ke dhabbe saaf dikh rahe hain.",
      photoTips: [],
      severity: "High",
      confidencePercent: 92,
      alternatePossibilities: [
        {
          name: "Brown Spot (Bhura Dhabba)",
          probabilityPercent: 21,
          note: "Isme gol bhure dhabbe hote hain jo potash ki kami mein zyada dikhte hain.",
        },
        {
          name: "Bacterial Leaf Blight",
          probabilityPercent: 10,
          note: "Isme patti ke kinare se lehardar peelapan shuru hota hai.",
        },
      ],
      visualSymptoms: [
        "Patton par aankh ya naav ke aakar ke beech se raakh jaise aur kinare se bhure dhabbe.",
        "Dhabbe judkar patti ki nok sukha rahe hain.",
        "Zyada nami aur zyada urea se rog tezi se failne ka khatra.",
      ],
      whyItHappened:
        "Zyada urea dalne, raat mein bhari nami (>90%), subah ki os, aur khet ki mitti sookhkar darar padne se Magnaporthe oryzae fungus tezi se badhta hai.",
      spreadAndRisk:
        "Hawa ke saath fungus ke beejanu thandi nam raaton mein poore khet mein failte hain. Ilaj na karne par gardan-tod blast se baaliyan sookh sakti hain aur 35–60% paidawar ghat sakti hai.",
      immediateAction:
        "Turant urea dalna band karein, khet mein 2–3 cm halki nami rakhein aur kal subah Pseudomonas fluorescens ka organic spray karein.",
      organicTreatments: [
        {
          name: "Pseudomonas fluorescens Bio-Spray",
          dosage: "10 g per liter pani (1.5 kg per acre)",
          preparation:
            "150 L saaf pani mein 1.5 kg Pseudomonas powder aur 100 g gud milakar subah shaant hawa mein spray karein.",
          frequency: "10 din baad doharayein",
          estimatedCostInr: 220,
        },
        {
          name: "Neemastra (Neem Patti & Gomutra Ark)",
          dosage: "100 ml ark per liter pani",
          preparation:
            "5 kg kuti Neem patti aur 5 L desi gomutra ko 100 L pani mein 48 ghante bhigokar chhan lein aur spray karein.",
          frequency: "Har 7 din par",
          estimatedCostInr: 90,
        },
      ],
      chemicalOption: {
        needed: true,
        medicineName: "Tricyclazole 75% WP (Sirf Severe Case Mein)",
        dosage: "0.6 g per liter pani (120 g per acre)",
        preHarvestSafetyGap: "Katai se kam se kam 21 din pehle spray rokein.",
        safetyWarning:
          "Sirf 25% se zyada pattiyan kharab hon tabhi KVK se confirm karke gloves aur mask pehankar spray karein; machhli talab ke paas na chhidkein.",
      },
      lowCostConventionalBackup:
        "Agar baali nikalne se pehle 25% se zyada pattiyan kharab hon toh KVK salah par Tricyclazole 75% WP (0.6 g/L) use karein.",
      nutrientCorrection:
        "Urea turant band karein. Patton ko mazboot karne ke liye 20 kg potash ya jaivik potash (raakh) per acre dalein.",
      irrigationGuidance:
        "Blast rog ke samay khet ki mitti mein daraar na padne dein; 2–3 cm halka pani rakhein aur extra urea rokein.",
      pruningAndSanitation:
        "Medhon se ghaas-kharpatwar saaf rakhein jahan fungus chhipta hai, aur katai ke baad rog-grast parali ko nursery se door compost karein.",
      preventionSteps: [
        "Buvai se pehle beej ko Trichoderma (4 g/kg) ya Beejamrit se upcharit karein.",
        "Urea ek saath na dalkar 3 chhoti kisht mein dein.",
        "Medhon se kharpatwar saaf rakhein taki fungus na faile.",
      ],
      recoveryTimeline: "Urea rokne aur Pseudomonas spray ke 5–7 din mein rog ruk jata hai aur 12–15 din mein naye swasth patte aate hain.",
      rescanAfterDays: 7,
      estimatedTotalCostInr: 310,
      voiceSummary:
        "Dhaan ke patte mein 92 percent sure blast rog mila hai. Turant urea dalna band karein aur kal subah 10 gram per liter Pseudomonas ka spray karein. Khet mein halki nami rakhein aur 7 din baad dobara scan karein.",
      sustainabilityImpact: {
        waterSavedLitersPerAcre: 3600,
        chemicalPesticideAvoidedGramsPerAcre: 620,
        estimatedYieldProtectedPercent: 34,
        estimatedIncomeProtectedInrPerAcre: 16800,
        co2eAvoidedKgPerAcre: 31,
      },
    },
  },

  "wheat-rust": {
    en: {
      cropName: "Wheat",
      plantConfidencePercent: 98,
      plantPartShown: "Leaf",
      conditionName: "Yellow Stripe Rust",
      problemType: "Disease",
      scientificName: "Puccinia striiformis",
      isHealthy: false,
      isPhotoClear: true,
      imageQualityNote: "Clear view of bright yellow powdery pustule stripes along leaf veins.",
      photoTips: [],
      severity: "Moderate",
      confidencePercent: 95,
      alternatePossibilities: [
        {
          name: "Brown Leaf Rust",
          probabilityPercent: 14,
          note: "Produces scattered orange-brown dots rather than neat yellow linear stripes.",
        },
        {
          name: "Nitrogen Deficiency",
          probabilityPercent: 7,
          note: "Uniform pale yellowing without rub-off powdery yellow spores.",
        },
      ],
      visualSymptoms: [
        "Linear yellow-orange powdery stripes running parallel to wheat leaf veins.",
        "Yellow dust rubs off easily when touched between fingers.",
        "Triggered by cool foggy mornings (10–18°C) and heavy dew.",
      ],
      whyItHappened:
        "Caused by Puccinia striiformis rust fungus blown in on winter winds. Cool foggy mornings (10–18°C), shaded areas near trees, and heavy dew create ideal conditions for rapid rust sporulation.",
      spreadAndRisk:
        "Wind carries powdery yellow spores across the entire wheat belt within days. If ignored during booting or flowering, grains shrivel and yield drops 20–35%.",
      immediateAction:
        "Avoid walking through wet dew-covered wheat rows today; spray sour buttermilk + Neem oil in the late afternoon once leaves are dry.",
      organicTreatments: [
        {
          name: "Fermented Sour Buttermilk + Turmeric Spray",
          dosage: "100 ml sour buttermilk + 2 g turmeric per liter water",
          preparation:
            "Mix 15 L filtered 5-day-old sour buttermilk with 300 g turmeric in 135 L water per acre to coat leaves and suppress rust spores.",
          frequency: "Every 8 days (2 sprays)",
          estimatedCostInr: 110,
        },
        {
          name: "Wettable Organic Sulfur + Neem Oil",
          dosage: "2 g organic wettable sulfur + 2 ml Neem oil per liter",
          preparation:
            "Dissolve 300 g organic sulfur and 300 ml Neem oil in 150 L water; spray evenly in calm afternoon weather.",
          frequency: "Once, repeat in 12 days if fog continues",
          estimatedCostInr: 190,
        },
      ],
      chemicalOption: {
        needed: false,
        medicineName: "Propiconazole 25% EC (Severe Outbreak Only)",
        dosage: "1 ml per liter water (200 ml/acre)",
        preHarvestSafetyGap: "Wait 30 days before harvest.",
        safetyWarning:
          "Not required at early/moderate stage. Consult KVK if >20% of the plot turns yellow; wear protective gloves and mask.",
      },
      lowCostConventionalBackup:
        "If yellow stripes spread rapidly across >20% of the field, seek KVK guidance on Propiconazole 25% EC (1 ml/L).",
      nutrientCorrection:
        "Avoid late excess urea in January. Apply 15 kg potash or foliar seaweed/Jeevamrit extract to boost leaf wax layer.",
      irrigationGuidance:
        "Delay irrigation by 4–5 days during dense winter fog to avoid raising canopy humidity; use light irrigation only when topsoil dries.",
      pruningAndSanitation:
        "Do not enter wet foggy fields wearing loose clothes that carry yellow spores to healthy sections; trim overhanging tree shade along borders.",
      preventionSteps: [
        "Select rust-resistant wheat varieties (HD-3086, DBW-187, HD-3226).",
        "Avoid excess nitrogen doses during January tillering.",
        "Scout shaded borders near trees weekly during winter fog.",
      ],
      recoveryTimeline: "Yellow spore dust dries out in 6–8 days after organic sulfur/buttermilk spray as temperatures warm above 22°C.",
      rescanAfterDays: 7,
      estimatedTotalCostInr: 300,
      voiceSummary:
        "Your wheat leaf shows yellow stripe rust with 95 percent confidence. Spray sour buttermilk with turmeric or organic wettable sulfur once leaves dry in the afternoon, skip irrigation during foggy days, and re-scan in 7 days.",
      sustainabilityImpact: {
        waterSavedLitersPerAcre: 2800,
        chemicalPesticideAvoidedGramsPerAcre: 420,
        estimatedYieldProtectedPercent: 26,
        estimatedIncomeProtectedInrPerAcre: 12400,
        co2eAvoidedKgPerAcre: 20,
      },
    },
    hi: {
      cropName: "गेहूँ",
      plantConfidencePercent: 98,
      plantPartShown: "पत्ती",
      conditionName: "पीला रतुआ (येलो रस्ट) रोग",
      problemType: "Disease",
      scientificName: "Puccinia striiformis",
      isHealthy: false,
      isPhotoClear: true,
      imageQualityNote: "पत्ती की धारियों पर पीला पाउडर जैसा रतुआ स्पष्ट दिखाई दे रहा है।",
      photoTips: [],
      severity: "Moderate",
      confidencePercent: 95,
      alternatePossibilities: [
        {
          name: "भूरा रतुआ रोग",
          probabilityPercent: 14,
          note: "इसमें सीधी धारियों के बजाय बिखरे हुए नारंगी-भूरे बिंदु बनते हैं।",
        },
        {
          name: "नाइट्रोजन की कमी",
          probabilityPercent: 7,
          note: "इसमें पत्ती हल्की पीली पड़ती है, लेकिन हाथ में पीला पाउडर नहीं लगता।",
        },
      ],
      visualSymptoms: [
        "गेहूँ की पत्ती की नसों के साथ सीधी पीली-नारंगी पाउडर जैसी धारियाँ।",
        "उंगली से छूने पर पीला चूर्ण आसानी से लग जाता है।",
        "ठंडे कोहरे (10–18°C) और अधिक ओस के कारण तेजी से फैलता है।",
      ],
      whyItHappened:
        "यह फफूंद सर्दियों की ठंडी हवा के साथ आती है। 10–18°C तापमान, घना कोहरा, भारी ओस और पेड़ों की छाया वाले हिस्से में यह रोग तेज़ी से पनपता है।",
      spreadAndRisk:
        "हवा के साथ पीला चूर्ण कुछ ही दिनों में पूरे खेत में फैल जाता है। समय पर रोकथाम न हो तो दाने सिकुड़ जाते हैं और 20–35% उपज घट जाती है।",
      immediateAction:
        "गीली ओस में खेत के अंदर न घूमें; दोपहर में पत्तियाँ सूखने पर खट्टी छाछ व हल्दी या जैविक गंधक का छिड़काव करें।",
      organicTreatments: [
        {
          name: "खट्टी छाछ और हल्दी का छिड़काव",
          dosage: "100 मिली खट्टी छाछ + 2 ग्राम हल्दी प्रति लीटर पानी",
          preparation:
            "एक एकड़ के लिए 135 लीटर पानी में 15 लीटर छनी हुई 5 दिन पुरानी खट्टी छाछ और 300 ग्राम हल्दी मिलाकर छिड़कें।",
          frequency: "हर 8 दिन पर (2 बार)",
          estimatedCostInr: 110,
        },
        {
          name: "घुलनशील जैविक गंधक + नीम तेल",
          dosage: "2 ग्राम जैविक गंधक + 2 मिली नीम तेल प्रति लीटर पानी",
          preparation:
            "150 लीटर पानी में 300 ग्राम घुलनशील गंधक व 300 मिली नीम तेल मिलाकर शांत मौसम में दोपहर बाद छिड़कें।",
          frequency: "12 दिन बाद आवश्यकता होने पर दोहराएं",
          estimatedCostInr: 190,
        },
      ],
      chemicalOption: {
        needed: false,
        medicineName: "प्रोपिकोनाज़ोल 25% (केवल गंभीर स्थिति में)",
        dosage: "1 मिली प्रति लीटर पानी (200 मिली/एकड़)",
        preHarvestSafetyGap: "कटाई से कम से कम 30 दिन पहले रोकें।",
        safetyWarning:
          "मध्यम अवस्था में ज़रूरी नहीं। यदि 20% से अधिक खेत पीला पड़े तो कृषि विज्ञान केंद्र की सलाह से दस्ताने व मास्क पहनकर छिड़कें।",
      },
      lowCostConventionalBackup:
        "यदि खेत के 20% से अधिक हिस्से में पीला पाउडर फैले तो कृषि विज्ञान केंद्र की सलाह से प्रोपिकोनाज़ोल (1 मिली/लीटर) का छिड़काव करें।",
      nutrientCorrection:
        "जनवरी में अधिक यूरिया न डालें; 15 किग्रा पोटाश या जीवामृत का उपयोग करें ताकि पत्तियों की सुरक्षा परत मज़बूत रहे।",
      irrigationGuidance:
        "घने कोहरे में सिंचाई 4–5 दिन टालें ताकि फसल में अतिरिक्त नमी न बढ़े; ऊपरी मिट्टी सूखने पर ही हल्की सिंचाई दें।",
      pruningAndSanitation:
        "सुबह गीली ओस में खेत में न घूमें ताकि कपड़ों से पीला पाउडर स्वस्थ हिस्से में न फैले; मेड़ के पेड़ों की अतिरिक्त छाया कम करें।",
      preventionSteps: [
        "रतुआ रोधी किस्में (एचडी-3086, डीबीडब्ल्यू-187, एचडी-3226) बोएं।",
        "जनवरी में अधिक यूरिया का प्रयोग न करें।",
        "कोहरे के दिनों में पेड़ों की छाया वाले किनारों की हर सप्ताह जाँच करें।",
      ],
      recoveryTimeline: "जैविक गंधक व छाछ के छिड़काव के 6–8 दिनों में पीला चूर्ण सूखने लगता है।",
      rescanAfterDays: 7,
      estimatedTotalCostInr: 300,
      voiceSummary:
        "गेहूँ की पत्ती में 95 प्रतिशत सटीकता के साथ पीला रतुआ रोग मिला है। दोपहर में पत्तियाँ सूखने पर खट्टी छाछ व हल्दी या जैविक गंधक का छिड़काव करें, कोहरे में सिंचाई रोकें और 7 दिन बाद दोबारा स्कैन करें।",
      sustainabilityImpact: {
        waterSavedLitersPerAcre: 2800,
        chemicalPesticideAvoidedGramsPerAcre: 420,
        estimatedYieldProtectedPercent: 26,
        estimatedIncomeProtectedInrPerAcre: 12400,
        co2eAvoidedKgPerAcre: 20,
      },
    },
    hinglish: {
      cropName: "Gehu (Wheat)",
      plantConfidencePercent: 98,
      plantPartShown: "Patta (Leaf)",
      conditionName: "Peela Ratua (Yellow Stripe Rust)",
      problemType: "Disease",
      scientificName: "Puccinia striiformis",
      isHealthy: false,
      isPhotoClear: true,
      imageQualityNote: "Patte ki dhaariyon par peela powder jaisa ratua saaf dikh raha hai.",
      photoTips: [],
      severity: "Moderate",
      confidencePercent: 95,
      alternatePossibilities: [
        {
          name: "Bhura Ratua (Brown Rust)",
          probabilityPercent: 14,
          note: "Isme seedhi dhaariyon ke bajay bikhre hue bhure-narangi bindu hote hain.",
        },
        {
          name: "Nitrogen Ki Kami",
          probabilityPercent: 7,
          note: "Isme patta halka peela padta hai, par ungli par peela powder nahi lagta.",
        },
      ],
      visualSymptoms: [
        "Gehu ke patte ki nason ke saath seedhi peeli-narangi powder jaisi dhaariyan.",
        "Ungli se chhoone par peela powder lag jata hai.",
        "Thande kohre (10–18°C) aur zyada os mein tezi se failta hai.",
      ],
      whyItHappened:
        "Ye Puccinia striiformis fungus sardi ki thandi hawa se aata hai. 10–18°C tapman, ghana kohra, zyada os aur pedon ki chhaon mein ye rog tezi se badhta hai.",
      spreadAndRisk:
        "Hawa ke saath peela powder kuch hi dinon mein poore khet mein fail jata hai. Dhyan na dene par dane sikud jate hain aur 20–35% fasal ghat sakti hai.",
      immediateAction:
        "Geeli os mein khet ke andar na ghoomein; dopahar mein pattiyan sookhne par khatti chhachh + haldi ya jaivik gandhak ka spray karein.",
      organicTreatments: [
        {
          name: "Khatti Chhachh + Haldi Spray",
          dosage: "100 ml khatti chhachh + 2 g haldi per liter pani",
          preparation:
            "1 acre ke liye 135 L pani mein 15 L chhani hui 5 din purani khatti chhachh aur 300 g haldi milakar spray karein.",
          frequency: "Har 8 din par (2 baar)",
          estimatedCostInr: 110,
        },
        {
          name: "Jaivik Gandhak (Sulfur) + Neem Oil",
          dosage: "2 g wettable sulfur + 2 ml Neem oil per liter pani",
          preparation:
            "150 L pani mein 300 g ghulansheel gandhak aur 300 ml Neem oil milakar shaant dopahar mein spray karein.",
          frequency: "12 din baad zaroorat ho toh doharayein",
          estimatedCostInr: 190,
        },
      ],
      chemicalOption: {
        needed: false,
        medicineName: "Propiconazole 25% EC (Sirf Severe Case Mein)",
        dosage: "1 ml per liter pani (200 ml/acre)",
        preHarvestSafetyGap: "Katai se kam se kam 30 din pehle rokein.",
        safetyWarning:
          "Madhyam case mein zaroori nahi hai. Sirf 20% se zyada khet peela pade toh KVK salah par gloves aur mask pehankar use karein.",
      },
      lowCostConventionalBackup:
        "Agar 20% se zyada khet mein peela powder faile toh KVK salah par Propiconazole 25% EC (1 ml/L) use karein.",
      nutrientCorrection:
        "January mein zyada urea na dalein; 15 kg potash ya Jeevamrit dein taki patton ki suraksha parat mazboot rahe.",
      irrigationGuidance:
        "Ghane kohre mein sinchai 4–5 din taalein taki nami na badhe; upari mitti sookhne par hi halki sinchai dein.",
      pruningAndSanitation:
        "Subah geeli os mein khet ke andar na jayein taki kapdon se peela powder swasth hisse mein na faile; medh ke pedon ki chhaon kam karein.",
      preventionSteps: [
        "Ratua rodhi kismein (HD-3086, DBW-187, HD-3226) boyein.",
        "January mein zyada urea ka upyog na karein.",
        "Kohre ke dinon mein pedon ki chhaon wale kinaron ki har hafte jaanch karein.",
      ],
      recoveryTimeline: "Jaivik gandhak aur chhachh spray ke 6–8 din mein peela powder sookhne lagta hai.",
      rescanAfterDays: 7,
      estimatedTotalCostInr: 300,
      voiceSummary:
        "Gehu ke patte mein 95 percent sure peela ratua rog mila hai. Dopahar mein pattiyan sookhne par khatti chhachh aur haldi ka spray karein, kohre mein sinchai rokein aur 7 din baad dobara scan karein.",
      sustainabilityImpact: {
        waterSavedLitersPerAcre: 2800,
        chemicalPesticideAvoidedGramsPerAcre: 420,
        estimatedYieldProtectedPercent: 26,
        estimatedIncomeProtectedInrPerAcre: 12400,
        co2eAvoidedKgPerAcre: 20,
      },
    },
  },

  "healthy-cotton": {
    en: {
      cropName: "Cotton",
      plantConfidencePercent: 98,
      plantPartShown: "Leaf",
      conditionName: "Healthy Cotton Leaf (No Disease)",
      problemType: "Healthy",
      scientificName: "Gossypium hirsutum",
      isHealthy: true,
      isPhotoClear: true,
      imageQualityNote: "Crisp daylight leaf photo with vibrant green veins and zero lesions.",
      photoTips: [],
      severity: "Healthy",
      confidencePercent: 97,
      alternatePossibilities: [],
      visualSymptoms: [
        "Uniform deep green chlorophyll color across leaf lobes.",
        "No whitefly honeydew, curling, bollworm holes, or fungal spots.",
        "Strong turgor indicating balanced root moisture and nutrition.",
      ],
      whyItHappened:
        "Balanced soil moisture, good airflow, and strong soil biology are keeping your cotton foliage healthy and disease-free.",
      spreadAndRisk:
        "No active infection or pest threat detected. Routine weekly scouting prevents sudden whitefly or bollworm build-up.",
      immediateAction:
        "No chemical spray is needed! Save input money and keep your crop protected using yellow sticky traps and Jeevamrit soil tonic.",
      organicTreatments: [
        {
          name: "Jeevamrit Soil Tonic (Preventive)",
          dosage: "200 L per acre with irrigation water",
          preparation:
            "Apply 48-hour fermented Jeevamrit along irrigation channels to boost soil earthworms, root strength, and natural pest resistance.",
          frequency: "Once every 21 days",
          estimatedCostInr: 120,
        },
        {
          name: "Yellow Sticky Traps (Pest Early Warning)",
          dosage: "8–10 sticky traps per acre",
          preparation:
            "Hang yellow sticky traps at canopy height to monitor whiteflies and aphids early without spraying pesticides.",
          frequency: "Replace every 30 days",
          estimatedCostInr: 180,
        },
      ],
      chemicalOption: {
        needed: false,
        medicineName: "None required",
        dosage: "Not applicable",
        preHarvestSafetyGap: "Not applicable",
        safetyWarning: "Avoid unnecessary chemical sprays so beneficial ladybird beetles survive.",
      },
      lowCostConventionalBackup:
        "No conventional chemical needed. Avoid unnecessary preventive chemical sprays so beneficial ladybird beetles survive.",
      nutrientCorrection:
        "Continue balanced organic compost + Jeevamrit every 21 days; avoid excessive nitrogen that attracts whiteflies.",
      irrigationGuidance:
        "Use alternate furrow or drip irrigation every 10–12 days; avoid waterlogging around cotton roots.",
      pruningAndSanitation:
        "Keep field borders weed-free to deny shelter to whiteflies and pink bollworm moths.",
      preventionSteps: [
        "Plant marigold or maize border rows to trap bollworms naturally.",
        "Check leaf undersides once a week for whitefly nymphs.",
        "Use straw mulch between cotton rows to conserve moisture.",
      ],
      recoveryTimeline: "Plant is already healthy — continue preventive care and scout weekly.",
      rescanAfterDays: 14,
      estimatedTotalCostInr: 300,
      voiceSummary:
        "Great news! Your cotton leaf is completely healthy with 97 percent confidence. Do not waste money on chemical sprays. Use Jeevamrit with irrigation and yellow sticky traps to keep pests away naturally.",
      sustainabilityImpact: {
        waterSavedLitersPerAcre: 3100,
        chemicalPesticideAvoidedGramsPerAcre: 540,
        estimatedYieldProtectedPercent: 10,
        estimatedIncomeProtectedInrPerAcre: 6500,
        co2eAvoidedKgPerAcre: 19,
      },
    },
    hi: {
      cropName: "कपास",
      plantConfidencePercent: 98,
      plantPartShown: "पत्ती",
      conditionName: "स्वस्थ कपास की पत्ती (कोई रोग नहीं)",
      problemType: "Healthy",
      scientificName: "Gossypium hirsutum",
      isHealthy: true,
      isPhotoClear: true,
      imageQualityNote: "दिन की रोशनी में साफ़ फोटो — पत्ती पूरी तरह हरी और रोगमुक्त है।",
      photoTips: [],
      severity: "Healthy",
      confidencePercent: 97,
      alternatePossibilities: [],
      visualSymptoms: [
        "पूरी पत्ती पर गहरा और समान हरा रंग है।",
        "सफ़ेद मक्खी, पत्ता मरोड़, सुंडी के छेद या किसी फफूंद के निशान नहीं हैं।",
        "पत्ती तंदुरुस्त है जो संतुलित नमी और पोषण दर्शाती है।",
      ],
      whyItHappened:
        "संतुलित मिट्टी की नमी, अच्छी धूप और स्वस्थ मिट्टी के कारण आपकी कपास की फसल पूरी तरह तंदुरुस्त है।",
      spreadAndRisk:
        "अभी कोई रोग या कीट खतरा नहीं है। हर सप्ताह पत्तियों के नीचे निगरानी करते रहें ताकि सफ़ेद मक्खी न बढ़े।",
      immediateAction:
        "किसी रासायनिक छिड़काव की ज़रूरत नहीं है! पैसे बचाएं और पीले चिपचिपे जाल व जीवामृत से फसल को सुरक्षित रखें।",
      organicTreatments: [
        {
          name: "जीवामृत मिट्टी टॉनिक (बचाव हेतु)",
          dosage: "200 लीटर प्रति एकड़ सिंचाई के पानी के साथ",
          preparation:
            "48 घंटे किण्वित जीवामृत को सिंचाई की नाली में चलाएं ताकि मिट्टी के केंचुए और पौधे की रोग प्रतिरोधक क्षमता बढ़े।",
          frequency: "हर 21 दिन पर एक बार",
          estimatedCostInr: 120,
        },
        {
          name: "पीले चिपचिपे ट्रैप (कीट निगरानी)",
          dosage: "8–10 ट्रैप प्रति एकड़",
          preparation:
            "सफ़ेद मक्खी और माहू की शुरुआती निगरानी के लिए फसल की ऊंचाई पर पीले चिपचिपे ट्रैप लगाएं।",
          frequency: "हर 30 दिन पर बदलें",
          estimatedCostInr: 180,
        },
      ],
      chemicalOption: {
        needed: false,
        medicineName: "कोई आवश्यकता नहीं",
        dosage: "लागू नहीं",
        preHarvestSafetyGap: "लागू नहीं",
        safetyWarning: "अनावश्यक रासायनिक छिड़काव न करें ताकि मित्र कीट बचे रहें।",
      },
      lowCostConventionalBackup:
        "किसी रासायनिक दवाई की आवश्यकता नहीं है। अनावश्यक छिड़काव न करें ताकि मित्र कीट (लेडीबर्ड) बचे रहें।",
      nutrientCorrection:
        "हर 21 दिन पर जीवामृत और जैविक खाद जारी रखें; अधिक यूरिया से बचें।",
      irrigationGuidance:
        "हर 10–12 दिन पर एक कतार छोड़कर या ड्रिप से सिंचाई करें; जड़ों में जलभराव न होने दें।",
      pruningAndSanitation:
        "खेत के किनारों से खरपतवार साफ़ रखें ताकि सफ़ेद मक्खी व गुलाबी सुंडी को आश्रय न मिले।",
      preventionSteps: [
        "खेत के किनारों पर गेंदा या मक्का की कतार लगाएं।",
        "हर सप्ताह पत्तियों के निचले हिस्से में सफ़ेद मक्खी की जाँच करें।",
        "कतारों के बीच पुआल की मल्चिंग कर नमी बचाएं।",
      ],
      recoveryTimeline: "पौधा पहले से स्वस्थ है — नियमित देखभाल जारी रखें।",
      rescanAfterDays: 14,
      estimatedTotalCostInr: 300,
      voiceSummary:
        "खुशखबरी! आपकी कपास की पत्ती 97 प्रतिशत सटीकता के साथ पूरी तरह स्वस्थ है। किसी रासायनिक छिड़काव पर पैसे खर्च न करें। केवल जीवामृत और पीले चिपचिपे ट्रैप से फसल को सुरक्षित रखें।",
      sustainabilityImpact: {
        waterSavedLitersPerAcre: 3100,
        chemicalPesticideAvoidedGramsPerAcre: 540,
        estimatedYieldProtectedPercent: 10,
        estimatedIncomeProtectedInrPerAcre: 6500,
        co2eAvoidedKgPerAcre: 19,
      },
    },
    hinglish: {
      cropName: "Kapas (Cotton)",
      plantConfidencePercent: 98,
      plantPartShown: "Patta (Leaf)",
      conditionName: "Swasth Kapas Patta (Koi Rog Nahi)",
      problemType: "Healthy",
      scientificName: "Gossypium hirsutum",
      isHealthy: true,
      isPhotoClear: true,
      imageQualityNote: "Daylight mein saaf photo — patta poori tarah hara aur rogmukt hai.",
      photoTips: [],
      severity: "Healthy",
      confidencePercent: 97,
      alternatePossibilities: [],
      visualSymptoms: [
        "Poore patte par gahra aur barabar hara rang hai.",
        "Safed makkhi, patta marod, sundi ke chhed ya fungus ke koi nishaan nahi hain.",
        "Patta tandurust hai jo sahi nami aur poshan dikhata hai.",
      ],
      whyItHappened:
        "Sahi nami, achhi dhoop aur swasth mitti ki wajah se aapki kapas ki fasal poori tarah tandurust hai.",
      spreadAndRisk:
        "Abhi koi rog ya keede ka khatra nahi hai. Har hafte patton ke neeche check karte rahein.",
      immediateAction:
        "Kisi chemical spray ki zaroorat nahi hai! Paisa bachayein aur peele sticky traps + Jeevamrit se fasal ko surakshit rakhein.",
      organicTreatments: [
        {
          name: "Jeevamrit Soil Tonic (Bachav Ke Liye)",
          dosage: "200 L per acre sinchai ke pani ke saath",
          preparation:
            "48 ghante taiyar Jeevamrit ko sinchai ki nali mein chalayein taki mitti ki taqat aur paudhe ki rog-pratirodhak kshamta badhe.",
          frequency: "Har 21 din par ek baar",
          estimatedCostInr: 120,
        },
        {
          name: "Yellow Sticky Traps (Keet Nigrani)",
          dosage: "8–10 traps per acre",
          preparation:
            "Safed makkhi aur mahoo ki shuruati nigrani ke liye fasal ki unchai par peele chipchipe trap lagayein.",
          frequency: "Har 30 din par badlein",
          estimatedCostInr: 180,
        },
      ],
      chemicalOption: {
        needed: false,
        medicineName: "Koi zaroorat nahi",
        dosage: "Laagu nahi",
        preHarvestSafetyGap: "Laagu nahi",
        safetyWarning: "Faltu chemical spray na karein taki mitra keet (ladybird) bache rahein.",
      },
      lowCostConventionalBackup:
        "Kisi chemical dawai ki zaroorat nahi hai. Faltu spray na karein taki mitra keet (ladybird) bache rahein.",
      nutrientCorrection:
        "Har 21 din par Jeevamrit aur jaivik khad jaari rakhein; zyada urea se bachein.",
      irrigationGuidance:
        "Har 10–12 din par ek katar chhodkar ya drip se sinchai karein; jadon mein jalbharav na hone dein.",
      pruningAndSanitation:
        "Khet ke kinaron se kharpatwar saaf rakhein taki safed makkhi ko jagah na mile.",
      preventionSteps: [
        "Khet ke kinaron par genda ya makka ki line lagayein.",
        "Har hafte patton ke neeche safed makkhi check karein.",
        "Katar ke beech pual ki mulching karke nami bachayein.",
      ],
      recoveryTimeline: "Paudha pehle se swasth hai — niyamit dekhbhal jaari rakhein.",
      rescanAfterDays: 14,
      estimatedTotalCostInr: 300,
      voiceSummary:
        "Badhai ho! Aapka kapas ka patta 97 percent sure poori tarah swasth hai. Kisi chemical spray par paisa kharch na karein. Sirf Jeevamrit aur peele sticky traps ka upyog karein.",
      sustainabilityImpact: {
        waterSavedLitersPerAcre: 3100,
        chemicalPesticideAvoidedGramsPerAcre: 540,
        estimatedYieldProtectedPercent: 10,
        estimatedIncomeProtectedInrPerAcre: 6500,
        co2eAvoidedKgPerAcre: 19,
      },
    },
  },
};

/**
 * Picks the best matching offline sample diagnosis for graceful fallback if the API is temporarily busy.
 */
export function getFallbackDiagnosisForCrop(
  cropHint: string,
  language: SupportedLanguage
): { sampleId: string; diagnosis: CropDiagnosis } {
  const q = cropHint.trim().toLowerCase();
  if (q.includes("wheat") || q.includes("gehu") || q.includes("गेहूँ") || q.includes("गेहूं")) {
    return { sampleId: "wheat-rust", diagnosis: SAMPLE_OFFLINE_DIAGNOSES["wheat-rust"][language] };
  }
  if (
    q.includes("paddy") ||
    q.includes("rice") ||
    q.includes("dhaan") ||
    q.includes("dhan") ||
    q.includes("धान")
  ) {
    return { sampleId: "rice-blast", diagnosis: SAMPLE_OFFLINE_DIAGNOSES["rice-blast"][language] };
  }
  if (q.includes("cotton") || q.includes("kapas") || q.includes("कपास")) {
    return {
      sampleId: "healthy-cotton",
      diagnosis: SAMPLE_OFFLINE_DIAGNOSES["healthy-cotton"][language],
    };
  }
  return {
    sampleId: "tomato-blight",
    diagnosis: SAMPLE_OFFLINE_DIAGNOSES["tomato-blight"][language],
  };
}

// Deterministic realistic baseline MSP/wholesale price bands (INR/quintal) by crop key for offline / state-level fallback
const CROP_BASE_PRICES: Record<string, [number, number, number]> = {
  paddy: [2180, 2450, 2310],
  wheat: [2320, 2580, 2450],
  maize: [2040, 2320, 2180],
  potato: [1150, 1520, 1340],
  onion: [1700, 2300, 2010],
  tomato: [1350, 1980, 1660],
  cotton: [6800, 7650, 7220],
  sugarcane: [340, 395, 365],
  mustard: [5450, 5980, 5710],
  gram: [5480, 6100, 5790],
  soybean: [4450, 4950, 4710],
  groundnut: [6100, 6850, 6480],
  bajra: [2350, 2680, 2520],
  jowar: [3150, 3580, 3360],
  tur: [7400, 8350, 7880],
  apple: [6500, 9200, 7800],
  tea: [16500, 21500, 18900],
  coffee: [18000, 22500, 20200],
  coconut: [2900, 3450, 3180],
  banana: [1550, 2150, 1840],
  turmeric: [12800, 15200, 14000],
  ginger: [6200, 8100, 7150],
  chilli: [13500, 16800, 15100],
  jute: [5150, 5650, 5400],
  cumin: [22500, 26800, 24600],
  rubber: [16800, 18900, 17850],
  cardamom: [145000, 178000, 162000],
  pepper: [58000, 65000, 61500],
  saffron: [220000, 265000, 242000],
  rajma: [9200, 11400, 10300],
  cashew: [9800, 12200, 11000],
  mango: [3800, 5600, 4700],
  grapes: [4200, 6400, 5300],
  barley: [1950, 2260, 2110],
  ragi: [3850, 4350, 4100],
  pineapple: [2400, 3300, 2850],
  orange: [3200, 4600, 3900],
  peas: [2800, 4100, 3450],
  vegetables: [1600, 2400, 2000],
};

export function buildStateFallbackMandi(
  loc: FarmLocation,
  lang: SupportedLanguage
): MandiBhavData {
  const state = findStateByCode(loc.stateCode);
  const stateDisplay = getStateDisplayName(loc.stateCode, lang);
  const locDisplay = getLocationLabel(loc, lang);

  const mandiSuffix =
    lang === "hi"
      ? `${stateDisplay} राज्य मंडी औसत`
      : lang === "hinglish"
        ? `${stateDisplay} State Mandi Average`
        : `${stateDisplay} State Benchmark`;

  const varietyLabel =
    lang === "hi" ? "स्थानीय / मानक" : lang === "hinglish" ? "Desi / Standard" : "Local / FAQ";

  const entries = state.regionalCrops.map((cropKey, i) => {
    const [minPrice, maxPrice, modalPrice] = CROP_BASE_PRICES[cropKey] ?? [2000, 2500, 2250];
    const trend: "Up" | "Steady" | "Down" =
      i % 3 === 0 ? "Up" : i % 3 === 1 ? "Steady" : "Down";
    return {
      crop: CROP_LABELS[cropKey]?.[lang] ?? cropKey,
      variety: varietyLabel,
      mandi: mandiSuffix,
      minPrice,
      maxPrice,
      modalPrice,
      trend,
    };
  });

  const marketTip =
    lang === "hi"
      ? `${stateDisplay} के किसानों के लिए: उपज की अच्छी ग्रेडिंग करके सुबह 9 बजे से पहले मंडी ले जाने पर बेहतर दाम मिलता है।`
      : lang === "hinglish"
        ? `${stateDisplay} ke kisanon ke liye: fasal ko achhe se sukhakar subah 9 baje se pehle mandi le jaane par behtar bhav milta hai.`
        : `Tip for ${stateDisplay} farmers: clean grading and arriving at the APMC yard before 9 AM helps secure top auction bids.`;

  return {
    location: locDisplay,
    stateName: stateDisplay,
    isStateFallback: true,
    updatedAt: new Date().toISOString(),
    marketTip,
    entries,
  };
}
