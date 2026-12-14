import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  ALL_LANGUAGES,
  INDIAN_STATES_AND_UTS,
} from "../../src/data/indianStatesAndLanguages.ts";
import {
  AGRICULTURE_KNOWLEDGE_SEED,
  CROP_INFORMATION_SEED,
  EDUCATION_SCHEMES_SEED,
  EMPLOYMENT_INFORMATION_SEED,
  HEALTHCARE_SERVICES_SEED,
  OFFICIAL_SOURCES_SEED,
  STATE_SERVICES_SEED,
} from "./knowledgeSeed.ts";
import {
  DataUpdateLogRecord,
  GramDatabaseSchema,
  LanguageRecord,
  MandiPriceRecord,
  OfficialSourceRecord,
  SchemeRecord,
  StateLanguageRecord,
  StateRecord,
  StateServiceRecord,
  UnionTerritoryRecord,
  UnverifiedSubmissionRecord,
  WeatherCacheRecord,
} from "./schema.ts";
import {
  CENTRAL_SCHEMES_SEED,
  STATE_AND_UT_SCHEMES_SEED,
} from "./schemesSeed.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_DIR = path.resolve(__dirname);
const DB_FILE = path.resolve(DB_DIR, "gramai-db.json");

// Guard against path traversal
if (!DB_FILE.startsWith(DB_DIR + path.sep)) {
  throw new Error("Invalid database path resolution.");
}

function findStatePortal(code: string): string {
  return (
    STATE_SERVICES_SEED.find((s) => s.stateCode === code)?.officialStatePortal ||
    "https://igod.gov.in/"
  );
}

function buildInitialDatabase(): GramDatabaseSchema {
  const states: StateRecord[] = INDIAN_STATES_AND_UTS.filter(
    (s) => s.type === "state"
  ).map((s) => ({
    code: s.code,
    name: s.name,
    capital: s.capital,
    region:
      ["JK", "LA", "HP", "PB", "HR", "CH", "UK", "DL", "UP", "RJ"].includes(
        s.code
      )
        ? "North"
        : ["TN", "KL", "KA", "AP", "TS", "PY", "LD"].includes(s.code)
          ? "South"
          : ["AS", "AR", "MN", "ML", "MZ", "NL", "SK", "TR"].includes(s.code)
            ? "Northeast"
            : ["WB", "OD", "BR", "JH", "AN"].includes(s.code)
              ? "East"
              : ["MH", "GJ", "GA", "DN"].includes(s.code)
                ? "West"
                : "Central",
    officialPortal: findStatePortal(s.code),
    lastVerifiedDate: "2026-03-01",
  }));

  const union_territories: UnionTerritoryRecord[] =
    INDIAN_STATES_AND_UTS.filter((s) => s.type === "ut").map((s) => ({
      code: s.code,
      name: s.name,
      capital: s.capital,
      officialPortal: findStatePortal(s.code),
      lastVerifiedDate: "2026-03-01",
    }));

  const languages: LanguageRecord[] = Object.values(ALL_LANGUAGES).map((l) => ({
    code: l.code,
    englishName: l.englishName,
    nativeName: l.nativeName,
    speechLocale: l.speechLocale,
    scheduledIndian: l.scheduledIndian,
  }));

  const state_languages: StateLanguageRecord[] = [];
  for (const st of INDIAN_STATES_AND_UTS) {
    const langs = st.languages.includes("en")
      ? st.languages
      : [...st.languages, "en"];
    langs.forEach((langCode, idx) => {
      state_languages.push({
        id: `${st.code}-${langCode}`,
        stateCode: st.code,
        languageCode: langCode,
        priorityOrder: idx + 1,
        isOfficial: langCode !== "en" || st.languages[0] === "en",
      });
    });
  }

  return {
    states,
    union_territories,
    state_services: STATE_SERVICES_SEED,
    languages,
    state_languages,
    central_schemes: CENTRAL_SCHEMES_SEED,
    state_schemes: STATE_AND_UT_SCHEMES_SEED,
    agriculture_knowledge: AGRICULTURE_KNOWLEDGE_SEED,
    crop_information: CROP_INFORMATION_SEED,
    mandi_prices: [],
    weather_data: [],
    education_schemes: EDUCATION_SCHEMES_SEED,
    employment_information: EMPLOYMENT_INFORMATION_SEED,
    healthcare_services: HEALTHCARE_SERVICES_SEED,
    official_sources: OFFICIAL_SOURCES_SEED,
    data_update_logs: [
      {
        id: "log-init",
        timestamp: new Date().toISOString(),
        target: "gramai-db",
        action: "api_fetch",
        status: "ok",
        message: "Initialized All India State-Level Verified Knowledge Database (16 collections).",
      },
    ],
    unverified_submissions: [],
  };
}

let dbInstance: GramDatabaseSchema | null = null;

function persistDb(db: GramDatabaseSchema) {
  try {
    const tmpFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), "utf8");
    fs.renameSync(tmpFile, DB_FILE);
  } catch (err) {
    console.error("[GramAI DB persist error]", err);
  }
}

export function getDb(): GramDatabaseSchema {
  if (dbInstance) return dbInstance;

  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, "utf8");
      const parsed = JSON.parse(raw) as Partial<GramDatabaseSchema> & Record<string, unknown>;
      const defaults = buildInitialDatabase();
      // Merge ensuring all 16 state-level collections exist while stripping any legacy district tables
      dbInstance = {
        states: parsed.states?.length === 28 ? parsed.states : defaults.states,
        union_territories:
          parsed.union_territories?.length === 8
            ? parsed.union_territories
            : defaults.union_territories,
        state_services:
          Array.isArray(parsed.state_services) && parsed.state_services.length === 36
            ? parsed.state_services
            : defaults.state_services,
        languages:
          parsed.languages?.length === 23
            ? parsed.languages
            : defaults.languages,
        state_languages:
          parsed.state_languages && parsed.state_languages.length > 0
            ? parsed.state_languages
            : defaults.state_languages,
        central_schemes:
          parsed.central_schemes && parsed.central_schemes.length > 0
            ? parsed.central_schemes
            : defaults.central_schemes,
        state_schemes:
          parsed.state_schemes && parsed.state_schemes.length > 0
            ? parsed.state_schemes
            : defaults.state_schemes,
        agriculture_knowledge:
          parsed.agriculture_knowledge?.length
            ? defaults.agriculture_knowledge
            : defaults.agriculture_knowledge,
        crop_information:
          parsed.crop_information?.length
            ? defaults.crop_information
            : defaults.crop_information,
        mandi_prices: Array.isArray(parsed.mandi_prices)
          ? parsed.mandi_prices
          : [],
        weather_data: Array.isArray(parsed.weather_data)
          ? parsed.weather_data
          : [],
        education_schemes: parsed.education_schemes?.length
          ? parsed.education_schemes
          : defaults.education_schemes,
        employment_information: parsed.employment_information?.length
          ? parsed.employment_information
          : defaults.employment_information,
        healthcare_services: parsed.healthcare_services?.length
          ? parsed.healthcare_services
          : defaults.healthcare_services,
        official_sources: defaults.official_sources.map((defSrc) => {
          const prev = (parsed.official_sources ?? []).find((s) => s.id === defSrc.id);
          return prev
            ? {
                ...defSrc,
                lastCheckedAt: prev.lastCheckedAt,
                lastHttpStatus: prev.lastHttpStatus,
                reachabilityStatus: prev.reachabilityStatus,
                lastVerifiedDate: prev.lastVerifiedDate || defSrc.lastVerifiedDate,
              }
            : defSrc;
        }),
        data_update_logs: Array.isArray(parsed.data_update_logs)
          ? parsed.data_update_logs
          : defaults.data_update_logs,
        unverified_submissions: Array.isArray(parsed.unverified_submissions)
          ? parsed.unverified_submissions.filter((u: any) => u.kind !== "district")
          : [],
        admin_auth: parsed.admin_auth,
      };
      persistDb(dbInstance);
      return dbInstance;
    } catch {
      // Fall through to clean re-seed
    }
  }

  dbInstance = buildInitialDatabase();
  persistDb(dbInstance);
  return dbInstance;
}

export function saveDb(mutator?: (db: GramDatabaseSchema) => void): GramDatabaseSchema {
  const db = getDb();
  if (mutator) {
    mutator(db);
  }
  persistDb(db);
  return db;
}

export function appendUpdateLog(entry: Omit<DataUpdateLogRecord, "id" | "timestamp">) {
  saveDb((db) => {
    db.data_update_logs.unshift({
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    });
    db.data_update_logs = db.data_update_logs.slice(0, 120);
  });
}

export function upsertWeatherCache(record: WeatherCacheRecord) {
  saveDb((db) => {
    const idx = db.weather_data.findIndex(
      (w) =>
        w.stateCode === record.stateCode &&
        w.placeName.toLowerCase() === record.placeName.toLowerCase()
    );
    if (idx >= 0) {
      db.weather_data[idx] = record;
    } else {
      db.weather_data.unshift(record);
      db.weather_data = db.weather_data.slice(0, 60);
    }
  });
}

export function recordMandiPrices(records: MandiPriceRecord[]) {
  if (records.length === 0) return;
  saveDb((db) => {
    db.mandi_prices = [...records, ...db.mandi_prices].slice(0, 100);
  });
}

export function getTableStats() {
  const db = getDb();
  return {
    states: db.states.length,
    union_territories: db.union_territories.length,
    state_services: db.state_services.length,
    languages: db.languages.length,
    state_languages: db.state_languages.length,
    central_schemes: db.central_schemes.filter((s) => !s.outdated).length,
    state_schemes: db.state_schemes.filter((s) => !s.outdated).length,
    agriculture_knowledge: db.agriculture_knowledge.length,
    crop_information: db.crop_information.length,
    mandi_prices: db.mandi_prices.length,
    weather_data: db.weather_data.length,
    education_schemes: db.education_schemes.length,
    employment_information: db.employment_information.length,
    healthcare_services: db.healthcare_services.length,
    official_sources: db.official_sources.length,
    data_update_logs: db.data_update_logs.length,
    unverified_submissions: db.unverified_submissions.length,
  };
}

export function updateSourceStatus(
  id: string,
  patch: Partial<OfficialSourceRecord>
) {
  saveDb((db) => {
    const src = db.official_sources.find((s) => s.id === id);
    if (src) {
      Object.assign(src, patch);
    }
  });
}

export function getStateService(stateCode: string): StateServiceRecord | undefined {
  const db = getDb();
  return db.state_services.find(
    (s) => s.stateCode.toUpperCase() === stateCode.trim().toUpperCase()
  );
}

// Strict state isolation: returns ONLY Central schemes + schemes exclusively matching the selected State/UT
export function querySchemes(params: {
  stateCode?: string;
  scope?: string;
  category?: string;
  search?: string;
}) {
  const db = getDb();
  const stateCode = params.stateCode?.trim().toUpperCase();
  const scope = params.scope?.trim();
  const category = params.category?.trim();
  const q = params.search?.trim().toLowerCase() ?? "";

  const central = db.central_schemes.filter((s) => !s.outdated);
  const stateList = db.state_schemes.filter((s) => {
    if (s.outdated) return false;
    return stateCode ? s.stateCode === stateCode : false;
  });

  let combined: SchemeRecord[] = [];
  if (scope === "central") combined = central;
  else if (scope === "state") combined = stateList.filter((s) => s.scope === "state");
  else if (scope === "ut") combined = stateList.filter((s) => s.scope === "ut");
  else combined = [...central, ...stateList];

  if (
    category &&
    category !== "all" &&
    category !== "central" &&
    category !== "state" &&
    category !== "ut"
  ) {
    combined = combined.filter((s) => s.category === category);
  }

  if (q) {
    combined = combined.filter((s) => {
      const hay = [
        s.name,
        s.description,
        s.benefits,
        s.eligibility,
        s.stateCode,
        s.sourceName,
        s.category,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }

  return combined;
}

export function addUnverifiedSubmission(
  sub: Omit<UnverifiedSubmissionRecord, "id" | "createdAt">
) {
  saveDb((db) => {
    db.unverified_submissions.unshift({
      id: `sub-${Date.now()}`,
      createdAt: new Date().toISOString(),
      ...sub,
    });
  });
}
