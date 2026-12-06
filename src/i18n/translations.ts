import type { SupportedLanguage } from "../types/kisan";
import {
  FEATURE_TRANSLATIONS,
  type FeatureTranslationKeys,
} from "./featureTranslations";

export {
  translateSeason,
  translateWater,
  translateSoilRating,
  translateKharchCategory,
  translateInsectVerdict,
} from "./featureTranslations";

export interface TranslationDictionary extends FeatureTranslationKeys {
  // Brand & Nav
  brandName: string;
  navDoctor: string;
  navClimate: string;
  navMandi: string;
  navAdvisor: string;
  navGuide: string;
  navImpact: string;
  scanSingular: string;
  scanPlural: string;
  savedScansTooltip: string;
  toggleMenuLabel: string;
  collapseSidebarLabel: string;
  activeFarmRegion: string;
  changeLocation: string;
  helplineShort: string;
  offlineBanner: string;
  errorTitle: string;
  reloadWorkspace: string;

  // 3-Step First-Time Intro
  introKicker: string;
  introStep1Title: string;
  introStep1Desc: string;
  introStep2Title: string;
  introStep2Desc: string;
  introStep3Title: string;
  introStep3Desc: string;
  dismissIntroLabel: string;

  // All-India Location Selector
  locationModalTitle: string;
  locationModalSubtitle: string;
  stateLabel: string;
  districtLabel: string;
  statesGroupLabel: string;
  utsGroupLabel: string;
  searchVillageLabel: string;
  searchVillagePlaceholder: string;
  searchButton: string;
  useCurrentLocation: string;
  locatingGps: string;
  gpsUnsupported: string;
  gpsDenied: string;
  gpsSuccess: string;
  noSearchMatch: string;
  regionalCropsPrefix: string;
  applyLocation: string;
  closeLabel: string;
  ipLocationConfirmPrompt: string;
  ipLocationOutsideIndiaNote: string;
  confirmYesBtn: string;
  confirmChangeBtn: string;
  tryGpsAgainBtn: string;
  gpsSoftWarningTitle: string;
  gpsOfflineNotice: string;
  gpsHelpTitle: string;
  gpsHelpSteps: string[];
  searchingPlacesHint: string;

  // Crop Doctor
  doctorHeading: string;
  doctorSubtitle: string;
  quickDemoTitle: string;
  quickDemoHint: string;
  yourLeafPhotoTitle: string;
  resetLabel: string;
  takePhotoBtn: string;
  uploadBtn: string;
  dropzoneTitle: string;
  dropzoneHint: string;
  cropOptionalLabel: string;
  cropPlaceholder: string;
  farmSizeLabel: string;
  scanLeafBtn: string;
  analyzingBtn: string;
  offlineScanError: string;
  translatingReport: string;
  serverBusyFallback: string;
  tryAgainInPrefix: string;
  retryBtn: string;
  scanCooldownPrefix: string;
  cachedResultNote: string;
  offlineSampleNote: string;
  fallbackSavedNote: string;
  readyTitle: string;
  readyDesc: string;
  lastSavedScan: string;
  openSavedReport: string;
  helplineInfoBtn: string;
  blurryWarning: string;
  retakePhotoBtn: string;
  sureWord: string;
  listenBtn: string;
  stopAudioBtn: string;
  whatsappShareBtn: string;
  copyTextBtn: string;
  copiedBtn: string;
  helplineBtn: string;
  immediateStepTitle: string;
  moneySavedLabel: string;
  waterSavedLabel: string;
  chemicalsCutLabel: string;
  co2AvoidedLabel: string;
  organicTreatmentTitle: string;
  dosePrefix: string;
  perAcreSuffix: string;
  irrigationAdviceTitle: string;
  preventionTitle: string;
  savedOfflineNote: string;
  readyFollowupNote: string;
  askVoiceAdvisorBtn: string;
  emergencyKicker: string;
  kccAndKvkTitle: string;
  kccTitle: string;
  kccDesc: string;
  callKccBtn: string;
  nearestKvkPrefix: string;
  severityHealthy: string;
  severityLow: string;
  severityModerate: string;
  severityHigh: string;
  // Upgraded Any-Plant Crop Doctor
  anyPlantHint: string;
  multiPhotoHint: string;
  addAnotherPhotoBtn: string;
  photoCountPrefix: string;
  removePhotoLabel: string;
  plantIdentifiedLabel: string;
  plantPartLabel: string;
  correctPlantBtn: string;
  correctPlantPlaceholder: string;
  rescanWithPlantBtn: string;
  cancelLabel: string;
  problemTypeDisease: string;
  problemTypePest: string;
  problemTypeNutrient: string;
  problemTypeWater: string;
  problemTypeSunburn: string;
  problemTypeHealthy: string;
  problemTypeUnclear: string;
  alternatePossibilitiesTitle: string;
  symptomsSeenTitle: string;
  whyItHappenedTitle: string;
  spreadAndRiskTitle: string;
  howToFixTitle: string;
  chemicalOptionTitle: string;
  chemicalSevereBadge: string;
  preHarvestGapLabel: string;
  chemicalSafetyWarningLabel: string;
  nutrientAndIrrigationTitle: string;
  nutrientCorrectionLabel: string;
  pruningSanitationTitle: string;
  preventionNextSeasonTitle: string;
  recoveryAndRescanTitle: string;
  rescanReminderPrefix: string;
  rescanReminderSuffix: string;
  treatmentCostEstimateTitle: string;
  forYourFarmPrefix: string;
  whenToCallExpertTitle: string;
  healthyPlantTitle: string;
  healthyPlantDesc: string;
  photoTipsTitle: string;
  defaultPhotoTips: string[];
  safetyDisclaimerText: string;
  downloadReportPdfBtn: string;
  askMoreTitle: string;
  askMoreSubtitle: string;
  askMorePlaceholder: string;
  askMoreSendBtn: string;
  askMoreQuickPrompts: string[];
  liveContextSendingNote: string;
  // Field Log treatment & 7-day reminder
  colTreatmentStatus: string;
  treatmentDoneLabel: string;
  markTreatmentDone: string;
  rescanDueTag: string;
  rescanScheduledPrefix: string;
  primaryTreatmentLabel: string;

  // Climate & Irrigation
  climateHeading: string;
  climateSubtitle: string;
  updateWeatherBtn: string;
  forecastSafePrefix: string;
  forecastSafeBody: string;
  rainAlertTitle: string;
  rainAlertDetail: string;
  heatAlertTitle: string;
  heatAlertDetail: string;
  windAlertTitle: string;
  windAlertDetail: string;
  fungalAlertTitle: string;
  primaryCropLabel: string;
  soilProfileLabel: string;
  liveFieldWeather: string;
  diseaseRiskSuffix: string;
  listenWeatherBtn: string;
  stopWeatherBtn: string;
  temperatureLabel: string;
  humidityLabel: string;
  windLabel: string;
  waterSavedWeekLabel: string;
  irrigationTableTitle: string;
  colDay: string;
  colMinMax: string;
  colRain: string;
  colAction: string;
  colReason: string;
  actionSkip: string;
  actionDrip: string;
  actionNormal: string;
  actionMulch: string;
  offlineWeatherError: string;
  riskLow: string;
  riskModerate: string;
  riskHigh: string;
  savedDataBusyBannerPrefix: string;
  getAiTipsBtn: string;
  loadingAiTipsBtn: string;
  aiTipsSectionTitle: string;
  ruleBasedNote: string;
  tapUpdateWeatherTitle: string;
  tapUpdateWeatherDesc: string;
  voiceBusyFallback: string;
  advisorBusyFallback: string;
  cachedDataLabel: string;

  // Mandi Bhav
  mandiHeading: string;
  mandiSubtitlePrefix: string;
  lastUpdatedLabel: string;
  refreshRatesBtn: string;
  mandiTipPrefix: string;
  stateFallbackBanner: string;
  apmcRatesSuffix: string;
  searchCropMandiPlaceholder: string;
  colCrop: string;
  colMandi: string;
  colMinPrice: string;
  colMaxPrice: string;
  colModalPrice: string;
  colTrend: string;
  trendUp: string;
  trendDown: string;
  trendSteady: string;
  noCropMatched: string;
  offlineMandiNote: string;

  // Voice Advisor
  advisorHeading: string;
  advisorSubtitle: string;
  autoVoiceOn: string;
  autoVoiceOff: string;
  voiceLocaleHi: string;
  voiceLocaleEn: string;
  clearChatBtn: string;
  advisorEmptyTitle: string;
  farmerLabel: string;
  advisorBotLabel: string;
  listenReplyBtn: string;
  stopVoiceBtn: string;
  preparingReply: string;
  translatingReplies: string;
  micSpeakBtn: string;
  micStopAskBtn: string;
  micListeningBtn: string;
  advisorInputPlaceholder: string;
  sendBtn: string;
  offlineAdvisorError: string;
  micUnsupportedError: string;
  micShortError: string;
  micDeniedError: string;
  useLiveLocationShort: string;
  liveGpsTooltip: string;
  chooseManuallyBtn: string;
  liveWeatherBadgeLabel: string;
  advisorContextPrefix: string;
  listeningStatus: string;
  thinkingStatus: string;
  stopSpeakingBtn: string;
  replayLastBtn: string;
  voiceUnclearRetry: string;
  cachedAnswerNote: string;
  offlineFallbackNote: string;
  clearChatTooltip: string;
  micBtnTooltip: string;
  sendBtnTooltip: string;
  speechFallbackInputHint: string;
  samplePrompts: string[];

  // Kheti Guide
  guideHeading: string;
  guideSubtitle: string;
  tabCalendar: string;
  tabYojana: string;
  tabOrganic: string;
  calendarTitle: string;
  calendarSubtitle: string;
  paddyToggle: string;
  wheatToggle: string;
  organicInputPrefix: string;
  waterNeedLabel: string;
  whoCanApplyLabel: string;
  documentsLabel: string;
  listenSchemeBtn: string;
  jeevamritTitle: string;
  jeevamritSubtitle: string;
  listenRecipeBtn: string;
  ingredientsTitle: string;
  preparationTitle: string;
  soilHealthTitle: string;

  // Field Log & Impact
  impactHeading: string;
  impactSubtitle: string;
  exportCsvBtn: string;
  exportPdfBtn: string;
  totalImpactTitle: string;
  acresLabel: string;
  chartMoneyTitle: string;
  chartMoneySubtitle: string;
  chartResourcesTitle: string;
  chartResourcesSubtitle: string;
  beforeAfterTitle: string;
  beforeAfterSubtitle: string;
  beforeScanLabel: string;
  afterScanLabel: string;
  beforeTag: string;
  afterTag: string;
  filterAll: string;
  filterSearchPlaceholder: string;
  emptyLogTitle: string;
  emptyLogDesc: string;
  firstScanBtn: string;
  noFilterMatch: string;
  colCropDiagnosis: string;
  colLocationDate: string;
  colSeverity: string;
  colRemove: string;
  pdfTitle: string;
  pdfGenerated: string;
  pdfTotalScans: string;
  pdfMonitoredArea: string;
  pdfScanHistory: string;
  csvHeaders: string[];
}

export const TRANSLATIONS: Record<SupportedLanguage, TranslationDictionary> = {
  en: {
    ...FEATURE_TRANSLATIONS.en,
    brandName: "KisanVision",
    navDoctor: "Crop Doctor",
    navClimate: "Climate & Alerts",
    navMandi: "Mandi Bhav",
    navAdvisor: "Voice Advisor",
    navGuide: "Kheti Guide",
    navImpact: "Field Log & Impact",
    scanSingular: "scan",
    scanPlural: "scans",
    savedScansTooltip: "saved field scans",
    toggleMenuLabel: "Toggle navigation menu",
    collapseSidebarLabel: "Collapse sidebar",
    activeFarmRegion: "Active Farm Region",
    changeLocation: "Change Location",
    helplineShort: "Helpline",
    offlineBanner: "Offline - saved data · Showing your saved scans, weather, mandi prices, and guides.",
    errorTitle: "KisanVision recovered from an error",
    reloadWorkspace: "Reload Workspace",

    introKicker: "How to Use · 3 Simple Steps",
    introStep1Title: "1. Take a Photo",
    introStep1Desc: "Capture a leaf photo or tap a sample",
    introStep2Title: "2. See Diagnosis",
    introStep2Desc: "Get disease, % confidence, and organic cure",
    introStep3Title: "3. Hear Treatment",
    introStep3Desc: "Listen in voice and share on WhatsApp",
    dismissIntroLabel: "Dismiss guide",

    locationModalTitle: "Select Your Farm Location (All India)",
    locationModalSubtitle: "Weather, irrigation, Mandi Bhav, and crop suggestions update automatically.",
    stateLabel: "State / Union Territory",
    districtLabel: "District",
    statesGroupLabel: "28 States",
    utsGroupLabel: "8 Union Territories",
    searchVillageLabel: "Search Village, Town, or District",
    searchVillagePlaceholder: "Type village, town, or district name...",
    searchButton: "Search",
    useCurrentLocation: "Use My Current Location (GPS)",
    locatingGps: "Finding your GPS location...",
    gpsUnsupported: "GPS location is not supported in this browser.",
    gpsDenied: "Location permission denied. Please choose your state and district manually.",
    gpsSuccess: "Location detected via GPS",
    noSearchMatch: "No matching place found in India.",
    regionalCropsPrefix: "Major crops in this state",
    applyLocation: "Save Location",
    closeLabel: "Close",
    ipLocationConfirmPrompt: "Approximate location found via network. Is this your location?",
    ipLocationOutsideIndiaNote: "Your network routed outside India — please pick your State & District or search your village below.",
    confirmYesBtn: "Yes, Use This",
    confirmChangeBtn: "Change",
    tryGpsAgainBtn: "Try Again",
    gpsSoftWarningTitle: "Browser GPS could not be accessed — you can still pick or search your location below.",
    gpsOfflineNotice: "You are offline — please pick your State and District from the dropdowns below.",
    gpsHelpTitle: "How to allow location in your browser:",
    gpsHelpSteps: [
      "Tap the lock or settings icon next to the website address bar at the top.",
      "Find 'Location' in Site Settings and change it to 'Allow'.",
      "Tap 'Try Again' below (preview windows may block GPS — use IP location or Search anytime).",
    ],
    searchingPlacesHint: "Searching places in India...",

    doctorHeading: "Organic Treatment Scanner",
    doctorSubtitle: "Tap a sample leaf or take a photo for instant diagnosis, organic treatment recipes, and savings.",
    quickDemoTitle: "Quick Demo — Tap a Sample Leaf",
    quickDemoHint: "Test instantly without uploading a photo",
    yourLeafPhotoTitle: "Your Crop Leaf Photo",
    resetLabel: "Reset",
    takePhotoBtn: "Take Photo",
    uploadBtn: "Upload",
    dropzoneTitle: "Take a clear close-up photo in natural daylight",
    dropzoneHint: "JPG, PNG, or phone camera",
    cropOptionalLabel: "Crop (Optional)",
    cropPlaceholder: "e.g. Paddy, Wheat, Apple...",
    farmSizeLabel: "Farm Size (Acres)",
    scanLeafBtn: "Scan Leaf",
    analyzingBtn: "Analyzing Leaf...",
    offlineScanError: "You are offline. Connect to scan a new leaf, or open a saved scan.",
    translatingReport: "Translating diagnosis...",
    serverBusyFallback: "Server is busy right now, please try again in 1 minute. Showing saved advice in the meantime.",
    tryAgainInPrefix: "Try again in",
    retryBtn: "Retry",
    scanCooldownPrefix: "Wait",
    cachedResultNote: "Loaded instantly from saved cache (no extra scan needed)",
    offlineSampleNote: "Instant offline demo result (works without internet)",
    fallbackSavedNote: "Showing saved fallback advice while server cools down",
    readyTitle: "Ready — Tap Any Sample Leaf Above",
    readyDesc: "Tap Tomato, Paddy Rice, Wheat, or Cotton above, or capture your own leaf photo to get diagnosis, confidence score, organic cure, voice playback, and WhatsApp share.",
    lastSavedScan: "Last Saved Scan",
    openSavedReport: "Open Saved Report",
    helplineInfoBtn: "Helpline Info",
    blurryWarning: "Photo is unclear or blurry. Please retake a sharper photo.",
    retakePhotoBtn: "Retake Photo",
    sureWord: "sure",
    listenBtn: "Listen",
    stopAudioBtn: "Stop Audio",
    whatsappShareBtn: "WhatsApp Share",
    copyTextBtn: "Copy Text",
    copiedBtn: "Copied",
    helplineBtn: "Helpline",
    immediateStepTitle: "Immediate Field Action",
    moneySavedLabel: "Money Saved",
    waterSavedLabel: "Water Saved",
    chemicalsCutLabel: "Chemicals Reduced",
    co2AvoidedLabel: "CO₂e Avoided",
    organicTreatmentTitle: "Organic Treatment Plan",
    dosePrefix: "Dose",
    perAcreSuffix: "/acre",
    irrigationAdviceTitle: "Irrigation Guidance",
    preventionTitle: "Prevention",
    savedOfflineNote: "Saved in Field Log (offline ready)",
    readyFollowupNote: "Ready for follow-up",
    askVoiceAdvisorBtn: "Ask Voice Advisor",
    emergencyKicker: "Emergency & Agronomy Support",
    kccAndKvkTitle: "Kisan Call Center & Nearest KVK",
    kccTitle: "Toll-Free Kisan Call Center (24x7)",
    kccDesc: "Free agricultural expert advice on crop diseases, seeds, and government schemes across India.",
    callKccBtn: "Call 1800-180-1551",
    nearestKvkPrefix: "Nearest KVK",
    severityHealthy: "Healthy",
    severityLow: "Mild",
    severityModerate: "Moderate",
    severityHigh: "Severe · Act Now",
    anyPlantHint: "Works for ANY plant — fruit trees (guava, mango, banana, papaya, lemon), vegetables, cereals, pulses, flowers & more.",
    multiPhotoHint: "Upload up to 3 photos (leaf + fruit + whole plant) for higher accuracy.",
    addAnotherPhotoBtn: "Add Photo",
    photoCountPrefix: "Photos",
    removePhotoLabel: "Remove photo",
    plantIdentifiedLabel: "Plant identified",
    plantPartLabel: "Part shown",
    correctPlantBtn: "Wrong plant? Correct it",
    correctPlantPlaceholder: "Type or pick plant (e.g. Guava, Mango, Brinjal...)",
    rescanWithPlantBtn: "Update & Re-scan",
    cancelLabel: "Cancel",
    problemTypeDisease: "Disease",
    problemTypePest: "Pest / Insect",
    problemTypeNutrient: "Nutrient Deficiency",
    problemTypeWater: "Water Stress",
    problemTypeSunburn: "Sunburn / Weather",
    problemTypeHealthy: "Healthy",
    problemTypeUnclear: "Unclear Photo",
    alternatePossibilitiesTitle: "Other Possible Causes",
    symptomsSeenTitle: "Symptoms Seen in Photo",
    whyItHappenedTitle: "Why It Happened",
    spreadAndRiskTitle: "How It Spreads & Risk If Ignored",
    howToFixTitle: "How to Fix (Step-by-Step)",
    chemicalOptionTitle: "Chemical Backup (Severe Cases Only)",
    chemicalSevereBadge: "Use only if severe",
    preHarvestGapLabel: "Wait before harvest",
    chemicalSafetyWarningLabel: "Safety Warning",
    nutrientAndIrrigationTitle: "Nutrient & Irrigation Correction",
    nutrientCorrectionLabel: "Soil & Nutrient Fix",
    pruningSanitationTitle: "Pruning & Field Sanitation",
    preventionNextSeasonTitle: "Prevention for Next Season",
    recoveryAndRescanTitle: "Recovery Time & Re-scan",
    rescanReminderPrefix: "Re-scan after",
    rescanReminderSuffix: "days to verify recovery",
    treatmentCostEstimateTitle: "Estimated Treatment Cost",
    forYourFarmPrefix: "For your",
    whenToCallExpertTitle: "When to Call an Expert",
    healthyPlantTitle: "Your Plant Looks Healthy!",
    healthyPlantDesc: "No disease or pest damage detected. Follow the care tips below to keep it thriving without wasting money on sprays.",
    photoTipsTitle: "Tips for a Clear Plant Photo",
    defaultPhotoTips: [
      "Click in bright natural daylight (avoid harsh shadows or flash glare).",
      "Hold camera 15–25 cm away and tap screen to focus on the affected leaf or fruit.",
      "Add a 2nd photo of the fruit, stem, or whole plant for better accuracy.",
    ],
    safetyDisclaimerText: "AI advisory only — for serious or spreading crop issues, please confirm with your nearest KVK or agricultural expert (1800-180-1551).",
    downloadReportPdfBtn: "Download PDF",
    askMoreTitle: "Ask More About This Problem",
    askMoreSubtitle: "Ask follow-up questions about dosage, spray timing, or safe mixing for this exact diagnosis.",
    askMorePlaceholder: "e.g. Can I mix Neem oil with Trichoderma? When to spray?",
    askMoreSendBtn: "Ask",
    askMoreQuickPrompts: [
      "What is the best time of day to spray this?",
      "Can I make this organic cure at home?",
      "Will it spread to nearby plants?",
    ],
    liveContextSendingNote: "Using live weather & soil context for",
    colTreatmentStatus: "Treatment & Re-scan",
    treatmentDoneLabel: "Treatment done",
    markTreatmentDone: "Mark done",
    rescanDueTag: "Re-scan due now",
    rescanScheduledPrefix: "Re-scan",
    primaryTreatmentLabel: "Treatment",

    climateHeading: "Weather Alerts & Smart Irrigation",
    climateSubtitle: "5-day live forecast, rain and heat warnings, and water-saving irrigation schedule.",
    updateWeatherBtn: "Update Weather",
    forecastSafePrefix: "5-Day Forecast Safe:",
    forecastSafeBody: "No heavy rain or extreme heatwave detected. Best organic spray window:",
    rainAlertTitle: "Rain Alert",
    rainAlertDetail: "Skip irrigation and avoid organic sprays before rainfall so spray is not washed off.",
    heatAlertTitle: "Extreme Heat Alert",
    heatAlertDetail: "High heat stress risk. Apply straw mulch around roots and irrigate lightly in the evening.",
    windAlertTitle: "High Wind Advisory",
    windAlertDetail: "Avoid foliar spraying during windy afternoons; spray only at calm sunrise hours.",
    fungalAlertTitle: "High Crop Disease Risk",
    primaryCropLabel: "Primary Crop",
    soilProfileLabel: "Soil Profile",
    liveFieldWeather: "Live Field Weather",
    diseaseRiskSuffix: "Disease Risk",
    listenWeatherBtn: "Listen to Weather",
    stopWeatherBtn: "Stop Audio",
    temperatureLabel: "Temperature",
    humidityLabel: "Humidity",
    windLabel: "Wind Speed",
    waterSavedWeekLabel: "Water Saved / Week",
    irrigationTableTitle: "5-Day Smart Irrigation Schedule",
    colDay: "Day",
    colMinMax: "Min / Max",
    colRain: "Rain",
    colAction: "Irrigation Action",
    colReason: "Reason",
    actionSkip: "Skip Irrigation",
    actionDrip: "Light Drip",
    actionNormal: "Normal Irrigation",
    actionMulch: "Mulch & Conserve",
    offlineWeatherError: "Offline and no saved weather data exists for this location yet.",
    riskLow: "Low",
    riskModerate: "Moderate",
    riskHigh: "High",
    savedDataBusyBannerPrefix: "Server is busy, showing saved data (last updated:",
    getAiTipsBtn: "Get AI Tips",
    loadingAiTipsBtn: "Getting AI Tips...",
    aiTipsSectionTitle: "Optional AI Agronomy Tips",
    ruleBasedNote: "Free live Open-Meteo weather + smart local irrigation rules",
    tapUpdateWeatherTitle: "Ready for live 5-day weather & irrigation plan",
    tapUpdateWeatherDesc: "Tap 'Update Weather' to fetch free live Open-Meteo forecast and build your water-saving schedule.",
    voiceBusyFallback: "Voice service is busy right now. Please try again in a moment.",
    advisorBusyFallback: "Server is busy right now. Your saved chat stays visible — please retry shortly.",
    cachedDataLabel: "Saved cache",

    mandiHeading: "Nearby Mandi Bhav",
    mandiSubtitlePrefix: "Wholesale crop prices (₹ per quintal / 100 kg)",
    lastUpdatedLabel: "Last updated",
    refreshRatesBtn: "Refresh Rates",
    mandiTipPrefix: "Market Tip",
    stateFallbackBanner: "District-level mandi data was unavailable; showing State-level benchmark prices for",
    apmcRatesSuffix: "APMC Wholesale Rates",
    searchCropMandiPlaceholder: "Search crop or mandi...",
    colCrop: "Crop",
    colMandi: "Mandi",
    colMinPrice: "Min ₹/qtl",
    colMaxPrice: "Max ₹/qtl",
    colModalPrice: "Modal ₹/qtl",
    colTrend: "Trend",
    trendUp: "Rising",
    trendDown: "Falling",
    trendSteady: "Steady",
    noCropMatched: "No crops matched your search.",
    offlineMandiNote: "Offline mode — showing saved mandi prices.",

    advisorHeading: "Kisan Voice Advisor",
    advisorSubtitle: "Speak or type farming questions and receive instant voice replies.",
    autoVoiceOn: "Auto Voice: ON",
    autoVoiceOff: "Auto Voice: OFF",
    voiceLocaleHi: "Hindi (hi-IN)",
    voiceLocaleEn: "English (en-IN)",
    clearChatBtn: "Clear",
    advisorEmptyTitle: "Tap the Microphone to Speak or Pick a Question",
    farmerLabel: "Farmer",
    advisorBotLabel: "KisanVision Advisor",
    listenReplyBtn: "Listen",
    stopVoiceBtn: "Stop Voice",
    preparingReply: "Preparing agronomy advice...",
    translatingReplies: "Translating conversation...",
    micSpeakBtn: "Speak (Mic)",
    micStopAskBtn: "Stop & Ask",
    micListeningBtn: "Transcribing...",
    advisorInputPlaceholder: "Ask about pests, organic sprays, irrigation, or schemes...",
    sendBtn: "Ask",
    offlineAdvisorError: "Offline mode — reconnect to ask a new question. Saved replies remain visible.",
    micUnsupportedError: "Microphone is not supported in this browser. Please type your question.",
    micShortError: "Recording was too short. Please speak a full question.",
    micDeniedError: "Microphone access denied. Allow mic permission or type below.",
    useLiveLocationShort: "Use Live Location",
    liveGpsTooltip: "Detect my live GPS location",
    chooseManuallyBtn: "Choose Manually",
    liveWeatherBadgeLabel: "Live Weather",
    advisorContextPrefix: "Active Farm Context",
    listeningStatus: "Listening... Speak clearly",
    thinkingStatus: "Thinking...",
    stopSpeakingBtn: "Stop Speaking",
    replayLastBtn: "Replay",
    voiceUnclearRetry: "Could not hear clearly. Please speak again.",
    cachedAnswerNote: "Instant saved answer (0 server calls)",
    offlineFallbackNote: "Server busy or offline — showing location-based farming guide",
    clearChatTooltip: "Clear saved conversation history",
    micBtnTooltip: "Speak your farming question",
    sendBtnTooltip: "Send your question",
    speechFallbackInputHint: "Voice input is not supported in this browser — type your question below.",
    samplePrompts: [
      "How do I prepare Neem oil spray for tomato early blight?",
      "How do I make Jeevamrit for 1 acre of farmland?",
      "When should I skip irrigation before expected rain?",
      "How do I apply for PM-KISAN and Fasal Bima Yojana?",
    ],

    guideHeading: "Crop Calendar, Schemes & Organic Tips",
    guideSubtitle: "Offline-ready crop timeline, government schemes, and natural soil care.",
    tabCalendar: "Crop Calendar",
    tabYojana: "Sarkari Yojana",
    tabOrganic: "Organic & Jeevamrit",
    calendarTitle: "Sowing-to-Harvest Crop Timeline",
    calendarSubtitle: "Stage-by-stage tasks, organic inputs, and irrigation needs",
    paddyToggle: "Paddy (Rice)",
    wheatToggle: "Wheat",
    organicInputPrefix: "Organic Input",
    waterNeedLabel: "Water Need",
    whoCanApplyLabel: "Eligibility",
    documentsLabel: "Documents",
    listenSchemeBtn: "Listen",
    jeevamritTitle: "Jeevamrit (1 Acre Natural Soil Tonic)",
    jeevamritSubtitle: "Boosts earthworms and beneficial soil microbes for under ₹150 per acre",
    listenRecipeBtn: "Listen to Recipe",
    ingredientsTitle: "Ingredients (for 1 Acre)",
    preparationTitle: "Step-by-Step Preparation",
    soilHealthTitle: "Soil Health & Organic Tips",

    impactHeading: "Field Log & Impact",
    impactSubtitle: "Track money saved, water conserved, chemicals reduced, and before/after recovery.",
    exportCsvBtn: "Export CSV",
    exportPdfBtn: "Export PDF",
    totalImpactTitle: "Total Verified Farm Impact",
    acresLabel: "acres",
    chartMoneyTitle: "Money Saved Per Scan (₹)",
    chartMoneySubtitle: "Estimated crop income protected from early organic action",
    chartResourcesTitle: "Water Saved (L) & Chemicals Reduced (g)",
    chartResourcesSubtitle: "Resource savings logged per crop scan",
    beforeAfterTitle: "Before / After Scan Comparison",
    beforeAfterSubtitle: "Compare leaf recovery and severity between two scans",
    beforeScanLabel: "Before",
    afterScanLabel: "After",
    beforeTag: "BEFORE SCAN",
    afterTag: "AFTER SCAN",
    filterAll: "All",
    filterSearchPlaceholder: "Filter crop, disease, or district...",
    emptyLogTitle: "No field scans saved yet",
    emptyLogDesc: "Scan a crop leaf or tap a sample leaf in Crop Doctor to build charts and reports.",
    firstScanBtn: "Run First Crop Scan",
    noFilterMatch: "No scans match your filter.",
    colCropDiagnosis: "Crop & Diagnosis",
    colLocationDate: "Location & Date",
    colSeverity: "Severity",
    colRemove: "Remove",
    pdfTitle: "KisanVision - Field Log & Sustainability Report",
    pdfGenerated: "Generated",
    pdfTotalScans: "Total Scans",
    pdfMonitoredArea: "Monitored Area",
    pdfScanHistory: "Scan History",
    csvHeaders: [
      "Date",
      "Location",
      "Crop",
      "Diagnosis",
      "Severity",
      "Confidence %",
      "Acres",
      "Money Saved (INR)",
      "Water Saved (L)",
      "Chemicals Reduced (g)",
      "CO2e Avoided (kg)",
    ],
  },

  hi: {
    ...FEATURE_TRANSLATIONS.hi,
    brandName: "किसानविज़न",
    navDoctor: "फसल डॉक्टर",
    navClimate: "मौसम और अलर्ट",
    navMandi: "मंडी भाव",
    navAdvisor: "आवाज़ सलाहकार",
    navGuide: "खेती गाइड",
    navImpact: "खेत रिकॉर्ड और बचत",
    scanSingular: "स्कैन",
    scanPlural: "स्कैन",
    savedScansTooltip: "सहेजे गए खेत स्कैन",
    toggleMenuLabel: "मेनू खोलें या बंद करें",
    collapseSidebarLabel: "साइडबार बंद करें",
    activeFarmRegion: "चुना हुआ खेती क्षेत्र",
    changeLocation: "स्थान बदलें",
    helplineShort: "हेल्पलाइन",
    offlineBanner: "ऑफ़लाइन - सहेजा गया डेटा · आपके पिछले स्कैन, मौसम, मंडी भाव और खेती गाइड उपलब्ध हैं।",
    errorTitle: "किसानविज़न ने त्रुटि से उबरकर काम फिर शुरू किया",
    reloadWorkspace: "फिर से लोड करें",

    introKicker: "उपयोग करने का तरीका · 3 आसान चरण",
    introStep1Title: "1. फोटो खींचें",
    introStep1Desc: "पत्ती की फोटो लें या नमूना चुनें",
    introStep2Title: "2. जांच देखें",
    introStep2Desc: "रोग, सटीकता % और जैविक इलाज जानें",
    introStep3Title: "3. इलाज सुनें",
    introStep3Desc: "हिंदी आवाज़ में सुनें और व्हाट्सऐप पर भेजें",
    dismissIntroLabel: "गाइड बंद करें",

    locationModalTitle: "अपना खेती क्षेत्र चुनें (संपूर्ण भारत)",
    locationModalSubtitle: "मौसम, सिंचाई, मंडी भाव और फसल सुझाव आपके स्थान के अनुसार बदल जाएंगे।",
    stateLabel: "राज्य / केंद्र शासित प्रदेश",
    districtLabel: "ज़िला",
    statesGroupLabel: "28 राज्य",
    utsGroupLabel: "8 केंद्र शासित प्रदेश",
    searchVillageLabel: "गाँव, कस्बा या ज़िला खोजें",
    searchVillagePlaceholder: "गाँव, शहर या ज़िले का नाम लिखें...",
    searchButton: "खोजें",
    useCurrentLocation: "मेरा वर्तमान स्थान उपयोग करें (जीपीएस)",
    locatingGps: "आपका स्थान खोजा जा रहा है...",
    gpsUnsupported: "इस ब्राउज़र में जीपीएस लोकेशन उपलब्ध नहीं है।",
    gpsDenied: "लोकेशन की अनुमति नहीं मिली। कृपया नीचे से राज्य और ज़िला चुनें।",
    gpsSuccess: "जीपीएस से स्थान मिल गया",
    noSearchMatch: "भारत में कोई मिलता-जुलता स्थान नहीं मिला।",
    regionalCropsPrefix: "इस राज्य की प्रमुख फसलें",
    applyLocation: "स्थान सहेजें",
    closeLabel: "बंद करें",
    ipLocationConfirmPrompt: "नेटवर्क से अनुमानित स्थान मिला है। क्या यह आपका स्थान है?",
    ipLocationOutsideIndiaNote: "आपका नेटवर्क भारत के बाहर का स्थान दिखा रहा है — कृपया नीचे से अपना राज्य व ज़िला चुनें या गाँव खोजें।",
    confirmYesBtn: "हाँ, यही है",
    confirmChangeBtn: "बदलें",
    tryGpsAgainBtn: "दोबारा कोशिश करें",
    gpsSoftWarningTitle: "ब्राउज़र जीपीएस उपलब्ध नहीं हो सका — आप नीचे से राज्य/ज़िला चुन सकते हैं या गाँव खोज सकते हैं।",
    gpsOfflineNotice: "आप ऑफ़लाइन हैं — कृपया नीचे दी गई सूची से अपना राज्य और ज़िला चुनें।",
    gpsHelpTitle: "ब्राउज़र में लोकेशन की अनुमति कैसे दें:",
    gpsHelpSteps: [
      "ऊपर वेबसाइट के पते (एड्रेस बार) के पास ताले या सेटिंग आइकन पर क्लिक करें।",
      "साइट सेटिंग्स में 'लोकेशन (Location)' को 'अनुमति दें (Allow)' पर बदलें।",
      "नीचे 'दोबारा कोशिश करें' दबाएं (यदि प्रीव्यू विंडो जीपीएस रोके, तो खोज बॉक्स या राज्य/ज़िला सूची उपयोग करें)।",
    ],
    searchingPlacesHint: "भारत में स्थान खोजे जा रहे हैं...",

    doctorHeading: "ऑर्गेनिक उपचार स्कैनर",
    doctorSubtitle: "नमूना पत्ती चुनें या फोटो लें — तुरंत रोग की पहचान, कम खर्च जैविक इलाज और बचत जानें।",
    quickDemoTitle: "तुरंत डेमो — नमूना पत्ती चुनें",
    quickDemoHint: "बिना फोटो अपलोड किए तुरंत जांच करें",
    yourLeafPhotoTitle: "अपनी फसल की पत्ती की फोटो",
    resetLabel: "रीसेट",
    takePhotoBtn: "फोटो खींचें",
    uploadBtn: "अपलोड करें",
    dropzoneTitle: "दिन की साफ़ रोशनी में पत्ती की नज़दीक से फोटो लें",
    dropzoneHint: "जेपीजी, पीएनजी या फ़ोन कैमरा",
    cropOptionalLabel: "फसल (वैकल्पिक)",
    cropPlaceholder: "जैसे धान, गेहूँ, सेब...",
    farmSizeLabel: "खेत का आकार (एकड़)",
    scanLeafBtn: "पत्ती स्कैन करें",
    analyzingBtn: "पत्ती की जांच हो रही है...",
    offlineScanError: "आप ऑफ़लाइन हैं। नई पत्ती स्कैन करने के लिए इंटरनेट जोड़ें या सहेजी रिपोर्ट देखें।",
    translatingReport: "रिपोर्ट का अनुवाद हो रहा है...",
    serverBusyFallback: "सर्वर अभी व्यस्त है, 1 मिनट बाद प्रयास करें। तब तक सहेजी गई सलाह देखें।",
    tryAgainInPrefix: "दोबारा प्रयास करें",
    retryBtn: "फिर से कोशिश करें",
    scanCooldownPrefix: "रुकें",
    cachedResultNote: "सहेजे गए कैश से तुरंत दिखाया गया (कोई अतिरिक्त सर्वर कॉल नहीं)",
    offlineSampleNote: "तुरंत ऑफ़लाइन डेमो रिपोर्ट (बिना इंटरनेट के उपलब्ध)",
    fallbackSavedNote: "सर्वर व्यस्त होने के कारण सहेजी गई सलाह दिखाई जा रही है",
    readyTitle: "तैयार — ऊपर किसी भी नमूना पत्ती पर क्लिक करें",
    readyDesc: "ऊपर दिए गए टमाटर, धान, गेहूँ या कपास के पत्ते चुनें, या अपनी पत्ती की फोटो लें — रोग का नाम, सटीकता स्कोर, जैविक उपचार और आवाज़ में सलाह तुरंत मिलेगी।",
    lastSavedScan: "पिछला सहेजा गया स्कैन",
    openSavedReport: "सहेजी रिपोर्ट खोलें",
    helplineInfoBtn: "हेल्पलाइन जानकारी",
    blurryWarning: "फोटो साफ़ नहीं है, कृपया दोबारा खींचें।",
    retakePhotoBtn: "दोबारा फोटो लें",
    sureWord: "सटीक",
    listenBtn: "इलाज सुनें",
    stopAudioBtn: "ऑडियो रोकें",
    whatsappShareBtn: "व्हाट्सऐप शेयर",
    copyTextBtn: "संदेश कॉपी करें",
    copiedBtn: "कॉपी हो गया",
    helplineBtn: "हेल्पलाइन",
    immediateStepTitle: "तुरंत करने योग्य कदम",
    moneySavedLabel: "पैसों की बचत",
    waterSavedLabel: "पानी की बचत",
    chemicalsCutLabel: "रसायन में कमी",
    co2AvoidedLabel: "कार्बन बचत",
    organicTreatmentTitle: "जैविक उपचार योजना",
    dosePrefix: "मात्रा",
    perAcreSuffix: "/एकड़",
    irrigationAdviceTitle: "सिंचाई सलाह",
    preventionTitle: "रोकथाम के उपाय",
    savedOfflineNote: "खेत रिकॉर्ड में सहेजा गया (ऑफ़लाइन उपलब्ध)",
    readyFollowupNote: "आगे की सलाह के लिए तैयार",
    askVoiceAdvisorBtn: "आवाज़ सलाहकार से पूछें",
    emergencyKicker: "आपातकालीन एवं कृषि सहायता",
    kccAndKvkTitle: "किसान कॉल सेंटर और नज़दीकी केवीके",
    kccTitle: "निःशुल्क किसान कॉल सेंटर (24x7 हिंदी)",
    kccDesc: "फसल रोग, बीज और सरकारी योजनाओं के लिए पूरे भारत में मुफ़्त विशेषज्ञ सलाह।",
    callKccBtn: "1800-180-1551 पर कॉल करें",
    nearestKvkPrefix: "नज़दीकी कृषि विज्ञान केंद्र",
    severityHealthy: "स्वस्थ",
    severityLow: "हल्का प्रभाव",
    severityModerate: "मध्यम जोखिम",
    severityHigh: "गंभीर · तुरंत इलाज",
    anyPlantHint: "किसी भी पौधे की जाँच — फलदार पेड़ (अमरूद, आम, केला, पपीता, नींबू), सब्ज़ियाँ, अनाज, दालें, फूल आदि।",
    multiPhotoHint: "बेहतर सटीकता के लिए अधिकतम 3 फोटो (पत्ती + फल + पूरा पौधा) डालें।",
    addAnotherPhotoBtn: "और फोटो जोड़ें",
    photoCountPrefix: "फोटो",
    removePhotoLabel: "फोटो हटाएं",
    plantIdentifiedLabel: "पौधे की पहचान",
    plantPartLabel: "दिखाया गया भाग",
    correctPlantBtn: "पौधा गलत है? सुधारें",
    correctPlantPlaceholder: "पौधे का नाम लिखें या चुनें (जैसे अमरूद, आम, बैंगन...)",
    rescanWithPlantBtn: "सुधारें और दोबारा जाँचें",
    cancelLabel: "रद्द करें",
    problemTypeDisease: "रोग / बीमारी",
    problemTypePest: "कीट / कीड़ा",
    problemTypeNutrient: "पोषक तत्व की कमी",
    problemTypeWater: "पानी का तनाव",
    problemTypeSunburn: "धूप / मौसम का असर",
    problemTypeHealthy: "स्वस्थ पौधा",
    problemTypeUnclear: "अस्पष्ट फोटो",
    alternatePossibilitiesTitle: "अन्य संभावित कारण",
    symptomsSeenTitle: "फोटो में दिखने वाले लक्षण",
    whyItHappenedTitle: "यह समस्या क्यों हुई",
    spreadAndRiskTitle: "यह कैसे फैलता है और अनदेखा करने का खतरा",
    howToFixTitle: "कैसे ठीक करें (चरणबद्ध इलाज)",
    chemicalOptionTitle: "रासायनिक विकल्प (केवल गंभीर स्थिति में)",
    chemicalSevereBadge: "केवल गंभीर रोग में उपयोग करें",
    preHarvestGapLabel: "तुड़ाई से पहले प्रतीक्षा अवधि",
    chemicalSafetyWarningLabel: "सुरक्षा चेतावनी",
    nutrientAndIrrigationTitle: "पोषण और सिंचाई सुधार",
    nutrientCorrectionLabel: "मिट्टी व पोषक तत्व सुधार",
    pruningSanitationTitle: "छंटाई और खेत की सफ़ाई",
    preventionNextSeasonTitle: "अगले मौसम के लिए रोकथाम",
    recoveryAndRescanTitle: "ठीक होने का समय और दोबारा स्कैन",
    rescanReminderPrefix: "सुधार जाँचने के लिए",
    rescanReminderSuffix: "दिन बाद दोबारा स्कैन करें",
    treatmentCostEstimateTitle: "इलाज का अनुमानित खर्च",
    forYourFarmPrefix: "आपके",
    whenToCallExpertTitle: "विशेषज्ञ को कब कॉल करें",
    healthyPlantTitle: "आपका पौधा स्वस्थ दिख रहा है!",
    healthyPlantDesc: "कोई रोग या कीट नुकसान नहीं मिला। बिना अनावश्यक छिड़काव पर खर्च किए नीचे दिए गए देखभाल सुझाव अपनाएं।",
    photoTipsTitle: "साफ़ फोटो खींचने के सुझाव",
    defaultPhotoTips: [
      "दिन की प्राकृतिक रोशनी में फोटो लें (तेज़ परछाई या फ़्लैश से बचें)।",
      "कैमरा पत्ती या फल से 15–25 सेमी दूर रखकर स्क्रीन पर टैप कर फ़ोकस करें।",
      "अधिक सटीकता के लिए फल, तना या पूरे पौधे की 1–2 और फोटो जोड़ें।",
    ],
    safetyDisclaimerText: "यह एआई सलाह है, गंभीर स्थिति में नज़दीकी कृषि विज्ञान केंद्र या कृषि विशेषज्ञ (1800-180-1551) से पुष्टि ज़रूर करें।",
    downloadReportPdfBtn: "पीडीएफ डाउनलोड",
    askMoreTitle: "इस समस्या के बारे में और पूछें",
    askMoreSubtitle: "इसी जाँच के आधार पर मात्रा, छिड़काव का समय या जैविक घोल बनाने से जुड़े सवाल पूछें।",
    askMorePlaceholder: "जैसे: क्या नीम का तेल और ट्राइकोडर्मा एक साथ मिला सकते हैं?",
    askMoreSendBtn: "पूछें",
    askMoreQuickPrompts: [
      "इस छिड़काव का सबसे सही समय क्या है?",
      "क्या यह जैविक दवाई घर पर बना सकते हैं?",
      "क्या यह रोग पास के पौधों में भी फैलेगा?",
    ],
    liveContextSendingNote: "लाइव मौसम और मिट्टी की जानकारी के साथ:",
    colTreatmentStatus: "इलाज और री-स्कैन",
    treatmentDoneLabel: "इलाज पूरा हुआ",
    markTreatmentDone: "पूरा लिखें",
    rescanDueTag: "दोबारा स्कैन का समय",
    rescanScheduledPrefix: "री-स्कैन",
    primaryTreatmentLabel: "उपचार",

    climateHeading: "मौसम अलर्ट और स्मार्ट सिंचाई",
    climateSubtitle: "5 दिनों का लाइव मौसम, बारिश और लू की चेतावनी तथा पानी बचाने वाली सिंचाई योजना।",
    updateWeatherBtn: "मौसम ताज़ा करें",
    forecastSafePrefix: "अगले 5 दिन सुरक्षित:",
    forecastSafeBody: "भारी बारिश या अत्यधिक गर्मी की चेतावनी नहीं है। जैविक छिड़काव का सही समय:",
    rainAlertTitle: "बारिश की चेतावनी",
    rainAlertDetail: "बारिश से पहले सिंचाई रोकें और जैविक छिड़काव न करें ताकि दवाई धुल न जाए।",
    heatAlertTitle: "अत्यधिक गर्मी / लू अलर्ट",
    heatAlertDetail: "गर्मी का खतरा अधिक है। जड़ों के पास पुआल की मल्चिंग करें और शाम को हल्की सिंचाई दें।",
    windAlertTitle: "तेज़ हवा की चेतावनी",
    windAlertDetail: "तेज़ हवा में दोपहर में छिड़काव न करें; सुबह शांत हवा में ही छिड़काव करें।",
    fungalAlertTitle: "फसल रोग का उच्च जोखिम",
    primaryCropLabel: "मुख्य फसल",
    soilProfileLabel: "मिट्टी का प्रकार",
    liveFieldWeather: "ताज़ा खेत मौसम",
    diseaseRiskSuffix: "रोग जोखिम",
    listenWeatherBtn: "मौसम सुनें",
    stopWeatherBtn: "ऑडियो रोकें",
    temperatureLabel: "तापमान",
    humidityLabel: "नमी (आर्द्रता)",
    windLabel: "हवा की गति",
    waterSavedWeekLabel: "साप्ताहिक पानी बचत",
    irrigationTableTitle: "5-दिवसीय स्मार्ट सिंचाई तालिका",
    colDay: "दिन",
    colMinMax: "न्यूनतम / अधिकतम",
    colRain: "बारिश",
    colAction: "सिंचाई सलाह",
    colReason: "कारण",
    actionSkip: "सिंचाई रोकें",
    actionDrip: "हल्की ड्रिप सिंचाई",
    actionNormal: "सामान्य सिंचाई",
    actionMulch: "मल्चिंग व नमी बचाएं",
    offlineWeatherError: "ऑफ़लाइन हैं और इस स्थान का सहेजा हुआ मौसम उपलब्ध नहीं है।",
    riskLow: "कम",
    riskModerate: "मध्यम",
    riskHigh: "अधिक",
    savedDataBusyBannerPrefix: "सर्वर व्यस्त है, सहेजा गया डेटा दिखा रहे हैं (अंतिम अपडेट:",
    getAiTipsBtn: "एआई सलाह पाएं",
    loadingAiTipsBtn: "एआई सलाह तैयार हो रही है...",
    aiTipsSectionTitle: "अतिरिक्त एआई कृषि सुझाव",
    ruleBasedNote: "निःशुल्क लाइव ओपन-मीटियो मौसम + स्मार्ट स्थानीय सिंचाई योजना",
    tapUpdateWeatherTitle: "5 दिनों का लाइव मौसम देखने के लिए तैयार",
    tapUpdateWeatherDesc: "निःशुल्क लाइव मौसम और पानी बचाने वाली सिंचाई तालिका देखने के लिए 'मौसम ताज़ा करें' दबाएं।",
    voiceBusyFallback: "आवाज़ सेवा अभी व्यस्त है। कृपया थोड़ी देर बाद प्रयास करें।",
    advisorBusyFallback: "सर्वर अभी व्यस्त है। आपकी पुरानी बातचीत सुरक्षित है — कृपया थोड़ी देर में फिर प्रयास करें।",
    cachedDataLabel: "सहेजा डेटा",

    mandiHeading: "आज का मंडी भाव",
    mandiSubtitlePrefix: "थोक फसल भाव (₹ प्रति क्विंटल / 100 किग्रा)",
    lastUpdatedLabel: "अंतिम अपडेट",
    refreshRatesBtn: "भाव ताज़ा करें",
    mandiTipPrefix: "मंडी सुझाव",
    stateFallbackBanner: "ज़िला स्तर का मंडी डेटा उपलब्ध नहीं था; राज्य स्तरीय अनुमानित भाव दिखाए जा रहे हैं:",
    apmcRatesSuffix: "मंडी थोक भाव",
    searchCropMandiPlaceholder: "फसल या मंडी खोजें...",
    colCrop: "फसल",
    colMandi: "मंडी",
    colMinPrice: "न्यूनतम ₹/क्विंटल",
    colMaxPrice: "अधिकतम ₹/क्विंटल",
    colModalPrice: "औसत ₹/क्विंटल",
    colTrend: "रुझान",
    trendUp: "तेज़ी",
    trendDown: "नरमी",
    trendSteady: "स्थिर",
    noCropMatched: "खोज के अनुसार कोई फसल नहीं मिली।",
    offlineMandiNote: "ऑफ़लाइन मोड — सहेजे गए मंडी भाव दिखाए जा रहे हैं।",

    advisorHeading: "किसान आवाज़ सलाहकार",
    advisorSubtitle: "बोलकर या लिखकर खेती के सवाल पूछें और तुरंत हिंदी आवाज़ में उत्तर सुनें।",
    autoVoiceOn: "ऑटो आवाज़: चालू",
    autoVoiceOff: "ऑटो आवाज़: बंद",
    voiceLocaleHi: "हिंदी (hi-IN)",
    voiceLocaleEn: "अंग्रेज़ी (en-IN)",
    clearChatBtn: "साफ़ करें",
    advisorEmptyTitle: "माइक दबाकर बोलें या नीचे से सवाल चुनें",
    farmerLabel: "किसान",
    advisorBotLabel: "किसानविज़न सलाहकार",
    listenReplyBtn: "आवाज़ में सुनें",
    stopVoiceBtn: "आवाज़ रोकें",
    preparingReply: "कृषि सलाह तैयार हो रही है...",
    translatingReplies: "बातचीत का अनुवाद हो रहा है...",
    micSpeakBtn: "बोलें (माइक)",
    micStopAskBtn: "रोकें और पूछें",
    micListeningBtn: "सुन रहा है...",
    advisorInputPlaceholder: "अपनी फसल, कीट, जैविक छिड़काव या योजना के बारे में पूछें...",
    sendBtn: "पूछें",
    offlineAdvisorError: "ऑफ़लाइन मोड — नया सवाल पूछने के लिए इंटरनेट जोड़ें। पुराने उत्तर ऊपर पढ़ सकते हैं।",
    micUnsupportedError: "इस ब्राउज़र में माइक उपलब्ध नहीं है। कृपया लिखकर सवाल पूछें।",
    micShortError: "आवाज़ बहुत छोटी थी। कृपया पूरा सवाल बोलें।",
    micDeniedError: "माइक की अनुमति नहीं मिली। कृपया अनुमति दें या नीचे लिखें।",
    useLiveLocationShort: "लाइव लोकेशन",
    liveGpsTooltip: "मेरा लाइव जीपीएस स्थान उपयोग करें",
    chooseManuallyBtn: "हाथ से चुनें",
    liveWeatherBadgeLabel: "ताज़ा मौसम",
    advisorContextPrefix: "सक्रिय खेत जानकारी",
    listeningStatus: "सुन रहा है... साफ़ बोलें",
    thinkingStatus: "सोच रहा है...",
    stopSpeakingBtn: "बोलना रोकें",
    replayLastBtn: "फिर से सुनें",
    voiceUnclearRetry: "आवाज़ साफ़ नहीं थी, कृपया दोबारा बोलें।",
    cachedAnswerNote: "सहेजा गया तुरंत उत्तर (कोई सर्वर कॉल नहीं)",
    offlineFallbackNote: "सर्वर व्यस्त या ऑफ़लाइन — आपके क्षेत्र के अनुसार मार्गदर्शक सलाह",
    clearChatTooltip: "सहेजी गई बातचीत हटाएं",
    micBtnTooltip: "बोलकर खेती का सवाल पूछें",
    sendBtnTooltip: "अपना सवाल भेजें",
    speechFallbackInputHint: "इस ब्राउज़र में बोलकर पूछने की सुविधा नहीं है — कृपया नीचे लिखकर पूछें।",
    samplePrompts: [
      "टमाटर के झुलसा रोग के लिए नीम के तेल का छिड़काव कैसे बनाएं?",
      "एक एकड़ खेत के लिए जीवामृत बनाने की विधि क्या है?",
      "बारिश की संभावना होने पर सिंचाई कब रोकनी चाहिए?",
      "पीएम-किसान और फसल बीमा योजना का लाभ कैसे लें?",
    ],

    guideHeading: "फसल कैलेंडर, सरकारी योजनाएं और जैविक खेती",
    guideSubtitle: "ऑफ़लाइन उपलब्ध बुवाई-से-कटाई समयसारिणी, सरकारी योजनाएं और जीवामृत विधि।",
    tabCalendar: "फसल कैलेंडर",
    tabYojana: "सरकारी योजना",
    tabOrganic: "जैविक व जीवामृत",
    calendarTitle: "बुवाई से कटाई तक फसल कैलेंडर",
    calendarSubtitle: "चरणबद्ध खेती कार्य, जैविक खाद और सिंचाई आवश्यकता",
    paddyToggle: "धान",
    wheatToggle: "गेहूँ",
    organicInputPrefix: "जैविक उपाय",
    waterNeedLabel: "पानी की आवश्यकता",
    whoCanApplyLabel: "पात्रता",
    documentsLabel: "ज़रूरी दस्तावेज़",
    listenSchemeBtn: "सुनें",
    jeevamritTitle: "जीवामृत (1 एकड़ प्राकृतिक मिट्टी टॉनिक)",
    jeevamritSubtitle: "₹150 से कम खर्च में केंचुए और लाभदायक जीवाणु बढ़ाएं",
    listenRecipeBtn: "विधि सुनें",
    ingredientsTitle: "सामग्री (1 एकड़ के लिए)",
    preparationTitle: "बनाने की विधि",
    soilHealthTitle: "मिट्टी स्वास्थ्य और जैविक सुझाव",

    impactHeading: "खेत रिकॉर्ड और बचत",
    impactSubtitle: "बचा हुआ पैसा, पानी, कम हुए रसायन और पहले/बाद की तुलना देखें।",
    exportCsvBtn: "सीएसवी डाउनलोड",
    exportPdfBtn: "पीडीएफ रिपोर्ट",
    totalImpactTitle: "कुल सत्यापित खेत प्रभाव",
    acresLabel: "एकड़",
    chartMoneyTitle: "प्रति स्कैन पैसों की बचत (₹)",
    chartMoneySubtitle: "समय पर जैविक इलाज से बची अनुमानित आय",
    chartResourcesTitle: "पानी की बचत (लीटर) और रसायन में कमी (ग्राम)",
    chartResourcesSubtitle: "प्रति फसल स्कैन संसाधनों की बचत",
    beforeAfterTitle: "पहले / बाद के स्कैन की तुलना",
    beforeAfterSubtitle: "दो स्कैन के बीच पत्ती के सुधार और जोखिम की तुलना करें",
    beforeScanLabel: "पहले",
    afterScanLabel: "बाद में",
    beforeTag: "पहला स्कैन",
    afterTag: "बाद का स्कैन",
    filterAll: "सभी",
    filterSearchPlaceholder: "फसल, रोग या ज़िला खोजें...",
    emptyLogTitle: "अभी कोई खेत स्कैन सहेजा नहीं गया है",
    emptyLogDesc: "चार्ट और पीडीएफ रिपोर्ट देखने के लिए फसल डॉक्टर में किसी पत्ती को स्कैन करें।",
    firstScanBtn: "पहला फसल स्कैन करें",
    noFilterMatch: "इस फ़िल्टर के अनुसार कोई रिकॉर्ड नहीं मिला।",
    colCropDiagnosis: "फसल और रोग",
    colLocationDate: "स्थान और दिनांक",
    colSeverity: "गंभीरता",
    colRemove: "हटाएं",
    pdfTitle: "KisanVision - Khet Record & Bachat Report",
    pdfGenerated: "Taiyar Dinank",
    pdfTotalScans: "Kul Scan",
    pdfMonitoredArea: "Kul Kshetrafal",
    pdfScanHistory: "Scan Itihas",
    csvHeaders: [
      "दिनांक",
      "स्थान",
      "फसल",
      "रोग पहचान",
      "गंभीरता",
      "सटीकता %",
      "एकड़",
      "पैसों की बचत (₹)",
      "पानी की बचत (लीटर)",
      "रसायन में कमी (ग्राम)",
      "कार्बन बचत (किग्रा)",
    ],
  },

  hinglish: {
    ...FEATURE_TRANSLATIONS.hinglish,
    brandName: "KisanVision",
    navDoctor: "Fasal Doctor",
    navClimate: "Mausam & Alerts",
    navMandi: "Mandi Bhav",
    navAdvisor: "Voice Advisor",
    navGuide: "Kheti Guide",
    navImpact: "Field Log & Impact",
    scanSingular: "scan",
    scanPlural: "scans",
    savedScansTooltip: "saved field scans",
    toggleMenuLabel: "Menu kholein ya band karein",
    collapseSidebarLabel: "Sidebar band karein",
    activeFarmRegion: "Active Farm Region",
    changeLocation: "Jagah Badlein",
    helplineShort: "Helpline",
    offlineBanner: "Offline - saved data · Pichle scans, mausam, mandi bhav aur kheti guide offline chal rahe hain.",
    errorTitle: "KisanVision error se recover ho gaya",
    reloadWorkspace: "Dobara Load Karein",

    introKicker: "Kaise Use Karein · 3 Aasaan Steps",
    introStep1Title: "1. Photo kheencho",
    introStep1Desc: "Patte ki photo lein ya sample chunein",
    introStep2Title: "2. Diagnosis dekho",
    introStep2Desc: "Bimari, % sure aur organic ilaj paayein",
    introStep3Title: "3. Treatment suno",
    introStep3Desc: "Hindi voice mein suno aur WhatsApp bhejo",
    dismissIntroLabel: "Guide band karein",

    locationModalTitle: "Apna Kheti Kshetra Chunein (All India)",
    locationModalSubtitle: "Mausam, sinchai, Mandi Bhav aur fasal list aapke region ke hisaab se update hogi.",
    stateLabel: "Rajya / Kendra Shasit Pradesh (State / UT)",
    districtLabel: "Zila (District)",
    statesGroupLabel: "28 Rajya (States)",
    utsGroupLabel: "8 Union Territories",
    searchVillageLabel: "Gaon, Shehar ya Zila Khojein",
    searchVillagePlaceholder: "Gaon, kasba ya zila ka naam likhein...",
    searchButton: "Khojein",
    useCurrentLocation: "Mera Current Location Use Karein (GPS)",
    locatingGps: "GPS se aapki jagah khoji ja rahi hai...",
    gpsUnsupported: "Is browser mein GPS location support nahi hai.",
    gpsDenied: "Location permission nahi mili. Neeche se State aur District chunein.",
    gpsSuccess: "GPS se jagah mil gayi",
    noSearchMatch: "Bharat mein koi milti-julti jagah nahi mili.",
    regionalCropsPrefix: "Is rajya ki mukhya faslein",
    applyLocation: "Location Save Karein",
    closeLabel: "Band Karein",
    ipLocationConfirmPrompt: "Network se anumanit jagah mili hai. Kya ye aapki location hai?",
    ipLocationOutsideIndiaNote: "Aapka network Bharat ke bahar ka location dikha raha hai — neeche se apna State aur District chunein ya gaon khojein.",
    confirmYesBtn: "Haan, Yahi Hai",
    confirmChangeBtn: "Badlein",
    tryGpsAgainBtn: "Try Again",
    gpsSoftWarningTitle: "Browser GPS access nahi ho paya — aap neeche se State/District chun sakte hain ya gaon khoj sakte hain.",
    gpsOfflineNotice: "Aap offline hain — neeche dropdown se apna State aur District chunein.",
    gpsHelpTitle: "Browser mein location allow kaise karein:",
    gpsHelpSteps: [
      "Upar website address bar ke paas lock ya settings icon par tap karein.",
      "Site Settings mein 'Location' ko 'Allow' par set karein.",
      "Neeche 'Try Again' dabayein (agar preview window GPS block kare, toh IP location ya Search box use karein).",
    ],
    searchingPlacesHint: "Bharat mein jagah khoji ja rahi hai...",

    doctorHeading: "Organic Treatment Scanner",
    doctorSubtitle: "Sample patte par tap karein ya photo kheencho — turant bimari, sasta organic ilaj aur bachat paao.",
    quickDemoTitle: "Quick Demo — Sample Patte Chunein",
    quickDemoHint: "Bina photo upload kiye turant test karein",
    yourLeafPhotoTitle: "Apna Patta Photo Dalein",
    resetLabel: "Reset",
    takePhotoBtn: "Take Photo",
    uploadBtn: "Upload",
    dropzoneTitle: "Saaf daylight mein patte ki paas se photo lein",
    dropzoneHint: "JPG, PNG, ya phone camera",
    cropOptionalLabel: "Fasal (Optional)",
    cropPlaceholder: "Jaise Dhaan, Gehu, Seb...",
    farmSizeLabel: "Khet (Acres)",
    scanLeafBtn: "Scan Leaf",
    analyzingBtn: "Patte Ki Jaanch Ho Rahi Hai...",
    offlineScanError: "Aap offline hain. Naya scan karne ke liye internet jodein ya purani report dekhein.",
    translatingReport: "Report translate ho rahi hai...",
    serverBusyFallback: "Server abhi vyast hai, 1 minute baad try karein. Tab tak saved advice dekhein.",
    tryAgainInPrefix: "Try again in",
    retryBtn: "Retry Karein",
    scanCooldownPrefix: "Rukein",
    cachedResultNote: "Saved cache se turant load hua (0 extra API call)",
    offlineSampleNote: "Instant offline demo result (bina API call ke)",
    fallbackSavedNote: "Server vyast hai — tab tak saved advice dikhayi ja rahi hai",
    readyTitle: "Taiyar Hai — Upar Kisi Bhi Sample Patte Par Tap Karein",
    readyDesc: "Tomato, Paddy Rice, Wheat ya Cotton patte par click karein, ya apni photo lein — bimari, confidence score, organic ilaj, Hindi audio aur WhatsApp share turant milega.",
    lastSavedScan: "Pichla Saved Scan",
    openSavedReport: "Saved Report Kholein",
    helplineInfoBtn: "Helpline Info",
    blurryWarning: "Photo saaf nahi hai, dobara kheenchiye.",
    retakePhotoBtn: "Dobara Photo Lein",
    sureWord: "sure",
    listenBtn: "Treatment Suno",
    stopAudioBtn: "Audio Rokein",
    whatsappShareBtn: "WhatsApp Share",
    copyTextBtn: "Text Copy Karein",
    copiedBtn: "Copy Ho Gaya",
    helplineBtn: "Helpline",
    immediateStepTitle: "Turant Karein (Immediate Step)",
    moneySavedLabel: "Paisa Bacha",
    waterSavedLabel: "Pani Bacha",
    chemicalsCutLabel: "Chemicals Kam Hue",
    co2AvoidedLabel: "CO₂e Bachat",
    organicTreatmentTitle: "Organic Ilaj Plan",
    dosePrefix: "Matra (Dose)",
    perAcreSuffix: "/acre",
    irrigationAdviceTitle: "Sinchai Salah",
    preventionTitle: "Bachav Ke Upay",
    savedOfflineNote: "Field Log mein save ho gaya (offline ready)",
    readyFollowupNote: "Aage ke sawaal ke liye taiyar",
    askVoiceAdvisorBtn: "Voice Advisor Se Puchein",
    emergencyKicker: "Emergency & Kheti Madad",
    kccAndKvkTitle: "Kisan Call Center & Nazdeeki KVK",
    kccTitle: "Toll-Free Kisan Call Center (24x7 Hindi)",
    kccDesc: "Fasal rog, beej aur sarkari yojana ke liye poore Bharat mein muft expert salah.",
    callKccBtn: "1800-180-1551 Par Call Karein",
    nearestKvkPrefix: "Nazdeeki KVK",
    severityHealthy: "Swasth (Healthy)",
    severityLow: "Halka (Mild)",
    severityModerate: "Madhyam (Moderate)",
    severityHigh: "Gambhir (Severe) · Turant Ilaj",
    anyPlantHint: "Kisi bhi paudhe ke liye kaam karta hai — phal ke ped (amrud, aam, kela, papita, nimbu), sabziyan, anaj, daalein, phool aadi.",
    multiPhotoHint: "Zyada sateek jaanch ke liye 3 photo tak (patta + phal + poora paudha) dalein.",
    addAnotherPhotoBtn: "Aur Photo Jodein",
    photoCountPrefix: "Photos",
    removePhotoLabel: "Photo hatayein",
    plantIdentifiedLabel: "Paudhe ki pehchan",
    plantPartLabel: "Dikhaya gaya hissa",
    correctPlantBtn: "Paudha galat hai? Sudharein",
    correctPlantPlaceholder: "Paudhe ka naam likhein ya chunein (jaise Amrud, Aam, Baingan...)",
    rescanWithPlantBtn: "Update & Dobara Scan",
    cancelLabel: "Cancel",
    problemTypeDisease: "Bimari (Disease)",
    problemTypePest: "Keeda / Pest",
    problemTypeNutrient: "Poshak Tatva Ki Kami",
    problemTypeWater: "Pani Ka Tanav",
    problemTypeSunburn: "Dhoop / Mausam Asar",
    problemTypeHealthy: "Swasth Paudha",
    problemTypeUnclear: "Photo Saaf Nahi",
    alternatePossibilitiesTitle: "Doosre Sambhavit Kaaran",
    symptomsSeenTitle: "Photo Mein Dikhe Lakshan",
    whyItHappenedTitle: "Kyon Hua (Kaaran)",
    spreadAndRiskTitle: "Kaise Failta Hai & Dhyan Na Dene Ka Khatra",
    howToFixTitle: "Kaise Theek Karein (Step-by-Step Ilaj)",
    chemicalOptionTitle: "Chemical Option (Sirf Gambhir Case Mein)",
    chemicalSevereBadge: "Sirf severe case mein use karein",
    preHarvestGapLabel: "Tudai se pehle rukne ka samay",
    chemicalSafetyWarningLabel: "Suraksha Chetavni",
    nutrientAndIrrigationTitle: "Poshan & Sinchai Sudhar",
    nutrientCorrectionLabel: "Mitti & Khad Sudhar",
    pruningSanitationTitle: "Chhantai & Khet Ki Safai",
    preventionNextSeasonTitle: "Agle Season Ke Liye Bachav",
    recoveryAndRescanTitle: "Theek Hone Ka Samay & Dobara Scan",
    rescanReminderPrefix: "Sudhar dekhne ke liye",
    rescanReminderSuffix: "din baad dobara scan karein",
    treatmentCostEstimateTitle: "Ilaj Ka Anumanit Kharch",
    forYourFarmPrefix: "Aapke",
    whenToCallExpertTitle: "Expert Ko Kab Call Karein",
    healthyPlantTitle: "Aapka Paudha Swasth Dikh Raha Hai!",
    healthyPlantDesc: "Koi bimari ya keede ka nuksan nahi mila. Faltu spray par paisa kharch na karein, neeche diye dekhbhal tips apnayein.",
    photoTipsTitle: "Saaf Photo Kheenchne Ke Tips",
    defaultPhotoTips: [
      "Din ki natural roshni mein photo lein (andhere ya tez flash se bachein).",
      "Camera patte ya phal se 15–25 cm door rakhkar screen par tap karke focus karein.",
      "Zyada accuracy ke liye phal, tana ya poore paudhe ki 1–2 aur photo jodein.",
    ],
    safetyDisclaimerText: "AI salah hai, serious case me KVK ya krishi visheshagya (1800-180-1551) se confirm karein.",
    downloadReportPdfBtn: "PDF Download",
    askMoreTitle: "Is Samasya Ke Baare Mein Aur Puchein",
    askMoreSubtitle: "Isi report ke hisaab se dawai ki matra, spray samay ya ghar par upay ke baare mein puchein.",
    askMorePlaceholder: "Jaise: Kya Neem oil aur Trichoderma saath mila sakte hain?",
    askMoreSendBtn: "Puchein",
    askMoreQuickPrompts: [
      "Is spray ko din mein kis samay karein?",
      "Kya ye organic ilaj ghar par bana sakte hain?",
      "Kya ye bimari paas ke paudhon mein failegi?",
    ],
    liveContextSendingNote: "Live mausam aur mitti ki jankari ke saath:",
    colTreatmentStatus: "Ilaj & Re-scan",
    treatmentDoneLabel: "Treatment done",
    markTreatmentDone: "Done mark karein",
    rescanDueTag: "Re-scan ka samay aa gaya",
    rescanScheduledPrefix: "Re-scan",
    primaryTreatmentLabel: "Ilaj",

    climateHeading: "Mausam Alerts & Smart Sinchai",
    climateSubtitle: "5 din ka live mausam, barish aur garmi ki chetavni, aur pani bachane wala sinchai plan.",
    updateWeatherBtn: "Mausam Update Karein",
    forecastSafePrefix: "Agle 5 Din Surakshit:",
    forecastSafeBody: "Bhari barish ya tez loo ka khatra nahi hai. Organic spray ka sahi samay:",
    rainAlertTitle: "Barish Alert",
    rainAlertDetail: "Barish se pehle sinchai rokein aur organic spray na karein taki dawai dhul na jaye.",
    heatAlertTitle: "Tez Garmi / Loo Alert",
    heatAlertDetail: "Garmi ka stress zyada hai. Jadon ke paas pual ki mulching karein aur shaam ko halki sinchai dein.",
    windAlertTitle: "Tez Hawa Alert",
    windAlertDetail: "Tez hawa mein dopahar ko spray na karein; subah shaant hawa mein hi spray karein.",
    fungalAlertTitle: "Fasal Rog Ka Zyada Khatra",
    primaryCropLabel: "Mukhya Fasal",
    soilProfileLabel: "Mitti Ka Prakar",
    liveFieldWeather: "Live Khet Mausam",
    diseaseRiskSuffix: "Rog Khatra",
    listenWeatherBtn: "Mausam Suno",
    stopWeatherBtn: "Audio Rokein",
    temperatureLabel: "Tapman (Temp)",
    humidityLabel: "Nami (Humidity)",
    windLabel: "Hawa Ki Raftaar",
    waterSavedWeekLabel: "Hafte Ki Pani Bachat",
    irrigationTableTitle: "5-Day Smart Sinchai Plan",
    colDay: "Din",
    colMinMax: "Min / Max",
    colRain: "Barish",
    colAction: "Sinchai Salah",
    colReason: "Kaaran",
    actionSkip: "Sinchai Rokein",
    actionDrip: "Halki Drip",
    actionNormal: "Normal Sinchai",
    actionMulch: "Mulching & Nami Bachayein",
    offlineWeatherError: "Aap offline hain aur is jagah ka saved mausam abhi uplabdh nahi hai.",
    riskLow: "Kam",
    riskModerate: "Madhyam",
    riskHigh: "Zyada",
    savedDataBusyBannerPrefix: "Server vyast hai, saved data dikha rahe hain (last updated:",
    getAiTipsBtn: "Get AI Tips",
    loadingAiTipsBtn: "AI Tips aa rahe hain...",
    aiTipsSectionTitle: "Optional AI Kheti Tips",
    ruleBasedNote: "Free live Open-Meteo mausam + smart local sinchai plan",
    tapUpdateWeatherTitle: "5 din ka live mausam aur sinchai plan dekhne ke liye taiyar",
    tapUpdateWeatherDesc: "Free live Open-Meteo forecast aur pani bachane wala sinchai schedule pane ke liye 'Mausam Update Karein' dabayein.",
    voiceBusyFallback: "Voice service abhi vyast hai. Thodi der baad dobara try karein.",
    advisorBusyFallback: "Server abhi vyast hai. Aapki saved chat surakshit hai — thodi der mein retry karein.",
    cachedDataLabel: "Saved cache",

    mandiHeading: "Aaj Ka Mandi Bhav",
    mandiSubtitlePrefix: "Nazdeeki mandiyon ke thok rate (₹ per quintal / 100 kg)",
    lastUpdatedLabel: "Last updated",
    refreshRatesBtn: "Rates Refresh Karein",
    mandiTipPrefix: "Mandi Tip",
    stateFallbackBanner: "Zila mandi data uplabdh nahi tha; rajya star ke anumanit bhav dikhaye ja rahe hain:",
    apmcRatesSuffix: "APMC Wholesale Rates",
    searchCropMandiPlaceholder: "Fasal ya mandi khojein...",
    colCrop: "Fasal",
    colMandi: "Mandi",
    colMinPrice: "Min ₹/qtl",
    colMaxPrice: "Max ₹/qtl",
    colModalPrice: "Modal ₹/qtl",
    colTrend: "Trend",
    trendUp: "Tezi",
    trendDown: "Narmi",
    trendSteady: "Sthir",
    noCropMatched: "Koi milti-julti fasal nahi mili.",
    offlineMandiNote: "Offline mode — saved mandi bhav dikhaye ja rahe hain.",

    advisorHeading: "Kisan Voice Advisor",
    advisorSubtitle: "Bolein ya likhein — KisanVision jawab seedhe voice mein sunayega.",
    autoVoiceOn: "Auto Voice: ON",
    autoVoiceOff: "Auto Voice: OFF",
    voiceLocaleHi: "Hindi (hi-IN)",
    voiceLocaleEn: "English (en-IN)",
    clearChatBtn: "Clear",
    advisorEmptyTitle: "Mic Dabakar Bolein Ya Koi Sawaal Chunein",
    farmerLabel: "Kisan",
    advisorBotLabel: "KisanVision Advisor",
    listenReplyBtn: "Awaaz Mein Suno",
    stopVoiceBtn: "Voice Rokein",
    preparingReply: "Jawab taiyar ho raha hai...",
    translatingReplies: "Jawab translate ho rahe hain...",
    micSpeakBtn: "Bolein (Mic)",
    micStopAskBtn: "Rokein & Puchein",
    micListeningBtn: "Sun Raha Hai...",
    advisorInputPlaceholder: "Apni fasal, keede, organic spray ya yojana ke baare mein puchein...",
    sendBtn: "Puchein",
    offlineAdvisorError: "Offline mode — naya sawaal puchne ke liye internet jodein. Purane jawab upar padh sakte hain.",
    micUnsupportedError: "Is browser mein mic support nahi hai. Kripya neeche likhein.",
    micShortError: "Awaaz chhoti thi, kripya poora sawaal bolein.",
    micDeniedError: "Mic permission nahi mili. Permission dein ya neeche likhein.",
    useLiveLocationShort: "Live Location",
    liveGpsTooltip: "Mera live GPS location use karein",
    chooseManuallyBtn: "Manually Chunein",
    liveWeatherBadgeLabel: "Live Mausam",
    advisorContextPrefix: "Active Khet Context",
    listeningStatus: "Listening... Saaf bolein",
    thinkingStatus: "Thinking... Jawab ban raha hai",
    stopSpeakingBtn: "Bolna Rokein",
    replayLastBtn: "Phir Se Suno",
    voiceUnclearRetry: "Awaaz saaf nahi aayi, dobara boliye.",
    cachedAnswerNote: "Saved cache se turant jawab (0 API call)",
    offlineFallbackNote: "Server vyast ya offline — aapke kshetra ke hisaab se saved guide",
    clearChatTooltip: "Saved chat history saaf karein",
    micBtnTooltip: "Bolkar kheti ka sawaal puchein",
    sendBtnTooltip: "Apna sawaal bhejein",
    speechFallbackInputHint: "Is browser mein voice input available nahi hai — neeche type karke puchein.",
    samplePrompts: [
      "Tamatar ke patte par bhure dhabbe hain, kya organic spray karein?",
      "1 acre khet ke liye Jeevamrit kaise banayein?",
      "Barish aane wali ho toh sinchai kab rokni chahiye?",
      "PM-KISAN aur Fasal Bima Yojana ka labh kaise lein?",
    ],

    guideHeading: "Kheti Calendar, Yojana & Organic Tips",
    guideSubtitle: "Offline-ready fasal timeline, sarkari yojana aur Jeevamrit banane ki vidhi.",
    tabCalendar: "Crop Calendar",
    tabYojana: "Sarkari Yojana",
    tabOrganic: "Organic & Jeevamrit",
    calendarTitle: "Buvai Se Katai Tak Fasal Timeline",
    calendarSubtitle: "Har charan ke kaam, organic khad aur sinchai ki zaroorat",
    paddyToggle: "Dhaan (Paddy)",
    wheatToggle: "Gehu (Wheat)",
    organicInputPrefix: "Organic Upay",
    waterNeedLabel: "Pani Ki Zaroorat",
    whoCanApplyLabel: "Kaun Apply Karein",
    documentsLabel: "Zaroori Kagaz",
    listenSchemeBtn: "Suno",
    jeevamritTitle: "Jeevamrit (1 Acre Natural Soil Tonic)",
    jeevamritSubtitle: "₹150 se kam kharch mein kenchue aur mitti ki taqat badhayein",
    listenRecipeBtn: "Recipe Suno",
    ingredientsTitle: "Samagri (1 Acre Ke Liye)",
    preparationTitle: "Banane Ki Vidhi",
    soilHealthTitle: "Mitti Swasthya & Organic Tips",

    impactHeading: "Field Log & Impact",
    impactSubtitle: "Har scan ka record — bacha paisa, pani, kam chemicals aur before/after tulna.",
    exportCsvBtn: "Export CSV",
    exportPdfBtn: "Export PDF",
    totalImpactTitle: "Kul Verified Khet Bachat",
    acresLabel: "acres",
    chartMoneyTitle: "Har Scan Par Paisa Bacha (₹)",
    chartMoneySubtitle: "Samay par organic upchar se bachi anumanit aay",
    chartResourcesTitle: "Pani Bacha (L) aur Chemicals Kam Hue (g)",
    chartResourcesSubtitle: "Har fasal scan par sansadhanon ki bachat",
    beforeAfterTitle: "Before / After Scan Comparison",
    beforeAfterSubtitle: "Do scans ke beech patte ka sudhar aur khatre ki tulna dekhein",
    beforeScanLabel: "Pehle",
    afterScanLabel: "Baad Mein",
    beforeTag: "PEHLA SCAN",
    afterTag: "BAAD KA SCAN",
    filterAll: "Sabhi",
    filterSearchPlaceholder: "Fasal, bimari ya zila khojein...",
    emptyLogTitle: "Abhi koi scan record nahi hai",
    emptyLogDesc: "Charts aur PDF report dekhne ke liye Fasal Doctor mein kisi patte ko scan karein.",
    firstScanBtn: "Pehla Fasal Scan Karein",
    noFilterMatch: "Is filter ke hisaab se koi scan nahi mila.",
    colCropDiagnosis: "Fasal & Diagnosis",
    colLocationDate: "Jagah & Dinank",
    colSeverity: "Gambhirta",
    colRemove: "Hatayein",
    pdfTitle: "KisanVision - Field Log & Bachat Report",
    pdfGenerated: "Generated",
    pdfTotalScans: "Total Scans",
    pdfMonitoredArea: "Monitored Area",
    pdfScanHistory: "Scan History",
    csvHeaders: [
      "Dinank",
      "Jagah",
      "Fasal",
      "Diagnosis",
      "Gambhirta",
      "Confidence %",
      "Acres",
      "Paisa Bacha (INR)",
      "Pani Bacha (L)",
      "Chemicals Kam (g)",
      "CO2e Bachat (kg)",
    ],
  },
};

export function getLocaleCode(lang: SupportedLanguage): string {
  return lang === "hi" ? "hi-IN" : "en-IN";
}

export function getSpeechLocale(lang: SupportedLanguage): "hi-IN" | "en-IN" {
  return lang === "en" ? "en-IN" : "hi-IN";
}

export function formatNum(n: number, lang: SupportedLanguage): string {
  return new Intl.NumberFormat(getLocaleCode(lang)).format(Math.round(n));
}

export function formatShortDate(iso: string, lang: SupportedLanguage): string {
  const d = new Date(iso.includes("T") ? iso : `${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(getLocaleCode(lang), {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(d);
}

export function formatDateTime(iso: string, lang: SupportedLanguage): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(getLocaleCode(lang), {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function translateSeverity(
  sev: "Healthy" | "Low" | "Moderate" | "High",
  lang: SupportedLanguage
): string {
  const dict = TRANSLATIONS[lang];
  if (sev === "Healthy") return dict.severityHealthy;
  if (sev === "Low") return dict.severityLow;
  if (sev === "Moderate") return dict.severityModerate;
  return dict.severityHigh;
}

export function translateProblemType(
  problemType:
    | "Disease"
    | "Pest"
    | "Nutrient Deficiency"
    | "Water Stress"
    | "Sunburn"
    | "Healthy"
    | "Unclear"
    | undefined,
  lang: SupportedLanguage
): string {
  const dict = TRANSLATIONS[lang];
  switch (problemType) {
    case "Disease":
      return dict.problemTypeDisease;
    case "Pest":
      return dict.problemTypePest;
    case "Nutrient Deficiency":
      return dict.problemTypeNutrient;
    case "Water Stress":
      return dict.problemTypeWater;
    case "Sunburn":
      return dict.problemTypeSunburn;
    case "Healthy":
      return dict.problemTypeHealthy;
    case "Unclear":
      return dict.problemTypeUnclear;
    default:
      return dict.problemTypeDisease;
  }
}

export function translateRisk(
  risk: "Low" | "Moderate" | "High",
  lang: SupportedLanguage
): string {
  const dict = TRANSLATIONS[lang];
  if (risk === "High") return dict.riskHigh;
  if (risk === "Moderate") return dict.riskModerate;
  return dict.riskLow;
}

export function translateIrrigationAction(
  action: "Skip Irrigation" | "Light Drip" | "Normal Irrigation" | "Mulch & Conserve",
  lang: SupportedLanguage
): string {
  const dict = TRANSLATIONS[lang];
  if (action === "Skip Irrigation") return dict.actionSkip;
  if (action === "Light Drip") return dict.actionDrip;
  if (action === "Mulch & Conserve") return dict.actionMulch;
  return dict.actionNormal;
}

export function translateTrend(
  trend: "Up" | "Steady" | "Down",
  lang: SupportedLanguage
): string {
  const dict = TRANSLATIONS[lang];
  if (trend === "Up") return dict.trendUp;
  if (trend === "Down") return dict.trendDown;
  return dict.trendSteady;
}

// Fully localized Crop Calendar (Paddy & Wheat)
export interface LocalizedStage {
  stage: string;
  window: string;
  tasks: string;
  organicInput: string;
  waterNeed: string;
}

export const LOCALIZED_CROP_CALENDAR: Record<
  SupportedLanguage,
  Record<"paddy" | "wheat", LocalizedStage[]>
> = {
  en: {
    paddy: [
      {
        stage: "1. Seed Treatment & Nursery",
        window: "June 1 – June 25",
        tasks: "Treat seeds with Trichoderma (4 g/kg) or Beejamrit before sowing nursery beds.",
        organicInput: "Beejamrit + 25 kg vermicompost in nursery bed",
        waterNeed: "Light daily moistening",
      },
      {
        stage: "2. Transplanting",
        window: "June 25 – July 20",
        tasks: "Transplant 21-day seedlings in lines (20 x 15 cm) for better airflow and fewer pests.",
        organicInput: "200 L/acre Jeevamrit with irrigation water",
        waterNeed: "2–3 cm shallow standing water",
      },
      {
        stage: "3. Tillering & Weeding",
        window: "July 20 – Aug 25",
        tasks: "Weed at 20 & 35 days; inspect leaves for blast spots or stem borer.",
        organicInput: "Neem oil (3 ml/L) preventive spray + Jeevamrit",
        waterNeed: "Alternate Wetting & Drying (saves 25% water)",
      },
      {
        stage: "4. Panicle & Flowering",
        window: "Sept 1 – Sept 30",
        tasks: "Keep soil evenly moist; avoid sprays during morning pollination.",
        organicInput: "10% sour buttermilk + Trichoderma if humid",
        waterNeed: "Critical moisture stage — 3 cm depth",
      },
      {
        stage: "5. Grain Filling & Harvest",
        window: "Oct 15 – Nov 15",
        tasks: "Drain water 12 days before harvest; cut when 85% grains turn golden.",
        organicInput: "Use Waste Decomposer on stubble (do not burn)",
        waterNeed: "Stop irrigation 10–12 days before harvest",
      },
    ],
    wheat: [
      {
        stage: "1. Field Prep & Sowing",
        window: "Nov 10 – Nov 30",
        tasks: "Use Zero-Till seed drill to retain moisture and cut diesel use by 40%.",
        organicInput: "Beejamrit seed coat + 2 tons compost per acre",
        waterNeed: "Pre-sowing palewa if soil is dry",
      },
      {
        stage: "2. CRI Stage — First Irrigation",
        window: "21 Days after sowing (Dec)",
        tasks: "Most critical stage. Do not delay first irrigation past day 25.",
        organicInput: "200 L Jeevamrit mixed into irrigation channel",
        waterNeed: "Light even irrigation (45–50 mm)",
      },
      {
        stage: "3. Tillering & Jointing",
        window: "40 – 65 Days (Jan)",
        tasks: "Check leaves weekly for yellow stripe rust during foggy mornings.",
        organicInput: "Neem cake top-dressing + sour buttermilk spray",
        waterNeed: "2nd irrigation at 45 days (skip if rain > 15 mm)",
      },
      {
        stage: "4. Heading & Milking",
        window: "80 – 105 Days (Feb – Early Mar)",
        tasks: "Watch for aphids and March heat waves; keep root zone cool.",
        organicInput: "Neem Astra spray in evening if aphids appear",
        waterNeed: "Light evening irrigation during warm spells",
      },
      {
        stage: "5. Maturity & Harvest",
        window: "March 25 – April 20",
        tasks: "Harvest when grains are hard (<12% moisture). Store with dry neem leaves.",
        organicInput: "Save straw/bhusa for mulch or fodder",
        waterNeed: "Stop irrigation 15 days before harvest",
      },
    ],
  },
  hi: {
    paddy: [
      {
        stage: "1. बीज उपचार और नर्सरी",
        window: "1 जून – 25 जून",
        tasks: "नर्सरी की बुवाई से पहले बीजों को ट्राइकोडर्मा (4 ग्राम/किग्रा) या बीजामृत से उपचारित करें।",
        organicInput: "बीजामृत + नर्सरी क्यारी में 25 किग्रा केंचुआ खाद",
        waterNeed: "प्रतिदिन हल्की नमी बनाए रखें",
      },
      {
        stage: "2. रोपाई (पौध लगाना)",
        window: "25 जून – 20 जुलाई",
        tasks: "21 दिन की पौध को कतार में (20 x 15 सेमी) लगाएं ताकि हवा चले और कीट कम लगें।",
        organicInput: "सिंचाई के पानी के साथ 200 लीटर/एकड़ जीवामृत",
        waterNeed: "2–3 सेमी हल्का खड़ा पानी",
      },
      {
        stage: "3. कल्ले फूटना और निराई",
        window: "20 जुलाई – 25 अगस्त",
        tasks: "20 और 35 दिन पर निराई करें; पत्तियों पर ब्लास्ट धब्बों या तना छेदक की जांच करें।",
        organicInput: "नीम का तेल (3 मिली/लीटर) छिड़काव + जीवामृत",
        waterNeed: "बारी-बारी गीला व सूखा रखें (25% पानी बचता है)",
      },
      {
        stage: "4. बाली निकलना और फूल आना",
        window: "1 सितंबर – 30 सितंबर",
        tasks: "खेत में समान नमी रखें; सुबह परागण के समय कोई छिड़काव न करें।",
        organicInput: "अधिक नमी में 10% खट्टी छाछ + ट्राइकोडर्मा",
        waterNeed: "महत्वपूर्ण नमी चरण — 3 सेमी पानी",
      },
      {
        stage: "5. दाना भरना और कटाई",
        window: "15 अक्टूबर – 15 नवंबर",
        tasks: "कटाई से 12 दिन पहले पानी निकाल दें; 85% दाने सुनहरे होने पर कटाई करें।",
        organicInput: "पराली न जलाएं — वेस्ट डीकंपोज़र से खाद बनाएं",
        waterNeed: "कटाई से 10–12 दिन पहले सिंचाई बंद करें",
      },
    ],
    wheat: [
      {
        stage: "1. खेत तैयारी और बुवाई",
        window: "10 नवंबर – 30 नवंबर",
        tasks: "ज़ीरो-टिल मशीन से बुवाई करें जिससे नमी बचे और डीज़ल खर्च 40% कम हो।",
        organicInput: "बीजामृत बीज उपचार + 2 टन गोबर/कंपोस्ट खाद प्रति एकड़",
        waterNeed: "मिट्टी सूखी हो तो बुवाई से पहले पलेवा करें",
      },
      {
        stage: "2. पहली सिंचाई (ताज मूल अवस्था)",
        window: "बुवाई के 21 दिन बाद (दिसंबर)",
        tasks: "सबसे महत्वपूर्ण अवस्था! 25 दिन से पहले पहली सिंचाई ज़रूर करें।",
        organicInput: "सिंचाई की नाली में 200 लीटर जीवामृत चलाएं",
        waterNeed: "हल्की समान सिंचाई (45–50 मिमी)",
      },
      {
        stage: "3. कल्ले और गाँठ बनना",
        window: "40 – 65 दिन (जनवरी)",
        tasks: "कोहरे के मौसम में हर सप्ताह पत्तियों पर पीला रतुआ (येलो रस्ट) की जांच करें।",
        organicInput: "नीम खली का छिड़काव + खट्टी छाछ का स्प्रे",
        waterNeed: "45 दिन पर दूसरी सिंचाई (15 मिमी बारिश हो तो रोकें)",
      },
      {
        stage: "4. बाली निकलना और दूधिया अवस्था",
        window: "80 – 105 दिन (फरवरी – मार्च)",
        tasks: "माहू (एफिड) और मार्च की अचानक गर्मी पर नज़र रखें; मिट्टी ठंडी रखें।",
        organicInput: "माहू दिखे तो शाम को नीमास्त्र का छिड़काव करें",
        waterNeed: "गर्म दिनों में शाम को हल्की सिंचाई",
      },
      {
        stage: "5. पकना और कटाई",
        window: "25 मार्च – 20 अप्रैल",
        tasks: "दाने सख्त (<12% नमी) होने पर कटाई करें। सूखी नीम की पत्तियों के साथ भंडारण करें।",
        organicInput: "भूसा पशुओं के चारे या मल्चिंग के लिए रखें",
        waterNeed: "कटाई से 15 दिन पहले सिंचाई बंद करें",
      },
    ],
  },
  hinglish: {
    paddy: [
      {
        stage: "1. Beej Upchar & Nursery",
        window: "1 June – 25 June",
        tasks: "Nursery buvai se pehle beej ko Trichoderma (4 g/kg) ya Beejamrit se upcharit karein.",
        organicInput: "Beejamrit + nursery mein 25 kg vermicompost",
        waterNeed: "Roz halki nami banayein",
      },
      {
        stage: "2. Ropai (Transplanting)",
        window: "25 June – 20 July",
        tasks: "21 din ki paudh ko line mein (20 x 15 cm) lagayein taki hawa chale aur keede kam lagein.",
        organicInput: "Sinchai ke pani ke saath 200 L/acre Jeevamrit",
        waterNeed: "2–3 cm halka khada pani",
      },
      {
        stage: "3. Kalle Footna & Nirai",
        window: "20 July – 25 Aug",
        tasks: "20 aur 35 din par nirai karein; patton par blast dhabbe ya tana chedak dekhein.",
        organicInput: "Neem oil (3 ml/L) spray + Jeevamrit",
        waterNeed: "Alternate Wetting & Drying (25% pani bachta hai)",
      },
      {
        stage: "4. Baali Nikalna & Phool Aana",
        window: "1 Sept – 30 Sept",
        tasks: "Khet mein barabar nami rakhein; subah phool aate samay spray na karein.",
        organicInput: "Zyada nami mein 10% khatti chhachh + Trichoderma",
        waterNeed: "Zaroori nami samay — 3 cm pani",
      },
      {
        stage: "5. Dana Bharna & Katai",
        window: "15 Oct – 15 Nov",
        tasks: "Katai se 12 din pehle pani nikal dein; 85% dane sunahre hone par katai karein.",
        organicInput: "Parali na jalayein — Waste Decomposer se khad banayein",
        waterNeed: "Katai se 10–12 din pehle sinchai band karein",
      },
    ],
    wheat: [
      {
        stage: "1. Khet Taiyari & Buvai",
        window: "10 Nov – 30 Nov",
        tasks: "Zero-Till machine se buvai karein jisse nami bache aur diesel kharch 40% kam ho.",
        organicInput: "Beejamrit beej upchar + 2 ton compost per acre",
        waterNeed: "Mitti sookhi ho toh pehle palewa karein",
      },
      {
        stage: "2. Pehli Sinchai (CRI Stage)",
        window: "Buvai ke 21 din baad (Dec)",
        tasks: "Sabse zaroori samay! 25 din se pehle pehli sinchai zaroor karein.",
        organicInput: "Sinchai nali mein 200 L Jeevamrit chalayein",
        waterNeed: "Halki barabar sinchai (45–50 mm)",
      },
      {
        stage: "3. Kalle & Gaanth Banna",
        window: "40 – 65 Din (Jan)",
        tasks: "Kohre mein har hafte patton par peela ratua (yellow rust) check karein.",
        organicInput: "Neem khali + khatti chhachh ka spray",
        waterNeed: "45 din par doosri sinchai (barish > 15 mm ho toh rokein)",
      },
      {
        stage: "4. Baali & Doodhiya Awastha",
        window: "80 – 105 Din (Feb – Mar)",
        tasks: "Mahoo (aphids) aur March ki garmi par nazar rakhein; mitti thandi rakhein.",
        organicInput: "Mahoo dikhe toh shaam ko Neem Astra spray karein",
        waterNeed: "Garm dinon mein shaam ko halki sinchai",
      },
      {
        stage: "5. Pakna & Katai",
        window: "25 March – 20 April",
        tasks: "Dane sakht (<12% nami) hone par katai karein. Sookhi neem patti ke saath store karein.",
        organicInput: "Bhusa chare ya mulching ke liye rakhein",
        waterNeed: "Katai se 15 din pehle sinchai band karein",
      },
    ],
  },
};

export interface LocalizedYojana {
  id: string;
  name: string;
  benefit: string;
  whoCanApply: string;
  documents: string;
  portal: string;
  voiceNote: string;
}

export const LOCALIZED_YOJANA: Record<SupportedLanguage, LocalizedYojana[]> = {
  en: [
    {
      id: "pm-kisan",
      name: "PM-KISAN Samman Nidhi",
      benefit: "₹6,000 per year directly in bank (3 installments of ₹2,000)",
      whoCanApply: "All landholding farmer families with completed e-KYC",
      documents: "Aadhaar, Land Record (Khatauni), Bank Account",
      portal: "pmkisan.gov.in",
      voiceNote:
        "Under PM Kisan Samman Nidhi, eligible farmers receive 6,000 rupees per year directly into their bank account. Keep your e-KYC updated at pmkisan.gov.in or your nearest CSC center.",
    },
    {
      id: "pmfby",
      name: "PM Fasal Bima Yojana (PMFBY)",
      benefit: "Low-premium crop insurance: 2% Kharif, 1.5% Rabi against flood, drought, or pest loss",
      whoCanApply: "Loanee and non-loanee farmers including sharecroppers",
      documents: "Aadhaar, Bank Passbook, Sowing Certificate / Land Paper",
      portal: "pmfby.gov.in",
      voiceNote:
        "PM Fasal Bima Yojana covers crop losses from floods, droughts, or pests at just 1.5 to 2 percent premium. Report any field damage within 72 hours on helpline 14447.",
    },
    {
      id: "soil-health",
      name: "Soil Health Card & Organic Farming (PKVY)",
      benefit: "Free soil testing plus organic cluster support up to ₹31,500 per hectare",
      whoCanApply: "Small and marginal farmers joining organic clusters",
      documents: "Aadhaar, Land Record, KVK / Block Agriculture Registration",
      portal: "soilhealth.dac.gov.in",
      voiceNote:
        "Get a free Soil Health Card from your district KVK or agriculture office to cut fertilizer waste and qualify for organic farming cluster subsidies.",
    },
    {
      id: "drip-subsidy",
      name: "Per Drop More Crop (Micro-Irrigation Subsidy)",
      benefit: "55% to 75% subsidy on Drip and Sprinkler irrigation systems",
      whoCanApply: "Small, marginal, and general farmers with an irrigation source",
      documents: "Aadhaar, Land Record, Bank Details, State DBT Farmer ID",
      portal: "pmksy.gov.in",
      voiceNote:
        "Under Per Drop More Crop, farmers receive 55 to 75 percent government subsidy for drip and sprinkler irrigation, cutting water use by up to 40 percent.",
    },
  ],
  hi: [
    {
      id: "pm-kisan",
      name: "पीएम-किसान सम्मान निधि",
      benefit: "हर साल ₹6,000 सीधे बैंक खाते में (₹2,000 की 3 किश्तें)",
      whoCanApply: "सभी भूमिधारक किसान परिवार जिनका ई-केवाईसी पूरा हो",
      documents: "आधार कार्ड, भूमि दस्तावेज़ (खतौनी), बैंक खाता",
      portal: "pmkisan.gov.in",
      voiceNote:
        "पीएम किसान सम्मान निधि के तहत हर साल छह हजार रुपये सीधे बैंक खाते में मिलते हैं। अपना ई-केवाईसी pmkisan.gov.in या नज़दीकी सीएससी केंद्र पर अपडेट रखें।",
    },
    {
      id: "pmfby",
      name: "प्रधानमंत्री फसल बीमा योजना",
      benefit: "कम प्रीमियम बीमा: खरीफ 2%, रबी 1.5% — बाढ़, सूखा या कीट नुकसान पर सुरक्षा",
      whoCanApply: "ऋणी, गैर-ऋणी और बटाईदार सभी किसान",
      documents: "आधार, बैंक पासबुक, बुवाई प्रमाण पत्र या ज़मीन का कागज़",
      portal: "pmfby.gov.in",
      voiceNote:
        "प्रधानमंत्री फसल बीमा योजना में मात्र डेढ़ से दो प्रतिशत प्रीमियम पर फसल का बीमा होता है। नुकसान होने पर 72 घंटे के भीतर 14447 पर सूचना दें।",
    },
    {
      id: "soil-health",
      name: "मृदा स्वास्थ्य कार्ड और जैविक खेती (पीकेवीवाई)",
      benefit: "निःशुल्क मिट्टी जाँच + जैविक खेती क्लस्टर पर ₹31,500 प्रति हेक्टेयर तक सहायता",
      whoCanApply: "जैविक खेती समूह से जुड़ने वाले छोटे व सीमांत किसान",
      documents: "आधार, भूमि अभिलेख, कृषि विज्ञान केंद्र या प्रखंड पंजीकरण",
      portal: "soilhealth.dac.gov.in",
      voiceNote:
        "नज़दीकी कृषि विज्ञान केंद्र से मुफ़्त मिट्टी जाँच कार्ड बनवाएं। इससे खाद का अनावश्यक खर्च घटता है और जैविक खेती पर सरकारी अनुदान मिलता है।",
    },
    {
      id: "drip-subsidy",
      name: "प्रति बूंद अधिक फसल (ड्रिप व स्प्रिंकलर सब्सिडी)",
      benefit: "ड्रिप और स्प्रिंकलर सिंचाई प्रणाली पर 55% से 75% तक सरकारी अनुदान",
      whoCanApply: "सिंचाई स्रोत वाले छोटे, सीमांत और सामान्य किसान",
      documents: "आधार, ज़मीन का कागज़, बैंक विवरण, राज्य डीबीटी किसान आईडी",
      portal: "pmksy.gov.in",
      voiceNote:
        "ड्रिप और स्प्रिंकलर सिंचाई लगवाने पर 55 से 75 प्रतिशत तक सरकारी सब्सिडी मिलती है, जिससे 40 प्रतिशत तक पानी की बचत होती है।",
    },
  ],
  hinglish: [
    {
      id: "pm-kisan",
      name: "PM-KISAN Samman Nidhi",
      benefit: "Har saal ₹6,000 seedhe bank khate mein (₹2,000 ki 3 kisht)",
      whoCanApply: "Sabhi zameen wale kisan parivar jinka e-KYC poora hai",
      documents: "Aadhaar, Zameen ka kagaz (Khatauni), Bank Account",
      portal: "pmkisan.gov.in",
      voiceNote:
        "PM Kisan Samman Nidhi ke tahat har saal 6000 rupaye seedhe bank khate mein milte hain. Apna e-KYC pmkisan.gov.in ya nazdeeki CSC center par update rakhein.",
    },
    {
      id: "pmfby",
      name: "PM Fasal Bima Yojana (PMFBY)",
      benefit: "Kam premium bima: Kharif 2%, Rabi 1.5% — baadh, sookha ya keet nuksan par bima",
      whoCanApply: "Karz wale, bina karz wale aur bataidar sabhi kisan",
      documents: "Aadhaar, Bank Passbook, Buvai Praman Patra / Zameen Kagaz",
      portal: "pmfby.gov.in",
      voiceNote:
        "Fasal Bima Yojana mein sirf 1.5 se 2 pratishat premium par bima milta hai. Nuksan hone par 72 ghante ke andar 14447 par call karke report karein.",
    },
    {
      id: "soil-health",
      name: "Soil Health Card & Organic Subsidy (PKVY)",
      benefit: "Muft mitti jaanch + organic farming cluster par ₹31,500/hectare tak sahayata",
      whoCanApply: "Organic kheti cluster se judne wale chhote kisan",
      documents: "Aadhaar, Zameen Kagaz, KVK ya Block Krishi Registration",
      portal: "soilhealth.dac.gov.in",
      voiceNote:
        "Nazdeeki KVK ya Krishi Vibhag se muft mitti jaanch card banwayein. Isse khad ka kharch kam hota hai aur jaivik kheti par subsidy milti hai.",
    },
    {
      id: "drip-subsidy",
      name: "Per Drop More Crop (Drip & Sprinkler Subsidy)",
      benefit: "Drip aur Sprinkler sinchai par 55% se 75% tak sarkari subsidy",
      whoCanApply: "Sinchai suvidha wale chhote, seemant aur samanya kisan",
      documents: "Aadhaar, Zameen Kagaz, Bank Details, State DBT Farmer ID",
      portal: "pmksy.gov.in",
      voiceNote:
        "Drip aur sprinkler sinchai lagwane par 55 se 75 pratishat sarkari subsidy milti hai, jisse 40 pratishat tak pani bachta hai.",
    },
  ],
};

export const LOCALIZED_JEEVAMRIT: Record<
  SupportedLanguage,
  {
    ingredients: Array<{ item: string; qty: string }>;
    steps: string[];
    voiceSummary: string;
    soilTips: Array<{ title: string; detail: string }>;
  }
> = {
  en: {
    ingredients: [
      { item: "Desi Cow Dung", qty: "10 kg" },
      { item: "Desi Cow Urine", qty: "10 Liters" },
      { item: "Dark Chemical-Free Jaggery", qty: "2 kg" },
      { item: "Pulse Flour (Besan)", qty: "2 kg" },
      { item: "Fertile Bund Soil", qty: "100 g" },
      { item: "Clean Water", qty: "200 L drum" },
    ],
    steps: [
      "Mix all ingredients in a 200 L drum kept in shade (avoid direct harsh sunlight).",
      "Stir clockwise for 2 minutes every morning and evening with a wooden stick.",
      "Cover with breathable cotton or jute cloth and ferment for 48 hours (72 hrs in winter).",
      "Use within 7 days: pour into irrigation channels or filter and spray 10% solution.",
    ],
    voiceSummary:
      "To prepare Jeevamrit for one acre, mix 10 kg desi cow dung, 10 liters cow urine, 2 kg jaggery, 2 kg pulse flour, and a handful of bund soil in 200 liters of water in the shade. Stir clockwise twice daily for 48 hours, then apply with irrigation water.",
    soilTips: [
      {
        title: "Crop Residue Mulching",
        detail: "Spread 3–4 inches of straw between rows to cut irrigation need by 30% and suppress weeds.",
      },
      {
        title: "Pulse Crop Rotation",
        detail: "Grow Moong, Urad, or Gram after cereals to fix natural nitrogen and cut urea costs by 25%.",
      },
      {
        title: "Neem Astra Bio-Pesticide",
        detail: "Soak 5 kg crushed Neem leaves + 5 L cow urine + 1 kg cow dung in 100 L water for 48 hrs. Filter and spray.",
      },
      {
        title: "Stop Stubble Burning",
        detail: "Spray Waste Decomposer (₹20 bottle) on stubble to turn crop residue into rich compost in 20 days.",
      },
    ],
  },
  hi: {
    ingredients: [
      { item: "देसी गाय का ताज़ा गोबर", qty: "10 किग्रा" },
      { item: "देसी गाय का गोमूत्र", qty: "10 लीटर" },
      { item: "काला / देसी गुड़", qty: "2 किग्रा" },
      { item: "दाल का आटा (बेसन)", qty: "2 किग्रा" },
      { item: "मेड़ की उपजाऊ मिट्टी", qty: "100 ग्राम" },
      { item: "साफ़ पानी", qty: "200 लीटर ड्रम" },
    ],
    steps: [
      "सभी सामग्री को छाया में रखे 200 लीटर के प्लास्टिक ड्रम में अच्छी तरह मिलाएं।",
      "हर सुबह और शाम लकड़ी के डंडे से 2 मिनट तक घड़ी की दिशा में घुमाएं।",
      "ड्रम को सूती कपड़े या बोरी से ढक दें और 48 घंटे (सर्दी में 72 घंटे) तक किण्वित होने दें।",
      "7 दिनों के अंदर सिंचाई के पानी के साथ खेत में चलाएं या छानकर 10% घोल का छिड़काव करें।",
    ],
    voiceSummary:
      "एक एकड़ के लिए जीवामृत बनाने हेतु 200 लीटर पानी में 10 किलो देसी गोबर, 10 लीटर गोमूत्र, 2 किलो गुड़, 2 किलो बेसन और एक मुट्ठी मेड़ की मिट्टी मिलाएं। छाया में रखकर सुबह-शाम घड़ी की दिशा में हिलाएं। 48 घंटे में जीवामृत तैयार हो जाता है।",
    soilTips: [
      {
        title: "पुआल / भूसे से मल्चिंग",
        detail: "कतारों के बीच 3–4 इंच पुआल बिछाएं — इससे 30% पानी बचता है और खरपतवार रुकते हैं।",
      },
      {
        title: "दलहनी फसल चक्र",
        detail: "धान या गेहूँ के बाद मूंग, उड़द या चना उगाएं — मिट्टी में प्राकृतिक नाइट्रोजन बढ़ती है और यूरिया खर्च 25% घटता है।",
      },
      {
        title: "नीमास्त्र जैविक कीटनाशक",
        detail: "5 किग्रा कुटी नीम पत्तियाँ + 5 लीटर गोमूत्र + 1 किग्रा गोबर को 100 लीटर पानी में 48 घंटे भिगोएं, फिर छानकर छिड़कें।",
      },
      {
        title: "पराली न जलाएं",
        detail: "₹20 के वेस्ट डीकंपोज़र का छिड़काव कर 20 दिनों में पराली को उपजाऊ जैविक खाद में बदलें।",
      },
    ],
  },
  hinglish: {
    ingredients: [
      { item: "Desi Cow Dung (Gobar)", qty: "10 kg" },
      { item: "Desi Cow Urine (Gomutra)", qty: "10 Liters" },
      { item: "Desi Gud (Jaggery)", qty: "2 kg" },
      { item: "Besan (Pulse Flour)", qty: "2 kg" },
      { item: "Medh ki upjau mitti", qty: "100 g" },
      { item: "Saaf Pani", qty: "200 L drum" },
    ],
    steps: [
      "Saari samagri ko chhaon mein rakhe 200 L plastic drum mein achhe se milayein.",
      "Har subah aur shaam lakdi ke dande se 2 minute tak ghadi ki disha mein hilayein.",
      "Drum ko sooti kapde ya bori se dhak dein aur 48 ghante (sardi mein 72 ghante) rakhein.",
      "7 din ke andar sinchai ke pani ke saath chalayein ya chhankar 10% ghol spray karein.",
    ],
    voiceSummary:
      "Ek acre ke liye Jeevamrit banane ke liye 200 liter paani mein 10 kilo desi gobar, 10 liter gomutra, 2 kilo gud, 2 kilo besan aur ek mutthi medh ki mitti milayein. Chhaon mein rakh kar subah shaam hilayein. 48 ghante mein Jeevamrit taiyar ho jata hai.",
    soilTips: [
      {
        title: "Pual / Bhusa Mulching",
        detail: "Katar ke beech 3–4 inch pual bichhayein — isse 30% pani bachta hai aur kharpatwar rukte hain.",
      },
      {
        title: "Dalhan Fasal Chakkar",
        detail: "Dhaan ya Gehu ke baad Moong, Urad ya Chana ugayein — urea kharch 25% kam hota hai.",
      },
      {
        title: "Neem Astra Bio-Pesticide",
        detail: "5 kg kuti Neem patti + 5 L gomutra + 1 kg gobar ko 100 L pani mein 48 ghante bhigoyein, chhankar spray karein.",
      },
      {
        title: "Parali Na Jalayein",
        detail: "₹20 ke Waste Decomposer ka spray karke 20 din mein parali ko upjau khad mein badlein.",
      },
    ],
  },
};
