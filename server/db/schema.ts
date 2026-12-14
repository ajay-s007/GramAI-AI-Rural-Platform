export type SchemeScope = "central" | "state" | "ut";

export type SchemeCategory =
  | "agriculture"
  | "education"
  | "employment"
  | "women_child"
  | "healthcare"
  | "housing_finance"
  | "student_welfare";

export interface StateRecord {
  code: string;
  name: string;
  capital: string;
  region: "North" | "South" | "East" | "West" | "Central" | "Northeast";
  officialPortal: string;
  lastVerifiedDate: string;
}

export interface UnionTerritoryRecord {
  code: string;
  name: string;
  capital: string;
  officialPortal: string;
  lastVerifiedDate: string;
}

export interface StateServiceRecord {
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

export interface LanguageRecord {
  code: string;
  englishName: string;
  nativeName: string;
  speechLocale: string;
  scheduledIndian: boolean;
}

export interface StateLanguageRecord {
  id: string;
  stateCode: string;
  languageCode: string;
  priorityOrder: number;
  isOfficial: boolean;
}

export interface SchemeRecord {
  id: string;
  name: string;
  scope: SchemeScope;
  stateCode: string; // "ALL" for central, or State/UT code
  category: SchemeCategory;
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

export interface AgricultureKnowledgeRecord {
  id: string;
  topic:
    | "soil_health"
    | "fertilizer_irrigation"
    | "pest_disease"
    | "organic_farming"
    | "crop_insurance"
    | "subsidies"
    | "livestock_fisheries"
    | "kvk_training";
  title: string;
  regionOrStates: string[]; // ["ALL"] or state codes
  season: "All Seasons" | "Kharif" | "Rabi" | "Zaid";
  summary: string;
  verifiedGuidance: string[];
  officialWebsite: string;
  helpline?: string;
  sourceName: string;
  sourceUrl: string;
  lastVerifiedDate: string;
  verified: boolean;
}

export interface CropInformationRecord {
  id: string;
  cropName: string;
  seasons: string[];
  majorStates: string[]; // State codes
  soilPreference: string;
  sowingWindow: string;
  irrigationNotes: string;
  nutrientNotes: string;
  pestWatch: string;
  sourceName: string;
  sourceUrl: string;
  lastVerifiedDate: string;
}

export interface MandiPriceRecord {
  id: string;
  stateName: string;
  market: string;
  commodity: string;
  minPriceInr: number | null;
  maxPriceInr: number | null;
  modalPriceInr: number | null;
  arrivalDate: string;
  sourceName: string;
  sourceUrl: string;
  fetchedAt: string;
}

export interface WeatherCacheRecord {
  id: string;
  stateCode: string;
  placeName: string;
  latitude: number;
  longitude: number;
  temperatureC: number;
  humidityPct: number;
  precipitationMm: number;
  windKmh: number;
  weatherCode: number;
  sourceName: string;
  sourceUrl: string;
  fetchedAt: string;
}

export interface EducationSchemeRecord {
  id: string;
  title: string;
  subType:
    | "scholarship"
    | "government_college"
    | "skill_development"
    | "competitive_exam";
  stateCode: string; // "ALL" or State/UT code
  provider: string;
  description: string;
  eligibility: string;
  benefits: string;
  deadlineNote: string; // Only verified deadline or instruction to check portal
  officialWebsite: string;
  sourceName: string;
  lastVerifiedDate: string;
  verified: boolean;
}

export interface EmploymentInfoRecord {
  id: string;
  title: string;
  subType: "employment_scheme" | "job_portal" | "self_employment" | "apprenticeship";
  stateCode: string;
  department: string;
  description: string;
  eligibility: string;
  applicationLink: string;
  helpline?: string;
  sourceName: string;
  lastVerifiedDate: string;
  verified: boolean;
}

export interface HealthcareServiceRecord {
  id: string;
  title: string;
  subType:
    | "health_scheme"
    | "hospital_directory"
    | "phc_network"
    | "emergency_helpline"
    | "welfare_portal";
  stateCode: string;
  description: string;
  helpline?: string;
  officialWebsite: string;
  sourceName: string;
  lastVerifiedDate: string;
  verified: boolean;
}

export interface OfficialSourceRecord {
  id: string;
  name: string;
  domain: string;
  url: string;
  category:
    | "schemes"
    | "open_data"
    | "mandi"
    | "weather"
    | "agriculture"
    | "pest_surveillance"
    | "news"
    | "directory"
    | "education"
    | "health";
  apiAccessType: "public_api" | "key_required_api" | "web_portal_only";
  notes: string;
  lastVerifiedDate: string;
  lastCheckedAt?: string;
  lastHttpStatus?: number | null;
  reachabilityStatus: "verified" | "unavailable" | "pending_integration" | "key_required" | "unchecked";
}

export interface DataUpdateLogRecord {
  id: string;
  timestamp: string;
  target: string;
  action: "api_fetch" | "api_failure" | "source_probe" | "admin_create" | "admin_update" | "admin_delete";
  status: "ok" | "error" | "unavailable";
  message: string;
}

export interface UnverifiedSubmissionRecord {
  id: string;
  createdAt: string;
  kind: "scheme" | "source";
  payload: Record<string, unknown>;
  submittedBy: string;
  note: string;
}

export interface GramDatabaseSchema {
  states: StateRecord[];
  union_territories: UnionTerritoryRecord[];
  state_services: StateServiceRecord[];
  languages: LanguageRecord[];
  state_languages: StateLanguageRecord[];
  central_schemes: SchemeRecord[];
  state_schemes: SchemeRecord[];
  agriculture_knowledge: AgricultureKnowledgeRecord[];
  crop_information: CropInformationRecord[];
  mandi_prices: MandiPriceRecord[];
  weather_data: WeatherCacheRecord[];
  education_schemes: EducationSchemeRecord[];
  employment_information: EmploymentInfoRecord[];
  healthcare_services: HealthcareServiceRecord[];
  official_sources: OfficialSourceRecord[];
  data_update_logs: DataUpdateLogRecord[];
  unverified_submissions: UnverifiedSubmissionRecord[];
  admin_auth?: {
    salt: string;
    hash: string;
    claimedAt: string;
  };
}
