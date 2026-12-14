export type LanguageCode =
  | "en"
  | "as"
  | "bn"
  | "brx"
  | "doi"
  | "gu"
  | "hi"
  | "kn"
  | "ks"
  | "kok"
  | "mai"
  | "ml"
  | "mni"
  | "mr"
  | "ne"
  | "or"
  | "pa"
  | "sa"
  | "sat"
  | "sd"
  | "ta"
  | "te"
  | "ur";

export type Language = LanguageCode;

export type AppSection =
  | "home"
  | "dashboard"
  | "chat"
  | "crop-doctor"
  | "weather"
  | "mandi"
  | "agriculture"
  | "schemes"
  | "education"
  | "healthcare"
  | "services"
  | "state-hub"
  | "about"
  | "offline"
  | "admin";

export type AppView = "landing" | "dashboard";

export interface BilingualText {
  en: string;
  ta: string;
  [key: string]: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  sources?: GroundingSource[];
  officialPortals?: GroundingSource[];
  grounded?: boolean;
  timestamp: string;
  error?: boolean;
  retryPrompt?: string;
}

export interface VerifiedResource {
  id: string;
  section: "agriculture" | "schemes" | "education" | "services";
  stateCode?: string; // "ALL" or omitted for pan-India; 2-letter code if state-specific
  category: string;
  categoryLabel: BilingualText;
  title: BilingualText;
  authority: BilingualText;
  summary: BilingualText;
  highlights: {
    en: string[];
    ta: string[];
  };
  helpline?: string;
  officialUrl: string;
  sourceLabel: string;
  aiPrompt: BilingualText;
}

export interface FarmerProfile {
  name: string;
  stateCode: string;
  cityOrVillage: string;
  primaryCrops: string;
  landAcres: string;
  soilType: string;
}

export interface CropDiagnosisReport {
  id: string;
  cropName: string;
  conditionTitle: string;
  severity: "low" | "moderate" | "high" | "uncertain";
  observations: string;
  immediateActions: string[];
  organicAndIpm: string[];
  preventiveSteps: string[];
  cautionNote: string;
  languageName: string;
  createdAt: string;
  imagePreview?: string;
}

export interface WeatherForecastData {
  placeName: string;
  latitude: number;
  longitude: number;
  timezone: string;
  fetchedAt: string;
  sourceName: string;
  sourceUrl: string;
  current: {
    temperatureC: number;
    humidityPct: number;
    precipitationMm: number;
    windKmh: number;
    weatherCode: number;
  };
  daily: Array<{
    date: string;
    tempMaxC: number;
    tempMinC: number;
    precipSumMm: number;
    precipProbPct: number;
    weatherCode: number;
  }>;
}

export interface NearbyServicePlace {
  id: string;
  name: string;
  category: string;
  displayAddress: string;
  lat: number;
  lon: number;
  distanceKm: number;
  osmUrl: string;
}

export interface SavedOfflineItem {
  id: string;
  type: "scheme" | "agriculture" | "education" | "service" | "crop-doctor" | "weather" | "ai-note";
  title: string;
  subtitle?: string;
  body: string;
  url?: string;
  savedAt: string;
}

export interface StateServiceItem {
  id: string;
  stateCode: string;
  stateName: string;
  officialStatePortal: string;
  eGovernancePortal: string;
  eGovernanceName: string;
  agriculturePortal: string;
  agricultureDeptName: string;
  scholarshipOrSkillPortal: string;
  healthOrWelfarePortal: string;
  helplines: string;
  lastVerifiedDate: string;
  sourceName: string;
}

export interface DbSchemeRecord {
  id: string;
  name: string;
  scope: "central" | "state" | "ut";
  stateCode: string;
  category:
    | "agriculture"
    | "education"
    | "employment"
    | "women_child"
    | "healthcare"
    | "housing_finance"
    | "student_welfare";
  description: string;
  benefits: string;
  eligibility: string;
  requiredDocuments: string[];
  applicationProcedure: string;
  statusLink?: string;
  officialWebsite: string;
  helpline?: string;
  lastVerifiedDate: string;
  sourceName: string;
  sourceUrl: string;
  verified: boolean;
  outdated?: boolean;
}

export interface OfficialSourceItem {
  id: string;
  name: string;
  domain: string;
  url: string;
  category: string;
  apiAccessType: "public_api" | "key_required_api" | "web_portal_only";
  notes: string;
  lastVerifiedDate: string;
  lastCheckedAt?: string;
  lastHttpStatus?: number | null;
  reachabilityStatus: "verified" | "unavailable" | "pending_integration" | "key_required" | "unchecked";
}
