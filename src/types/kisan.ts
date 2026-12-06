export type SupportedLanguage = "en" | "hi" | "hinglish";

export type WorkspaceTab =
  | "doctor"
  | "fasal"
  | "keet"
  | "soil"
  | "kharch"
  | "climate"
  | "mandi"
  | "advisor"
  | "guide"
  | "impact";

export interface LocalizedText {
  en: string;
  hi: string;
  hinglish: string;
}

export interface OrganicTreatment {
  name: string;
  dosage: string;
  preparation: string;
  frequency: string;
  estimatedCostInr: number;
}

export interface SustainabilityImpact {
  waterSavedLitersPerAcre: number;
  chemicalPesticideAvoidedGramsPerAcre: number;
  estimatedYieldProtectedPercent: number;
  estimatedIncomeProtectedInrPerAcre: number;
  co2eAvoidedKgPerAcre: number;
}

export type ProblemType =
  | "Disease"
  | "Pest"
  | "Nutrient Deficiency"
  | "Water Stress"
  | "Sunburn"
  | "Healthy"
  | "Unclear";

export interface AlternatePossibility {
  name: string;
  probabilityPercent: number;
  note: string;
}

export interface ChemicalOption {
  needed: boolean;
  medicineName: string;
  dosage: string;
  preHarvestSafetyGap: string;
  safetyWarning: string;
}

export interface CropDiagnosis {
  cropName: string;
  plantConfidencePercent?: number;
  plantPartShown?: string;
  conditionName: string;
  problemType?: ProblemType;
  scientificName: string;
  isHealthy: boolean;
  isPhotoClear?: boolean;
  imageQualityNote?: string;
  photoTips?: string[];
  severity: "Healthy" | "Low" | "Moderate" | "High";
  confidencePercent: number;
  alternatePossibilities?: AlternatePossibility[];
  visualSymptoms: string[];
  whyItHappened?: string;
  spreadAndRisk?: string;
  immediateAction: string;
  organicTreatments: OrganicTreatment[];
  chemicalOption?: ChemicalOption;
  lowCostConventionalBackup: string;
  nutrientCorrection?: string;
  irrigationGuidance: string;
  pruningAndSanitation?: string;
  preventionSteps: string[];
  recoveryTimeline?: string;
  rescanAfterDays?: number;
  estimatedTotalCostInr?: number;
  voiceSummary: string;
  sustainabilityImpact: SustainabilityImpact;
}

export interface SavedScanRecord {
  id: string;
  scannedAt: string;
  location: string;
  acreage: number;
  language: SupportedLanguage;
  imageUrl: string;
  diagnosis: CropDiagnosis;
  treatmentDone?: boolean;
  treatmentDoneAt?: string;
  rescanDueAt?: string;
  primaryTreatmentSummary?: string;
}

export interface SampleLeafSpecimen {
  id: string;
  cropKey: string;
  cropLabel: LocalizedText;
  fieldNote: LocalizedText;
  imageUrl: string;
}

export interface KvkInfo {
  centerName: string;
  address: string;
  timings: string;
  services: string;
}

export interface FarmLocation {
  stateCode: string;
  stateName: string;
  district: string;
  village?: string;
  latitude: number;
  longitude: number;
  soilType: string;
}

export interface WeatherCurrent {
  tempC: number;
  humidityPercent: number;
  precipMm: number;
  windKmh: number;
}

export interface WeatherDay {
  date: string;
  tempMax: number;
  tempMin: number;
  precipSumMm: number;
  precipProbPercent: number;
  evapotranspirationMm: number;
  windMaxKmh: number;
}

export interface IrrigationDayPlan {
  dayLabel: string;
  action:
    | "Skip Irrigation"
    | "Light Drip"
    | "Normal Irrigation"
    | "Mulch & Conserve";
  recommendedMm: number;
  reason: string;
}

export interface ClimateAdvisory {
  riskLevel: "Low" | "Moderate" | "High";
  fungalRiskSummary: string;
  heatStressAlert: string;
  bestSprayWindow: string;
  estimatedWeeklyWaterSavedPercent: number;
  irrigationPlan: IrrigationDayPlan[];
  climateSmartTips: string[];
  voiceBrief: string;
}

export interface ClimateAdvisoryResponse {
  weather: {
    current: WeatherCurrent;
    daily: WeatherDay[];
  };
  advisory: ClimateAdvisory;
  fetchedAt?: string;
}

export interface MandiPriceEntry {
  crop: string;
  variety: string;
  mandi: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  trend: "Up" | "Steady" | "Down";
}

export interface MandiBhavData {
  location: string;
  stateName: string;
  isStateFallback?: boolean;
  updatedAt: string;
  marketTip: string;
  entries: MandiPriceEntry[];
}

export interface AdvisorMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: string;
}

// --- 1. FASAL SALAH (CROP RECOMMENDATION) ---
export type FarmSeason = "Kharif" | "Rabi" | "Zaid";
export type WaterAvailability = "rain-fed" | "tube-well" | "canal";

export interface FasalCropRecommendation {
  cropName: string;
  expectedYieldPerAcre: string;
  approxCostPerAcreInr: number;
  expectedIncomePerAcreInr: number;
  expectedProfitPerAcreInr: number;
  sowingWindow: string;
  harvestWindow: string;
  riskLevel: "Low" | "Moderate" | "High";
  whyThisCrop: string;
}

export interface FasalSalahResult {
  season: FarmSeason;
  waterAvailability: WaterAvailability;
  locationSummary: string;
  crops: FasalCropRecommendation[];
  voiceSummary: string;
  generatedAt?: string;
}

// --- 2. KEET (INSECT) PEHCHAN ---
export type InsectVerdict = "Harmful" | "Beneficial" | "Neutral";

export interface KeetDiagnosis {
  insectName: string;
  scientificName: string;
  verdict: InsectVerdict;
  isPhotoClear: boolean;
  confidencePercent: number;
  alternatePossibilities: AlternatePossibility[];
  cropsAttacked: string[];
  damageCaused: string;
  lifeCycleShort: string;
  organicControls: string[];
  chemicalOption: ChemicalOption;
  preventionSteps: string[];
  photoTips: string[];
  voiceSummary: string;
}

// --- 3. SOIL HEALTH CARD READER ---
export type SoilParameterKey =
  | "n"
  | "p"
  | "k"
  | "ph"
  | "oc"
  | "ec"
  | "zinc"
  | "sulphur"
  | "iron";

export type SoilRating = "Low" | "Medium" | "High";

export interface SoilHealthValues {
  n: number | null;
  p: number | null;
  k: number | null;
  ph: number | null;
  oc: number | null;
  ec: number | null;
  zinc: number | null;
  sulphur: number | null;
  iron: number | null;
}

export interface FertilizerPlanItem {
  fertilizer: string;
  qtyPerAcre: string;
  timing: string;
}

export interface SoilHealthPlan {
  cropName: string;
  deficiencies: string[];
  fertilizerPlan: FertilizerPlanItem[];
  organicAlternatives: string[];
  voiceSummary: string;
  generatedAt?: string;
}

export interface SavedSoilProfile {
  values: SoilHealthValues;
  summary: string;
  updatedAt: string;
}

// --- 4. KHARCH-MUNAFA TRACKER ---
export type KharchCategory =
  | "seed"
  | "fertilizer"
  | "pesticide"
  | "labour"
  | "irrigation"
  | "machinery"
  | "transport"
  | "other"
  | "sale_income";

export interface KharchEntry {
  id: string;
  category: KharchCategory;
  date: string; // YYYY-MM-DD
  crop: string;
  season: FarmSeason;
  amount: number;
  note: string;
  createdAt: string;
}

export interface KharchSummary {
  totalExpense: number;
  totalIncome: number;
  netProfit: number;
  costPerAcre: number;
  entryCount: number;
}

