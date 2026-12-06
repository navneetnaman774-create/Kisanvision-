import type {
  FarmSeason,
  InsectVerdict,
  KharchCategory,
  SoilRating,
  SupportedLanguage,
  WaterAvailability,
} from "../types/kisan";

export interface FeatureTranslationKeys {
  // New Sidebar Nav Labels
  navFasal: string;
  navKeet: string;
  navSoil: string;
  navKharch: string;

  // Shared across new features
  aiSafetyNote: string;
  replayAudioBtn: string;
  listenResultBtn: string;
  soilProfileActiveBadge: string;

  // 1. Fasal Salah (Crop Recommendation)
  fasalHeading: string;
  fasalSubtitle: string;
  seasonLabel: string;
  seasonAutoNote: string;
  seasonKharif: string;
  seasonRabi: string;
  seasonZaid: string;
  waterLabel: string;
  waterRainFed: string;
  waterTubeWell: string;
  waterCanal: string;
  getFasalSalahBtn: string;
  loadingFasalBtn: string;
  fasalTopCropsTitle: string;
  fasalComparisonTitle: string;
  fasalChartTitle: string;
  fasalChartSubtitle: string;
  colExpectedYield: string;
  colApproxCost: string;
  colExpectedIncome: string;
  colNetProfit: string;
  colSowingHarvest: string;
  colRiskLevel: string;
  whyThisCropLabel: string;
  sowingLabel: string;
  harvestLabel: string;
  totalForFarmPrefix: string;
  perAcreLabel: string;
  fasalOfflineFallbackNote: string;
  fasalQueuedNote: string;

  // 2. Keet (Insect) Pehchan
  keetHeading: string;
  keetSubtitle: string;
  keetDemoTitle: string;
  keetDemoLadybird: string;
  keetDemoAphid: string;
  keetDemoArmyworm: string;
  keetUploadTitle: string;
  keetDropzoneTitle: string;
  keetDropzoneHint: string;
  identifyInsectBtn: string;
  identifyingInsectBtn: string;
  verdictBeneficialTitle: string;
  verdictBeneficialDesc: string;
  verdictHarmfulTitle: string;
  verdictHarmfulDesc: string;
  verdictNeutralTitle: string;
  verdictNeutralDesc: string;
  cropsAttackedTitle: string;
  damageCausedTitle: string;
  lifeCycleTitle: string;
  organicPestControlTitle: string;
  keetChemicalWarningTitle: string;
  keetPreventionTitle: string;
  keetReadyTitle: string;
  keetReadyDesc: string;

  // 3. Soil Health Card Reader
  soilHeading: string;
  soilSubtitle: string;
  soilUploadCardTitle: string;
  soilTakeCardPhotoBtn: string;
  soilUploadCardBtn: string;
  soilExtractBtn: string;
  soilExtractingBtn: string;
  soilManualModeBtn: string;
  soilTableTitle: string;
  soilTableSubtitle: string;
  colSoilParam: string;
  colSoilValue: string;
  colSoilIdeal: string;
  colSoilRating: string;
  ratingLow: string;
  ratingMedium: string;
  ratingHigh: string;
  saveSoilProfileBtn: string;
  soilProfileSavedToast: string;
  selectCropForSoilLabel: string;
  generateSoilPlanBtn: string;
  generatingSoilPlanBtn: string;
  soilDeficienciesTitle: string;
  soilFertilizerPlanTitle: string;
  colFertilizer: string;
  colQtyPerAcre: string;
  colTiming: string;
  soilOrganicAltTitle: string;
  soilOcrUnclearNote: string;
  soilSampleCardBtn: string;

  // 4. Kharch-Munafa Tracker
  kharchHeading: string;
  kharchSubtitle: string;
  kharchAddTitle: string;
  kharchVoiceBtn: string;
  kharchVoiceStopBtn: string;
  kharchVoiceHint: string;
  kharchVoiceParsedToast: string;
  kharchCategoryLabel: string;
  kharchDateLabel: string;
  kharchCropLabel: string;
  kharchAmountLabel: string;
  kharchNoteLabel: string;
  kharchNotePlaceholder: string;
  kharchAddEntryBtn: string;
  kharchTotalExpense: string;
  kharchTotalIncome: string;
  kharchNetProfit: string;
  kharchNetLoss: string;
  kharchCostPerAcre: string;
  kharchPieTitle: string;
  kharchPieSubtitle: string;
  kharchMonthlyTitle: string;
  kharchMonthlySubtitle: string;
  kharchFilterCrop: string;
  kharchFilterSeason: string;
  kharchAllCrops: string;
  kharchAllSeasons: string;
  kharchEntriesTitle: string;
  kharchEmptyTitle: string;
  kharchEmptyDesc: string;
  kharchSeed: string;
  kharchFertilizer: string;
  kharchPesticide: string;
  kharchLabour: string;
  kharchIrrigation: string;
  kharchMachinery: string;
  kharchTransport: string;
  kharchOther: string;
  kharchSaleIncome: string;
  kharchLinkedImpactTitle: string;
  kharchLinkedImpactDesc: string;
  openKharchTrackerBtn: string;
  kharchCsvHeaders: string[];

  // Offline Queue Sync
  offlineQueuePendingPrefix: string;
  offlineQueueSyncedToast: string;
}

export const FEATURE_TRANSLATIONS: Record<
  SupportedLanguage,
  FeatureTranslationKeys
> = {
  en: {
    navFasal: "Crop Advisor",
    navKeet: "Insect ID",
    navSoil: "Soil Card",
    navKharch: "Expense & Profit",

    aiSafetyNote:
      "This is AI advice. In serious cases, please confirm with your nearest KVK or agriculture expert (1800-180-1551).",
    replayAudioBtn: "Replay",
    listenResultBtn: "Listen",
    soilProfileActiveBadge: "Soil Card linked",

    fasalHeading: "Fasal Salah — Smart Crop Recommendation",
    fasalSubtitle:
      "Top 3 profitable crops matched to your location, soil, season, water source, and farm size.",
    seasonLabel: "Season",
    seasonAutoNote: "Auto-detected from today's date",
    seasonKharif: "Kharif (Monsoon)",
    seasonRabi: "Rabi (Winter)",
    seasonZaid: "Zaid (Summer)",
    waterLabel: "Water Availability",
    waterRainFed: "Rain-fed",
    waterTubeWell: "Tube-well",
    waterCanal: "Canal",
    getFasalSalahBtn: "Get Crop Plan",
    loadingFasalBtn: "Finding Best Crops...",
    fasalTopCropsTitle: "Top 3 Recommended Crops",
    fasalComparisonTitle: "Side-by-Side Crop Comparison (Per Acre)",
    fasalChartTitle: "Expected Profit Comparison (₹ / Acre)",
    fasalChartSubtitle: "Estimated cost vs. expected net profit per acre",
    colExpectedYield: "Expected Yield",
    colApproxCost: "Approx Cost",
    colExpectedIncome: "Expected Income",
    colNetProfit: "Net Profit",
    colSowingHarvest: "Sowing & Harvest",
    colRiskLevel: "Risk",
    whyThisCropLabel: "Why this crop",
    sowingLabel: "Sowing",
    harvestLabel: "Harvest",
    totalForFarmPrefix: "Est. Profit for",
    perAcreLabel: "per acre",
    fasalOfflineFallbackNote:
      "Showing regional offline crop recommendation — works without internet.",
    fasalQueuedNote:
      "Offline: live AI refresh queued and will sync automatically when online.",

    keetHeading: "Keet Pehchan — Insect & Pest Identifier",
    keetSubtitle:
      "Take or upload an insect photo to know if it is harmful or a friend insect, plus safe organic control.",
    keetDemoTitle: "Instant Offline Examples",
    keetDemoLadybird: "Ladybird (Friend)",
    keetDemoAphid: "Aphids (Harmful)",
    keetDemoArmyworm: "Fall Armyworm (Harmful)",
    keetUploadTitle: "Insect / Pest Photo",
    keetDropzoneTitle: "Take a clear close-up of the insect or damaged leaf",
    keetDropzoneHint: "Max 1024px auto-compressed · Daylight gives best accuracy",
    identifyInsectBtn: "Identify Insect",
    identifyingInsectBtn: "Identifying Insect...",
    verdictBeneficialTitle: "Helpful / Friend Insect — DO NOT SPRAY!",
    verdictBeneficialDesc:
      "This insect protects your crop by eating harmful pests naturally. Avoid spraying pesticides.",
    verdictHarmfulTitle: "Harmful Crop Pest Detected",
    verdictHarmfulDesc:
      "Start with organic traps and neem spray first. Use chemical spray only if attack is severe.",
    verdictNeutralTitle: "Low-Risk / Visitor Insect",
    verdictNeutralDesc:
      "Usually harmless to crops. Monitor your field before taking any spray action.",
    cropsAttackedTitle: "Crops Affected / Protected",
    damageCausedTitle: "Damage Caused",
    lifeCycleTitle: "Short Life Cycle",
    organicPestControlTitle: "Organic Control (First Priority)",
    keetChemicalWarningTitle: "Chemical Option (ONLY if Severe)",
    keetPreventionTitle: "Prevention Tips",
    keetReadyTitle: "Snap an Insect or Try an Instant Example",
    keetReadyDesc:
      "Upload any insect photo or tap Ladybird / Aphids / Armyworm above to see whether to protect or control it.",

    soilHeading: "Soil Health Card Reader",
    soilSubtitle:
      "Scan your Soil Health Card or enter N, P, K & pH values manually for a crop-specific fertilizer plan.",
    soilUploadCardTitle: "Scan Soil Health Card (OCR)",
    soilTakeCardPhotoBtn: "Take Card Photo",
    soilUploadCardBtn: "Upload Card",
    soilExtractBtn: "Read Values from Card",
    soilExtractingBtn: "Reading Card...",
    soilManualModeBtn: "Load Sample Values",
    soilTableTitle: "Soil Nutrient Values (Editable)",
    soilTableSubtitle:
      "Fix any OCR number or type your soil test readings directly. Ratings update automatically.",
    colSoilParam: "Parameter",
    colSoilValue: "Your Reading",
    colSoilIdeal: "Ideal Range",
    colSoilRating: "Status",
    ratingLow: "Low",
    ratingMedium: "Medium",
    ratingHigh: "High",
    saveSoilProfileBtn: "Save Soil Profile (Use App-Wide)",
    soilProfileSavedToast:
      "Soil profile saved! Crop Doctor, Climate, Fasal Salah & Advisor will now use it automatically.",
    selectCropForSoilLabel: "Target Crop for Fertilizer Plan",
    generateSoilPlanBtn: "Get Fertilizer & Organic Plan",
    generatingSoilPlanBtn: "Preparing Fertilizer Plan...",
    soilDeficienciesTitle: "What Your Soil Is Lacking",
    soilFertilizerPlanTitle: "Crop-Specific Fertilizer Schedule (Per Acre)",
    colFertilizer: "Fertilizer / Input",
    colQtyPerAcre: "Quantity / Acre",
    colTiming: "Application Timing",
    soilOrganicAltTitle: "Organic Soil Builders",
    soilOcrUnclearNote:
      "Card photo was unclear. Please take a sharper photo in daylight or edit values manually below.",
    soilSampleCardBtn: "Load Sample Card",

    kharchHeading: "Kharch-Munafa — Expense & Profit Tracker",
    kharchSubtitle:
      "Track every rupee spent and earned by voice or tap. Export CSV/PDF anytime, even offline.",
    kharchAddTitle: "Add Expense or Crop Sale",
    kharchVoiceBtn: "Speak Entry (Mic)",
    kharchVoiceStopBtn: "Stop Listening",
    kharchVoiceHint: 'Example: "Aaj 2000 rupaye khaad me lage" or "Sold wheat for 42000"',
    kharchVoiceParsedToast: "Filled from voice! Check details and tap Save.",
    kharchCategoryLabel: "Category",
    kharchDateLabel: "Date",
    kharchCropLabel: "Crop",
    kharchAmountLabel: "Amount (₹)",
    kharchNoteLabel: "Note",
    kharchNotePlaceholder: "e.g. 2 bags DAP + urea or Mandi sale",
    kharchAddEntryBtn: "Save Entry",
    kharchTotalExpense: "Total Expense",
    kharchTotalIncome: "Total Income",
    kharchNetProfit: "Net Profit",
    kharchNetLoss: "Net Loss",
    kharchCostPerAcre: "Cost per Acre",
    kharchPieTitle: "Expenses by Category",
    kharchPieSubtitle: "Where your farming money is going",
    kharchMonthlyTitle: "Monthly Expense vs. Income",
    kharchMonthlySubtitle: "Compare monthly spending against crop sales",
    kharchFilterCrop: "Filter Crop",
    kharchFilterSeason: "Filter Season",
    kharchAllCrops: "All Crops",
    kharchAllSeasons: "All Seasons",
    kharchEntriesTitle: "Saved Ledger Entries",
    kharchEmptyTitle: "No entries logged yet",
    kharchEmptyDesc:
      "Tap the Mic button or fill the form above to track seeds, fertilizer, labour, and crop sales.",
    kharchSeed: "Seed",
    kharchFertilizer: "Fertilizer",
    kharchPesticide: "Pesticide / Spray",
    kharchLabour: "Labour",
    kharchIrrigation: "Irrigation",
    kharchMachinery: "Machinery / Tractor",
    kharchTransport: "Transport",
    kharchOther: "Other",
    kharchSaleIncome: "Crop Sale Income",
    kharchLinkedImpactTitle: "Farm Ledger (Kharch-Munafa Summary)",
    kharchLinkedImpactDesc:
      "Live totals linked from your Kharch-Munafa Expense & Profit Tracker.",
    openKharchTrackerBtn: "Open Expense Tracker",
    kharchCsvHeaders: ["Date", "Type", "Category", "Crop", "Season", "Amount (INR)", "Note"],

    offlineQueuePendingPrefix: "Pending sync:",
    offlineQueueSyncedToast: "Back online — queued updates synced automatically!",
  },

  hi: {
    navFasal: "फसल सलाह",
    navKeet: "कीट पहचान",
    navSoil: "मृदा कार्ड",
    navKharch: "खर्च-मुनाफा",

    aiSafetyNote:
      "यह एआई सलाह हो सकती है, गंभीर मामले में कृषि विज्ञान केंद्र या कृषि विशेषज्ञ (1800-180-1551) से पुष्टि ज़रूर करें।",
    replayAudioBtn: "फिर सुनें",
    listenResultBtn: "सुनें",
    soilProfileActiveBadge: "मृदा कार्ड जुड़ा है",

    fasalHeading: "फसल सलाह — स्मार्ट फसल सुझाव",
    fasalSubtitle:
      "आपके क्षेत्र, मिट्टी, मौसम, पानी की सुविधा और खेत के आकार के अनुसार शीर्ष 3 लाभदायक फसलें।",
    seasonLabel: "मौसम (सीज़न)",
    seasonAutoNote: "आज की तारीख़ से स्वतः चुना गया",
    seasonKharif: "खरीफ (मानसून)",
    seasonRabi: "रबी (सर्दी)",
    seasonZaid: "ज़ायद (गर्मी)",
    waterLabel: "पानी की उपलब्धता",
    waterRainFed: "वर्षा आधारित",
    waterTubeWell: "ट्यूबवेल",
    waterCanal: "नहर",
    getFasalSalahBtn: "फसल सलाह पाएं",
    loadingFasalBtn: "सर्वोत्तम फसलें खोजी जा रही हैं...",
    fasalTopCropsTitle: "शीर्ष 3 सुझाई गई फसलें",
    fasalComparisonTitle: "फसलों की तुलना (प्रति एकड़)",
    fasalChartTitle: "अनुमानित मुनाफा तुलना (₹ / एकड़)",
    fasalChartSubtitle: "प्रति एकड़ अनुमानित लागत बनाम शुद्ध लाभ",
    colExpectedYield: "अनुमानित उपज",
    colApproxCost: "अनुमानित लागत",
    colExpectedIncome: "अनुमानित आय",
    colNetProfit: "शुद्ध मुनाफा",
    colSowingHarvest: "बुवाई और कटाई",
    colRiskLevel: "जोखिम",
    whyThisCropLabel: "यह फसल क्यों चुनें",
    sowingLabel: "बुवाई",
    harvestLabel: "कटाई",
    totalForFarmPrefix: "कुल अनुमानित लाभ",
    perAcreLabel: "प्रति एकड़",
    fasalOfflineFallbackNote:
      "आपके क्षेत्र के अनुसार ऑफ़लाइन फसल सुझाव दिखाया जा रहा है — बिना इंटरनेट के भी काम करता है।",
    fasalQueuedNote:
      "ऑफ़लाइन: लाइव एआई अपडेट कतार में है, इंटरनेट आते ही स्वतः सिंक होगा।",

    keetHeading: "कीट पहचान — मित्र या हानिकारक कीट",
    keetSubtitle:
      "कीट की फोटो लें या अपलोड करें — जानें कि यह मित्र कीट है या हानिकारक, और सुरक्षित जैविक उपाय।",
    keetDemoTitle: "तुरंत ऑफ़लाइन उदाहरण",
    keetDemoLadybird: "लेडीबर्ड (मित्र कीट)",
    keetDemoAphid: "माहू / चेपा (हानिकारक)",
    keetDemoArmyworm: "सैनिक कीट (हानिकारक)",
    keetUploadTitle: "कीट या नुकसान की फोटो",
    keetDropzoneTitle: "दिन की रोशनी में कीट या पत्ती की स्पष्ट नज़दीकी फोटो लें",
    keetDropzoneHint: "फोटो स्वतः हल्की हो जाती है · साफ रोशनी में बेहतर पहचान",
    identifyInsectBtn: "कीट पहचानें",
    identifyingInsectBtn: "कीट की पहचान हो रही है...",
    verdictBeneficialTitle: "मित्र कीट (लाभदायक) — छिड़काव न करें!",
    verdictBeneficialDesc:
      "यह कीट आपकी फसल के हानिकारक कीटों को खाकर प्राकृतिक रक्षा करता है। कोई दवा न छिड़कें।",
    verdictHarmfulTitle: "हानिकारक फसल कीट मिला",
    verdictHarmfulDesc:
      "पहले जैविक ट्रैप और नीम के तेल का उपयोग करें। रासायनिक दवा केवल गंभीर प्रकोप में ही डालें।",
    verdictNeutralTitle: "कम जोखिम / सामान्य कीट",
    verdictNeutralDesc:
      "आमतौर पर फसल को बड़ा नुकसान नहीं पहुँचाता। छिड़काव से पहले खेत की निगरानी करें।",
    cropsAttackedTitle: "प्रभावित या सुरक्षित फसलें",
    damageCausedTitle: "होने वाला नुकसान",
    lifeCycleTitle: "संक्षिप्त जीवन चक्र",
    organicPestControlTitle: "जैविक नियंत्रण (पहली प्राथमिकता)",
    keetChemicalWarningTitle: "रासायनिक विकल्प (केवल गंभीर स्थिति में)",
    keetPreventionTitle: "बचाव के उपाय",
    keetReadyTitle: "कीट की फोटो लें या तुरंत उदाहरण चुनें",
    keetReadyDesc:
      "किसी कीट की फोटो डालें या ऊपर दिए लेडीबर्ड, माहू या सैनिक कीट पर टैप करें।",

    soilHeading: "मृदा स्वास्थ्य कार्ड रीडर",
    soilSubtitle:
      "मृदा स्वास्थ्य कार्ड की फोटो स्कैन करें या मान स्वयं भरें और फसल के अनुसार खाद योजना पाएं।",
    soilUploadCardTitle: "मृदा स्वास्थ्य कार्ड स्कैन करें",
    soilTakeCardPhotoBtn: "कार्ड की फोटो लें",
    soilUploadCardBtn: "कार्ड अपलोड करें",
    soilExtractBtn: "कार्ड से मान पढ़ें",
    soilExtractingBtn: "कार्ड पढ़ा जा रहा है...",
    soilManualModeBtn: "नमूना मान भरें",
    soilTableTitle: "मिट्टी के पोषक तत्व (संपादन योग्य)",
    soilTableSubtitle:
      "यदि कोई मान गलत पढ़ा गया हो तो सुधारें या सीधे अपनी जाँच रिपोर्ट भरें। स्तर स्वतः दिखेगा।",
    colSoilParam: "पोषक तत्व",
    colSoilValue: "आपकी रिपोर्ट",
    colSoilIdeal: "आदर्श सीमा",
    colSoilRating: "स्थिति",
    ratingLow: "कम",
    ratingMedium: "मध्यम",
    ratingHigh: "अधिक",
    saveSoilProfileBtn: "मृदा प्रोफ़ाइल सहेजें (पूरे ऐप में उपयोग करें)",
    soilProfileSavedToast:
      "मृदा प्रोफ़ाइल सहेजी गई! अब फसल डॉक्टर, मौसम, फसल सलाह और आवाज़ सलाहकार इसका उपयोग करेंगे।",
    selectCropForSoilLabel: "खाद योजना के लिए फसल चुनें",
    generateSoilPlanBtn: "खाद और जैविक योजना बनाएं",
    generatingSoilPlanBtn: "खाद योजना तैयार हो रही है...",
    soilDeficienciesTitle: "मिट्टी में किस तत्व की कमी है",
    soilFertilizerPlanTitle: "फसल अनुसार खाद की मात्रा (प्रति एकड़)",
    colFertilizer: "खाद / पोषक तत्व",
    colQtyPerAcre: "मात्रा / एकड़",
    colTiming: "डालने का समय",
    soilOrganicAltTitle: "जैविक विकल्प और मिट्टी सुधार",
    soilOcrUnclearNote:
      "कार्ड की फोटो साफ नहीं थी। कृपया रोशनी में दोबारा फोटो लें या नीचे मान स्वयं भरें।",
    soilSampleCardBtn: "नमूना कार्ड लोड करें",

    kharchHeading: "खर्च-मुनाफा खाता (हिसाब ट्रैकर)",
    kharchSubtitle:
      "बोलकर या लिखकर हर खर्च और बिक्री दर्ज करें। ऑफ़लाइन भी सुरक्षित और रिपोर्ट डाउनलोड करें।",
    kharchAddTitle: "नया खर्च या फसल बिक्री जोड़ें",
    kharchVoiceBtn: "बोलकर दर्ज करें",
    kharchVoiceStopBtn: "सुनना बंद करें",
    kharchVoiceHint: 'उदाहरण: "आज 2000 रुपये खाद में लगे" या "42000 रुपये का गेहूँ बेचा"',
    kharchVoiceParsedToast: "आवाज़ से विवरण भर गया! जांच करें और सहेजें।",
    kharchCategoryLabel: "श्रेणी",
    kharchDateLabel: "तारीख़",
    kharchCropLabel: "फसल",
    kharchAmountLabel: "राशि (₹)",
    kharchNoteLabel: "विवरण",
    kharchNotePlaceholder: "जैसे: 2 बोरी डीएपी खाद या मंडी बिक्री",
    kharchAddEntryBtn: "खाते में जोड़ें",
    kharchTotalExpense: "कुल खर्च",
    kharchTotalIncome: "कुल आमदनी",
    kharchNetProfit: "शुद्ध मुनाफा",
    kharchNetLoss: "शुद्ध घाटा",
    kharchCostPerAcre: "प्रति एकड़ खर्च",
    kharchPieTitle: "श्रेणी के अनुसार खर्च",
    kharchPieSubtitle: "खेती का पैसा कहाँ खर्च हो रहा है",
    kharchMonthlyTitle: "मासिक खर्च बनाम आमदनी",
    kharchMonthlySubtitle: "हर महीने के खर्च और फसल बिक्री की तुलना",
    kharchFilterCrop: "फसल चुनें",
    kharchFilterSeason: "मौसम चुनें",
    kharchAllCrops: "सभी फसलें",
    kharchAllSeasons: "सभी मौसम",
    kharchEntriesTitle: "सहेजे गए लेन-देन",
    kharchEmptyTitle: "अभी कोई हिसाब दर्ज नहीं है",
    kharchEmptyDesc:
      "बीज, खाद, मज़दूरी या बिक्री जोड़ने के लिए ऊपर माइक दबाएं या फॉर्म भरें।",
    kharchSeed: "बीज",
    kharchFertilizer: "खाद",
    kharchPesticide: "दवा / छिड़काव",
    kharchLabour: "मज़दूरी",
    kharchIrrigation: "सिंचाई",
    kharchMachinery: "ट्रैक्टर / मशीन",
    kharchTransport: "भाड़ा / परिवहन",
    kharchOther: "अन्य खर्च",
    kharchSaleIncome: "फसल बिक्री (आमदनी)",
    kharchLinkedImpactTitle: "खेती हिसाब (खर्च-मुनाफा सारांश)",
    kharchLinkedImpactDesc:
      "आपके खर्च-मुनाफा खाते से जुड़ा हुआ कुल हिसाब।",
    openKharchTrackerBtn: "खर्च-मुनाफा खाता खोलें",
    kharchCsvHeaders: ["तारीख़", "प्रकार", "श्रेणी", "फसल", "मौसम", "राशि (₹)", "विवरण"],

    offlineQueuePendingPrefix: "सिंक बाकी:",
    offlineQueueSyncedToast: "इंटरनेट जुड़ गया — लंबित डेटा स्वतः सिंक हो गया!",
  },

  hinglish: {
    navFasal: "Fasal Salah",
    navKeet: "Keet Pehchan",
    navSoil: "Soil Card",
    navKharch: "Kharch-Munafa",

    aiSafetyNote:
      "AI salah ho sakta hai, serious case me KVK ya krishi visheshagya (1800-180-1551) se confirm karein.",
    replayAudioBtn: "Phir Suno",
    listenResultBtn: "Suno",
    soilProfileActiveBadge: "Soil Card juda hai",

    fasalHeading: "Fasal Salah — Best Crop Recommendation",
    fasalSubtitle:
      "Aapki location, mitti, season, pani ki suvidha aur khet ke hisaab se top 3 munafe wali fasalein.",
    seasonLabel: "Season (Mausam)",
    seasonAutoNote: "Aaj ki date se auto-select hua",
    seasonKharif: "Kharif (Monsoon)",
    seasonRabi: "Rabi (Sardi)",
    seasonZaid: "Zaid (Garmi)",
    waterLabel: "Pani Ki Suvidha",
    waterRainFed: "Rain-fed (Barish)",
    waterTubeWell: "Tube-well",
    waterCanal: "Nahar (Canal)",
    getFasalSalahBtn: "Fasal Salah Paayein",
    loadingFasalBtn: "Best Fasalein Khoj Rahe Hain...",
    fasalTopCropsTitle: "Top 3 Suggessted Fasalein",
    fasalComparisonTitle: "Fasalon Ki Tulna (Per Acre)",
    fasalChartTitle: "Anumanit Munafa Tulna (₹ / Acre)",
    fasalChartSubtitle: "Har acre anumanit kharch banaam shuddh munafa",
    colExpectedYield: "Anumanit Upaj",
    colApproxCost: "Anumanit Kharch",
    colExpectedIncome: "Anumanit Kamai",
    colNetProfit: "Shuddh Munafa",
    colSowingHarvest: "Buvai & Katai",
    colRiskLevel: "Risk",
    whyThisCropLabel: "Ye fasal kyon chunein",
    sowingLabel: "Buvai",
    harvestLabel: "Katai",
    totalForFarmPrefix: "Kul Anumanit Munafa",
    perAcreLabel: "per acre",
    fasalOfflineFallbackNote:
      "Aapke kshetra ke hisaab se offline fasal salah dikhayi ja rahi hai — bina internet bhi chalta hai.",
    fasalQueuedNote:
      "Offline: live AI update queue mein save ho gaya, internet aate hi auto-sync hoga.",

    keetHeading: "Keet Pehchan — Mitra ya Nuksandayak Keeda",
    keetSubtitle:
      "Keede ki photo kheencho ya upload karo — jaano ye dost keet hai ya dushman, aur safe organic upay.",
    keetDemoTitle: "Instant Offline Examples",
    keetDemoLadybird: "Ladybird (Mitra Keet)",
    keetDemoAphid: "Mahoo / Aphids (Harmful)",
    keetDemoArmyworm: "Fall Armyworm (Harmful)",
    keetUploadTitle: "Keede ya Nuksan Ki Photo",
    keetDropzoneTitle: "Din ki roshni mein keede ya patte ki saaf paas se photo lein",
    keetDropzoneHint: "Max 1024px auto-compress · Saaf daylight mein best accuracy",
    identifyInsectBtn: "Keet Pehchanein",
    identifyingInsectBtn: "Keet Ki Pehchan Ho Rahi Hai...",
    verdictBeneficialTitle: "Mitra Keet (Faydemand) — SPRAY NA KAREIN!",
    verdictBeneficialDesc:
      "Ye dost keet aapki fasal ke nuksandayak keedon ko khata hai. Is par koi dawai na chhidkein.",
    verdictHarmfulTitle: "Nuksandayak Keet (Pest) Pehchana Gaya",
    verdictHarmfulDesc:
      "Pehle organic trap aur neem oil spray karein. Chemical dawai sirf gambhir hamle mein hi dalein.",
    verdictNeutralTitle: "Kam Khatra / Samanya Keeda",
    verdictNeutralDesc:
      "Aam taur par fasal ko bada nuksan nahi karta. Spray karne se pehle khet par nazar rakhein.",
    cropsAttackedTitle: "Prabhavit / Surakshit Fasalein",
    damageCausedTitle: "Kya Nuksan Karta Hai",
    lifeCycleTitle: "Chhota Jeevan Chakra (Life Cycle)",
    organicPestControlTitle: "Organic Upay (Sabse Pehle)",
    keetChemicalWarningTitle: "Chemical Option (SIRF Gambhir Case Mein)",
    keetPreventionTitle: "Bachav Ke Upay",
    keetReadyTitle: "Keede Ki Photo Lein Ya Instant Example Dekhein",
    keetReadyDesc:
      "Kisi bhi keede ki photo upload karein ya upar Ladybird, Mahoo ya Armyworm par tap karein.",

    soilHeading: "Soil Health Card Reader",
    soilSubtitle:
      "Apna Soil Health Card scan karein ya N, P, K, pH khud bharein aur fasal ke hisaab se khad plan paayein.",
    soilUploadCardTitle: "Soil Health Card Scan Karein (OCR)",
    soilTakeCardPhotoBtn: "Card Photo Lein",
    soilUploadCardBtn: "Card Upload Karein",
    soilExtractBtn: "Card Se Values Padhein",
    soilExtractingBtn: "Card Padha Ja Raha Hai...",
    soilManualModeBtn: "Sample Values Bharein",
    soilTableTitle: "Mitti Ke Poshak Tatva (Edit Kar Sakte Hain)",
    soilTableSubtitle:
      "Koi number galat aaya ho toh sudharein ya bina card ke apni report seedhe type karein.",
    colSoilParam: "Tatva (Parameter)",
    colSoilValue: "Aapki Reading",
    colSoilIdeal: "Sahi Sima",
    colSoilRating: "Stithi",
    ratingLow: "Kam (Low)",
    ratingMedium: "Madhyam (Medium)",
    ratingHigh: "Zyada (High)",
    saveSoilProfileBtn: "Soil Profile Save Karein (Poore App Mein Use Ho)",
    soilProfileSavedToast:
      "Soil profile save ho gayi! Ab Fasal Doctor, Mausam, Fasal Salah aur Voice Advisor iska use karenge.",
    selectCropForSoilLabel: "Khad Plan Ke Liye Fasal Chunein",
    generateSoilPlanBtn: "Khad & Organic Plan Banayein",
    generatingSoilPlanBtn: "Khad Plan Ban Raha Hai...",
    soilDeficienciesTitle: "Mitti Mein Kya Kami Hai",
    soilFertilizerPlanTitle: "Fasal Ke Hisaab Se Khad Matra (Per Acre)",
    colFertilizer: "Khad / Poshak Tatva",
    colQtyPerAcre: "Matra / Acre",
    colTiming: "Kab Dalein",
    soilOrganicAltTitle: "Organic Vikalp (Jeevamrit, Compost, Hari Khad)",
    soilOcrUnclearNote:
      "Card ki photo saaf nahi thi. Roshni mein dobara photo lein ya neeche values khud bhar dein.",
    soilSampleCardBtn: "Sample Card Load Karein",

    kharchHeading: "Kharch-Munafa Tracker (Kheti Hisab)",
    kharchSubtitle:
      "Bolkar ya likhkar har kharch aur bikri note karein. Offline bhi chalta hai aur CSV/PDF export karein.",
    kharchAddTitle: "Naya Kharch ya Fasal Bikri Jodein",
    kharchVoiceBtn: "Bolkar Jodein (Mic)",
    kharchVoiceStopBtn: "Sunna Rokein",
    kharchVoiceHint: 'Example: "Aaj 2000 rupaye khaad me lage" ya "42000 ka gehu becha"',
    kharchVoiceParsedToast: "Awaaz se form bhar gaya! Check karke Save dabayein.",
    kharchCategoryLabel: "Category",
    kharchDateLabel: "Dinank (Date)",
    kharchCropLabel: "Fasal",
    kharchAmountLabel: "Rakam (₹)",
    kharchNoteLabel: "Note",
    kharchNotePlaceholder: "Jaise: 2 bori DAP khad ya mandi bikri",
    kharchAddEntryBtn: "Entry Save Karein",
    kharchTotalExpense: "Kul Kharch",
    kharchTotalIncome: "Kul Kamai",
    kharchNetProfit: "Shuddh Munafa",
    kharchNetLoss: "Nuksan (Loss)",
    kharchCostPerAcre: "Kharch / Acre",
    kharchPieTitle: "Category Ke Hisaab Se Kharch",
    kharchPieSubtitle: "Kheti ka paisa kahan kharch ho raha hai",
    kharchMonthlyTitle: "Mahine Ka Kharch vs Kamai",
    kharchMonthlySubtitle: "Har mahine ke kharch aur bikri ki tulna",
    kharchFilterCrop: "Fasal Filter",
    kharchFilterSeason: "Season Filter",
    kharchAllCrops: "Sabhi Fasalein",
    kharchAllSeasons: "Sabhi Season",
    kharchEntriesTitle: "Saved Hisab Entries",
    kharchEmptyTitle: "Abhi koi entry save nahi hai",
    kharchEmptyDesc:
      "Beej, khaad, mazdoori ya fasal bikri jodne ke liye Mic dabayein ya upar form bharein.",
    kharchSeed: "Beej (Seed)",
    kharchFertilizer: "Khaad (Fertilizer)",
    kharchPesticide: "Dawai / Spray",
    kharchLabour: "Mazdoori (Labour)",
    kharchIrrigation: "Sinchai (Irrigation)",
    kharchMachinery: "Tractor / Machine",
    kharchTransport: "Bhada / Transport",
    kharchOther: "Anya Kharch",
    kharchSaleIncome: "Fasal Bikri (Income)",
    kharchLinkedImpactTitle: "Kheti Hisab (Kharch-Munafa Summary)",
    kharchLinkedImpactDesc:
      "Aapke Kharch-Munafa tracker se juda live kharch aur munafa.",
    openKharchTrackerBtn: "Kharch-Munafa Kholein",
    kharchCsvHeaders: ["Dinank", "Type", "Category", "Fasal", "Season", "Rakam (INR)", "Note"],

    offlineQueuePendingPrefix: "Sync baaki:",
    offlineQueueSyncedToast: "Internet wapas aa gaya — pending updates auto-sync ho gaye!",
  },
};

export function translateSeason(season: FarmSeason, lang: SupportedLanguage): string {
  const f = FEATURE_TRANSLATIONS[lang];
  if (season === "Kharif") return f.seasonKharif;
  if (season === "Zaid") return f.seasonZaid;
  return f.seasonRabi;
}

export function translateWater(water: WaterAvailability, lang: SupportedLanguage): string {
  const f = FEATURE_TRANSLATIONS[lang];
  if (water === "rain-fed") return f.waterRainFed;
  if (water === "canal") return f.waterCanal;
  return f.waterTubeWell;
}

export function translateSoilRating(rating: SoilRating, lang: SupportedLanguage): string {
  const f = FEATURE_TRANSLATIONS[lang];
  if (rating === "Low") return f.ratingLow;
  if (rating === "High") return f.ratingHigh;
  return f.ratingMedium;
}

export function translateKharchCategory(
  cat: KharchCategory,
  lang: SupportedLanguage
): string {
  const f = FEATURE_TRANSLATIONS[lang];
  switch (cat) {
    case "seed":
      return f.kharchSeed;
    case "fertilizer":
      return f.kharchFertilizer;
    case "pesticide":
      return f.kharchPesticide;
    case "labour":
      return f.kharchLabour;
    case "irrigation":
      return f.kharchIrrigation;
    case "machinery":
      return f.kharchMachinery;
    case "transport":
      return f.kharchTransport;
    case "sale_income":
      return f.kharchSaleIncome;
    default:
      return f.kharchOther;
  }
}

export function translateInsectVerdict(
  verdict: InsectVerdict,
  lang: SupportedLanguage
): { title: string; desc: string } {
  const f = FEATURE_TRANSLATIONS[lang];
  if (verdict === "Beneficial") {
    return { title: f.verdictBeneficialTitle, desc: f.verdictBeneficialDesc };
  }
  if (verdict === "Neutral") {
    return { title: f.verdictNeutralTitle, desc: f.verdictNeutralDesc };
  }
  return { title: f.verdictHarmfulTitle, desc: f.verdictHarmfulDesc };
}
