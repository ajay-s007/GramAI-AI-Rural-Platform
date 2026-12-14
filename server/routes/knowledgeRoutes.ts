import crypto from "crypto";
import type { Express, NextFunction, Request, Response } from "express";
import type { GoogleGenAI } from "@google/genai";
import { getStateByCode } from "../../src/data/indianStatesAndLanguages.ts";
import {
  addUnverifiedSubmission,
  appendUpdateLog,
  getDb,
  getStateService,
  getTableStats,
  querySchemes,
  saveDb,
  updateSourceStatus,
  upsertWeatherCache,
} from "../db/database.ts";
import { SchemeCategory, SchemeRecord, SchemeScope } from "../db/schema.ts";

// Ephemeral in-memory HMAC signing secret fallback if env var not set
const TOKEN_SIGNING_SECRET =
  process.env.GRAMAI_SESSION_SECRET?.trim() ||
  crypto.randomBytes(32).toString("hex");

// Rate limiting store (per-IP sliding window)
const rateBuckets = new Map<string, number[]>();

export function createRateLimiter(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip =
      (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
      req.ip ||
      "unknown";
    const key = `${req.baseUrl}${req.path}:${ip}`;
    const now = Date.now();
    const recent = (rateBuckets.get(key) || []).filter(
      (t) => now - t < windowMs
    );
    if (recent.length >= maxRequests) {
      res.status(429).json({
        error: "Too many requests from this client. Please wait a moment and try again.",
        retryable: true,
      });
      return;
    }
    recent.push(now);
    rateBuckets.set(key, recent);
    next();
  };
}

// Generic server-side TTL response cache
const responseCache = new Map<string, { expiresAt: number; value: unknown }>();

export function getCached<T>(key: string): T | null {
  const hit = responseCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return hit.value as T;
}

export function setCached<T>(key: string, value: T, ttlMs: number) {
  responseCache.set(key, { expiresAt: Date.now() + ttlMs, value });
}

// Strict external URL sanitizer & SSRF blocklist
export function isSafePublicHttpsUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    const host = u.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.endsWith(".local")
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function hashScrypt(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function constantTimeMatchHex(aHex: string, bHex: string): boolean {
  try {
    const aBuf = Buffer.from(aHex, "hex");
    const bBuf = Buffer.from(bHex, "hex");
    if (aBuf.length !== bBuf.length) return false;
    return crypto.timingSafeEqual(aBuf, bBuf);
  } catch {
    return false;
  }
}

function constantTimeMatchPlain(input: string, target: string): boolean {
  const aDigest = crypto.createHash("sha256").update(input).digest();
  const bDigest = crypto.createHash("sha256").update(target).digest();
  return crypto.timingSafeEqual(aDigest, bDigest);
}

function issueAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: "admin",
      iat: Date.now(),
      exp: Date.now() + 8 * 60 * 60 * 1000, // 8 hours
      jti: crypto.randomBytes(12).toString("hex"),
    })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", TOKEN_SIGNING_SECRET)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", TOKEN_SIGNING_SECRET)
    .update(payload)
    .digest("base64url");
  if (!constantTimeMatchPlain(sig, expectedSig)) return false;
  try {
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );
    return (
      decoded?.role === "admin" &&
      typeof decoded?.exp === "number" &&
      decoded.exp > Date.now()
    );
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const auth = req.headers.authorization || "";
  if (!auth.startsWith("Bearer ")) {
    res.status(401).json({ error: "Admin authentication required." });
    return;
  }
  const token = auth.slice(7).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: "Invalid or expired admin session token." });
    return;
  }
  next();
}

export function registerKnowledgeAndAdminRoutes(
  app: Express,
  getAiClient: () => GoogleGenAI | null,
  primaryModel: string
) {
  const publicLimiter = createRateLimiter(120, 60 * 1000);
  const authLimiter = createRateLimiter(20, 60 * 1000);

  // 1. Database Overview & Structured Collections (State-Level Only)
  app.get("/api/db/overview", publicLimiter, (_req, res) => {
    const db = getDb();
    res.json({
      stats: getTableStats(),
      states: db.states,
      union_territories: db.union_territories,
      state_services: db.state_services,
      languages: db.languages,
      official_sources: db.official_sources,
      lastLogAt: db.data_update_logs[0]?.timestamp ?? null,
    });
  });

  // 2. Verified Schemes Filter (Strict State Isolation: Central + Selected State/UT ONLY)
  app.get("/api/db/schemes", publicLimiter, (req, res) => {
    const stateCode =
      typeof req.query.stateCode === "string" && req.query.stateCode.trim()
        ? req.query.stateCode.trim().toUpperCase()
        : "TN";
    const scope =
      typeof req.query.scope === "string" ? req.query.scope : undefined;
    const category =
      typeof req.query.category === "string" ? req.query.category : undefined;
    const search =
      typeof req.query.search === "string" ? req.query.search : undefined;

    const schemes = querySchemes({
      stateCode,
      scope,
      category,
      search,
    });

    res.json({
      count: schemes.length,
      stateCode,
      schemes,
      verifiedAt: new Date().toISOString(),
    });
  });

  // 3. Agriculture, Crops, Education, Employment, Healthcare & State Services Knowledge Tables (Strict State Isolation)
  app.get("/api/db/knowledge", publicLimiter, (req, res) => {
    const db = getDb();
    const stateCode =
      typeof req.query.stateCode === "string" && req.query.stateCode.trim()
        ? req.query.stateCode.trim().toUpperCase()
        : "TN";
    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim().toLowerCase()
        : "";
    const season =
      typeof req.query.season === "string" ? req.query.season.trim() : "";

    const filterText = (items: any[], fields: string[]) => {
      if (!search) return items;
      return items.filter((item) =>
        fields.some((f) =>
          String(item[f] ?? "")
            .toLowerCase()
            .includes(search)
        )
      );
    };

    const stateCrops = db.crop_information
      .filter((c) => {
        if (!c.majorStates.includes(stateCode)) {
          return false;
        }
        if (season && season !== "All" && !c.seasons.some((s) => s.includes(season))) {
          return false;
        }
        if (!search) return true;
        return (
          c.cropName.toLowerCase().includes(search) ||
          c.soilPreference.toLowerCase().includes(search) ||
          c.pestWatch.toLowerCase().includes(search)
        );
      })
      .map((c) => ({
        ...c,
        fertilizerGuidance: c.nutrientNotes,
        irrigationGuidance: c.irrigationNotes,
        officialWebsite: c.sourceUrl,
      }));

    const stateAgriGuides = filterText(
      db.agriculture_knowledge.filter(
        (a) =>
          a.regionOrStates.includes("ALL") ||
          a.regionOrStates.includes(stateCode)
      ),
      ["title", "summary", "topic"]
    ).map((a) => ({
      ...a,
      regionApplicability: a.regionOrStates.includes("ALL")
        ? "All India & State KVKs"
        : a.regionOrStates.join(", "),
    }));

    const stateEducation = filterText(
      db.education_schemes.filter(
        (e) => e.stateCode === "ALL" || e.stateCode === stateCode
      ),
      ["title", "description", "provider", "subType"]
    );

    const stateEmployment = filterText(
      db.employment_information.filter(
        (e) => e.stateCode === "ALL" || e.stateCode === stateCode
      ),
      ["title", "description", "department", "subType"]
    );

    const stateHealthcare = filterText(
      db.healthcare_services.filter(
        (h) => h.stateCode === "ALL" || h.stateCode === stateCode
      ),
      ["title", "description", "subType"]
    );

    const stateService = getStateService(stateCode) || null;

    res.json({
      stateCode,
      state_service: stateService,
      agriculture_knowledge: stateAgriGuides,
      crop_information: stateCrops,
      education_schemes: stateEducation,
      employment_information: stateEmployment,
      healthcare_services: stateHealthcare,
      official_sources: db.official_sources,
    });
  });

  // 4. Comprehensive State Explorer (State Services + State/Central Schemes + Crops + Live State Weather + Mandi Status + OSM Local Places)
  app.get("/api/db/state-overview", publicLimiter, async (req, res) => {
    const rawCode =
      typeof req.query.stateCode === "string"
        ? req.query.stateCode.trim().toUpperCase()
        : "TN";
    const stateMeta = getStateByCode(rawCode);
    const stateCode = stateMeta.code;

    const cacheKey = `state-overview:${stateCode}`;
    const cached = getCached<any>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const db = getDb();
    const stateService = getStateService(stateCode) || null;
    const stateSchemes = db.state_schemes.filter(
      (s) => !s.outdated && s.stateCode === stateCode
    );
    const centralSchemes = db.central_schemes.filter((s) => !s.outdated);
    const stateCrops = db.crop_information
      .filter((c) => c.majorStates.includes(stateCode))
      .map((c) => ({
        ...c,
        fertilizerGuidance: c.nutrientNotes,
        irrigationGuidance: c.irrigationNotes,
        officialWebsite: c.sourceUrl,
      }));
    const stateAgricultureGuides = db.agriculture_knowledge.filter(
      (a) =>
        a.regionOrStates.includes("ALL") ||
        a.regionOrStates.includes(stateCode)
    );
    const educationSchemes = db.education_schemes.filter(
      (e) => e.stateCode === "ALL" || e.stateCode === stateCode
    );
    const employmentInfo = db.employment_information.filter(
      (e) => e.stateCode === "ALL" || e.stateCode === stateCode
    );
    const healthcareServices = db.healthcare_services.filter(
      (h) => h.stateCode === "ALL" || h.stateCode === stateCode
    );

    // Live Open-Meteo weather for State capital coordinates
    let weather: any = null;
    let weatherUnavailableReason: string | null = null;
    try {
      const meteoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${stateMeta.coords.lat}&longitude=${stateMeta.coords.lng}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code&timezone=Asia%2FKolkata`;
      const wr = await fetch(meteoUrl, { signal: AbortSignal.timeout(6000) });
      if (wr.ok) {
        const wd: any = await wr.json();
        const currentWeather = {
          temperatureC: Number(wd?.current?.temperature_2m ?? 0),
          humidityPct: Number(wd?.current?.relative_humidity_2m ?? 0),
          precipitationMm: Number(wd?.current?.precipitation ?? 0),
          windKmh: Number(wd?.current?.wind_speed_10m ?? 0),
          weatherCode: Number(wd?.current?.weather_code ?? 0),
        };
        const fetchedAt = new Date().toISOString();
        weather = {
          ...currentWeather,
          placeName: `${stateMeta.capital}, ${stateMeta.name}`,
          fetchedAt,
          sourceName: "Open-Meteo Live Weather API",
          sourceUrl: "https://open-meteo.com/",
        };
        upsertWeatherCache({
          id: `w-state-${stateCode.toLowerCase()}`,
          stateCode,
          placeName: stateMeta.capital,
          latitude: stateMeta.coords.lat,
          longitude: stateMeta.coords.lng,
          ...currentWeather,
          sourceName: "Open-Meteo Live Weather API",
          sourceUrl: "https://open-meteo.com/",
          fetchedAt,
        });
      } else {
        weatherUnavailableReason = `Live weather data currently unavailable (HTTP ${wr.status}).`;
      }
    } catch {
      weatherUnavailableReason = "Live data currently unavailable from Open-Meteo.";
      appendUpdateLog({
        target: `weather:${stateMeta.name}`,
        action: "api_failure",
        status: "unavailable",
        message: "Open-Meteo request timed out or failed for state overview.",
      });
    }

    // Live OpenStreetMap Nominatim places around state capital
    const osmCategories = [
      { key: "hospitals", query: "hospital" },
      { key: "offices", query: "government office" },
      { key: "education", query: "college" },
      { key: "services", query: "post office" },
    ];
    const viewbox = `${stateMeta.coords.lng - 0.25},${stateMeta.coords.lat + 0.25},${
      stateMeta.coords.lng + 0.25
    },${stateMeta.coords.lat - 0.25}`;

    const localDirectories: Record<
      string,
      Array<{ name: string; address: string; osmUrl: string }>
    > = {
      hospitals: [],
      offices: [],
      education: [],
      services: [],
    };
    let osmAvailable = true;

    await Promise.all(
      osmCategories.map(async (cat) => {
        try {
          const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
            `${cat.query} ${stateMeta.capital}`
          )}&format=json&limit=4&bounded=1&viewbox=${viewbox}`;
          const r = await fetch(url, {
            headers: { "User-Agent": "GramAI-Rural-Platform/1.0" },
            signal: AbortSignal.timeout(6000),
          });
          if (!r.ok) {
            osmAvailable = false;
            return;
          }
          const rows = (await r.json()) as Array<any>;
          localDirectories[cat.key] = rows.map((row) => ({
            name: String(row.name || row.display_name?.split(",")[0] || cat.query),
            address: String(row.display_name || ""),
            osmUrl: `https://www.openstreetmap.org/?mlat=${row.lat}&mlon=${row.lon}#map=16/${row.lat}/${row.lon}`,
          }));
        } catch {
          osmAvailable = false;
        }
      })
    );

    if (!osmAvailable) {
      appendUpdateLog({
        target: `osm:${stateMeta.name}`,
        action: "api_failure",
        status: "unavailable",
        message: "OpenStreetMap Nominatim lookup partially unavailable.",
      });
    }

    const payload = {
      state: stateMeta,
      stateService,
      stateSchemes,
      centralSchemesCount: centralSchemes.length,
      stateSchemesCount: stateSchemes.length,
      stateCrops,
      stateAgricultureGuides,
      educationSchemes,
      employmentInfo,
      healthcareServices,
      weather,
      weatherUnavailableReason,
      mandiStatus: {
        liveFeedAvailable: false,
        integrationStatus: "pending_integration" as const,
        checkedAt: new Date().toISOString(),
        lastVerifiedDate: "2026-03-01",
        reason:
          "Pending Integration: automated Agmarknet feed requires authenticated government API credentials. Official AGMARKNET and e-NAM portal links are provided below.",
        agmarknetUrl: "https://agmarknet.gov.in/",
        enamUrl: "https://www.enam.gov.in/web/",
      },
      localDirectories,
      osmAvailable,
      fetchedAt: new Date().toISOString(),
    };

    setCached(cacheKey, payload, 10 * 60 * 1000);
    res.json(payload);
  });

  // 5. Verified Knowledge Engine (Strict State Isolation: Central + Selected State/UT Only)
  app.post("/api/knowledge/query", publicLimiter, async (req, res) => {
    const {
      query,
      stateCode,
      languageName,
      includeAiExplanation,
    } = req.body ?? {};

    if (typeof query !== "string" || query.trim().length < 2) {
      res.status(400).json({ error: "Please enter a query of at least 2 characters." });
      return;
    }

    const db = getDb();
    const q = query.trim().toLowerCase();
    const stCode =
      typeof stateCode === "string" && stateCode.trim()
        ? stateCode.trim().toUpperCase()
        : "TN";

    const words = q.split(/\s+/).filter((w) => w.length >= 2);
    const scoreMatch = (text: string) => {
      const hay = text.toLowerCase();
      let score = 0;
      if (hay.includes(q)) score += 5;
      for (const w of words) {
        if (hay.includes(w)) score += 1;
      }
      return score;
    };

    const verifiedFacts: Array<{
      recordType: string;
      id: string;
      title: string;
      summary: string;
      details: string[];
      officialWebsite: string;
      sourceName: string;
      lastVerifiedDate: string;
      scopeLabel: string;
    }> = [];

    // Search Central & Selected State/UT Schemes strictly (NEVER other states)
    const allCandidateSchemes = [
      ...db.state_schemes.filter((s) => !s.outdated && s.stateCode === stCode),
      ...db.central_schemes.filter((s) => !s.outdated),
    ];

    allCandidateSchemes
      .map((s) => ({
        s,
        score: scoreMatch(
          `${s.name} ${s.description} ${s.benefits} ${s.eligibility} ${s.category} ${s.stateCode}`
        ),
      }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .forEach(({ s }) => {
        verifiedFacts.push({
          recordType: "Government Scheme",
          id: s.id,
          title: s.name,
          summary: s.description,
          details: [
            `Benefits: ${s.benefits}`,
            `Eligibility: ${s.eligibility}`,
            `Documents: ${s.requiredDocuments.join(", ")}`,
          ],
          officialWebsite: s.officialWebsite,
          sourceName: s.sourceName,
          lastVerifiedDate: s.lastVerifiedDate,
          scopeLabel:
            s.scope === "central"
              ? "Central Govt"
              : `${s.stateCode} ${s.scope === "ut" ? "UT" : "State"}`,
        });
      });

    // Search State-specific Government Service Portals
    const stService = getStateService(stCode);
    if (
      stService &&
      scoreMatch(
        `${stService.stateName} ${stService.eGovernanceName} ${stService.agricultureDeptName} portal service certificate health scholarship`
      ) > 0
    ) {
      verifiedFacts.push({
        recordType: "State Services",
        id: stService.id,
        title: `${stService.stateName} – ${stService.eGovernanceName}`,
        summary: `Official State Citizen Services, Agriculture (${stService.agricultureDeptName}), Scholarship, and Health portals.`,
        details: [
          `Helplines: ${stService.helplines}`,
          `Agriculture Portal: ${stService.agriculturePortal}`,
        ],
        officialWebsite: stService.eGovernancePortal,
        sourceName: stService.sourceName,
        lastVerifiedDate: stService.lastVerifiedDate,
        scopeLabel: stCode,
      });
    }

    // Search State Crops
    db.crop_information
      .filter((c) => c.majorStates.includes(stCode))
      .map((c) => ({
        c,
        score: scoreMatch(
          `${c.cropName} ${c.soilPreference} ${c.nutrientNotes} ${c.irrigationNotes} ${c.pestWatch}`
        ),
      }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 2)
      .forEach(({ c }) => {
        verifiedFacts.push({
          recordType: "State Crop Guide",
          id: c.id,
          title: c.cropName,
          summary: `${c.sowingWindow}. Soil: ${c.soilPreference}`,
          details: [
            `Nutrients: ${c.nutrientNotes}`,
            `Irrigation: ${c.irrigationNotes}`,
            `Pest watch: ${c.pestWatch}`,
          ],
          officialWebsite: c.sourceUrl,
          sourceName: c.sourceName,
          lastVerifiedDate: c.lastVerifiedDate,
          scopeLabel: `${stCode} Agriculture`,
        });
      });

    // Search Agriculture Knowledge (ALL or selected state)
    db.agriculture_knowledge
      .filter(
        (a) => a.regionOrStates.includes("ALL") || a.regionOrStates.includes(stCode)
      )
      .map((a) => ({
        a,
        score: scoreMatch(
          `${a.title} ${a.summary} ${a.topic} ${a.verifiedGuidance.join(" ")}`
        ),
      }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .forEach(({ a }) => {
        verifiedFacts.push({
          recordType: "Agriculture Knowledge",
          id: a.id,
          title: a.title,
          summary: a.summary,
          details: a.verifiedGuidance,
          officialWebsite: a.officialWebsite,
          sourceName: a.sourceName,
          lastVerifiedDate: a.lastVerifiedDate,
          scopeLabel: a.season,
        });
      });

    // Search Education, Employment, Healthcare (ALL or selected state)
    db.education_schemes
      .filter(
        (e) =>
          (e.stateCode === "ALL" || e.stateCode === stCode) &&
          scoreMatch(`${e.title} ${e.description} ${e.provider}`) > 0
      )
      .slice(0, 2)
      .forEach((e) => {
        verifiedFacts.push({
          recordType: "Education & Scholarships",
          id: e.id,
          title: e.title,
          summary: e.description,
          details: [`Benefits: ${e.benefits}`, `Deadline note: ${e.deadlineNote}`],
          officialWebsite: e.officialWebsite,
          sourceName: e.sourceName,
          lastVerifiedDate: e.lastVerifiedDate,
          scopeLabel: e.stateCode === "ALL" ? "All India" : e.stateCode,
        });
      });

    db.employment_information
      .filter(
        (e) =>
          (e.stateCode === "ALL" || e.stateCode === stCode) &&
          scoreMatch(`${e.title} ${e.description} ${e.department}`) > 0
      )
      .slice(0, 2)
      .forEach((e) => {
        verifiedFacts.push({
          recordType: "Employment",
          id: e.id,
          title: e.title,
          summary: e.description,
          details: [`Eligibility: ${e.eligibility}`],
          officialWebsite: e.applicationLink,
          sourceName: e.sourceName,
          lastVerifiedDate: e.lastVerifiedDate,
          scopeLabel: e.stateCode === "ALL" ? "All India" : e.stateCode,
        });
      });

    db.healthcare_services
      .filter(
        (h) =>
          (h.stateCode === "ALL" || h.stateCode === stCode) &&
          scoreMatch(`${h.title} ${h.description}`) > 0
      )
      .slice(0, 2)
      .forEach((h) => {
        verifiedFacts.push({
          recordType: "Healthcare",
          id: h.id,
          title: h.title,
          summary: h.description,
          details: h.helpline ? [`Helpline: ${h.helpline}`] : [],
          officialWebsite: h.officialWebsite,
          sourceName: h.sourceName,
          lastVerifiedDate: h.lastVerifiedDate,
          scopeLabel: h.stateCode === "ALL" ? "Public Health" : h.stateCode,
        });
      });

    let aiExplanation: string | null = null;
    let aiError: string | null = null;

    if (includeAiExplanation) {
      const ai = getAiClient();
      if (!ai) {
        aiError =
          "AI explanation unavailable (Gemini API key not configured). Showing verified database records only.";
      } else {
        try {
          const contextDigest = verifiedFacts
            .slice(0, 5)
            .map(
              (f) =>
                `- ${f.title} (${f.sourceName}, verified ${f.lastVerifiedDate}): ${f.summary} | ${f.details.join(" | ")}`
            )
            .join("\n");

          const langName =
            typeof languageName === "string" && languageName.trim()
              ? languageName.trim()
              : "English";

          const resp = await ai.models.generateContent({
            model: primaryModel,
            contents: `Citizen Question: "${query.trim()}"\nSelected State Code: ${stCode}\n\nVerified Official Database Context:\n${contextDigest || "No direct record matched in local verified tables."}`,
            config: {
              systemInstruction: `You are GramAI's Verified Knowledge Explainer. Write clearly in ${langName}. Rely ONLY on the verified official facts provided above and established Indian central and ${stCode} state public portal guidance. Do NOT mention other states' exclusive schemes or invent subsidy amounts, dates, or eligibility rules. Explicitly remind the user that this AI explanation is informational and not an official government decision.`,
            },
          });
          aiExplanation = resp.text?.trim() || null;
        } catch {
          aiError =
            "AI explanation service is temporarily busy. Official verified records above remain fully available.";
        }
      }
    }

    res.json({
      query: query.trim(),
      verifiedCount: verifiedFacts.length,
      verifiedFacts,
      aiExplanation,
      aiError,
      disclaimer:
        "Official records are sourced from Government of India / State portals. Any AI explanation is informational assistance only and not an official government determination.",
      retrievedAt: new Date().toISOString(),
    });
  });

  // Public user correction/suggestion -> goes strictly into unverified_submissions (NEVER official tables)
  app.post("/api/db/suggest-correction", authLimiter, (req, res) => {
    const { kind, title, officialUrl, note, stateCode } = req.body ?? {};
    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof note !== "string" ||
      !note.trim()
    ) {
      res.status(400).json({ error: "Title and details are required." });
      return;
    }
    if (officialUrl && !isSafePublicHttpsUrl(String(officialUrl))) {
      res.status(400).json({ error: "Official URL must start with https:// or http://." });
      return;
    }
    addUnverifiedSubmission({
      kind: kind === "source" ? "source" : "scheme",
      payload: {
        title: title.trim().slice(0, 180),
        officialUrl: officialUrl ? String(officialUrl).trim().slice(0, 300) : "",
        stateCode: typeof stateCode === "string" ? stateCode.trim().toUpperCase() : "ALL",
      },
      submittedBy: "public_suggestion",
      note: note.trim().slice(0, 800),
    });
    res.json({
      ok: true,
      message: "Submitted to admin review queue (unverified until approved).",
    });
  });

  // ================= ADMIN AUTH & DATA MANAGEMENT =================

  app.get("/api/admin/auth-status", (_req, res) => {
    const envPass = process.env.GRAMAI_ADMIN_PASSCODE?.trim();
    const db = getDb();
    if (envPass) {
      res.json({ configured: true, needsBootstrap: false, mode: "env" });
      return;
    }
    if (db.admin_auth?.hash) {
      res.json({ configured: true, needsBootstrap: false, mode: "claimed" });
      return;
    }
    res.json({ configured: false, needsBootstrap: true, mode: "bootstrap" });
  });

  // First-run one-time admin passcode bootstrap when GRAMAI_ADMIN_PASSCODE env is not set
  app.post("/api/admin/bootstrap", authLimiter, (req, res) => {
    const envPass = process.env.GRAMAI_ADMIN_PASSCODE?.trim();
    if (envPass) {
      res.status(403).json({
        error: "Admin passcode is already managed via server environment configuration.",
      });
      return;
    }

    const db = getDb();
    if (db.admin_auth?.hash) {
      res.status(403).json({ error: "Admin passcode has already been claimed." });
      return;
    }

    const { passcode } = req.body ?? {};
    if (typeof passcode !== "string" || passcode.trim().length < 6) {
      res.status(400).json({ error: "Choose an admin passcode of at least 6 characters." });
      return;
    }

    const salt = crypto.randomBytes(16).toString("hex");
    const hash = hashScrypt(passcode.trim(), salt);
    saveDb((d) => {
      d.admin_auth = {
        salt,
        hash,
        claimedAt: new Date().toISOString(),
      };
    });

    appendUpdateLog({
      target: "admin_auth",
      action: "admin_create",
      status: "ok",
      message: "Initial admin passcode claimed on server.",
    });

    res.json({ token: issueAdminToken() });
  });

  app.post("/api/admin/login", authLimiter, (req, res) => {
    const { passcode } = req.body ?? {};
    if (typeof passcode !== "string" || !passcode.trim()) {
      res.status(400).json({ error: "Passcode is required." });
      return;
    }

    const envPass = process.env.GRAMAI_ADMIN_PASSCODE?.trim();
    if (envPass) {
      if (!constantTimeMatchPlain(passcode.trim(), envPass)) {
        res.status(401).json({ error: "Invalid admin passcode." });
        return;
      }
      res.json({ token: issueAdminToken() });
      return;
    }

    const db = getDb();
    if (!db.admin_auth?.hash || !db.admin_auth?.salt) {
      res.status(400).json({
        error: "Admin passcode has not been set up yet. Complete first-run setup first.",
      });
      return;
    }

    const attemptHash = hashScrypt(passcode.trim(), db.admin_auth.salt);
    if (!constantTimeMatchHex(attemptHash, db.admin_auth.hash)) {
      res.status(401).json({ error: "Invalid admin passcode." });
      return;
    }

    res.json({ token: issueAdminToken() });
  });

  // Protected Admin Overview (State-Level Schema)
  app.get("/api/admin/overview", requireAdmin, (_req, res) => {
    const db = getDb();
    res.json({
      stats: getTableStats(),
      schemes: [...db.central_schemes, ...db.state_schemes],
      official_sources: db.official_sources,
      state_services: db.state_services,
      data_update_logs: db.data_update_logs,
      unverified_submissions: db.unverified_submissions,
    });
  });

  // Add a Verified Scheme (Admin: Central / State / UT only)
  app.post("/api/admin/schemes", requireAdmin, (req, res) => {
    const body = req.body ?? {};
    const required = [
      "name",
      "scope",
      "stateCode",
      "category",
      "description",
      "benefits",
      "eligibility",
      "applicationProcedure",
      "officialWebsite",
      "sourceName",
    ];
    for (const f of required) {
      if (typeof body[f] !== "string" || !body[f].trim()) {
        res.status(400).json({ error: `Missing required field: ${f}` });
        return;
      }
    }
    if (!isSafePublicHttpsUrl(body.officialWebsite)) {
      res.status(400).json({ error: "officialWebsite must be a valid public http(s) URL." });
      return;
    }
    if (body.statusLink && !isSafePublicHttpsUrl(body.statusLink)) {
      res.status(400).json({ error: "statusLink must be a valid public http(s) URL." });
      return;
    }

    const scope: SchemeScope = ["central", "state", "ut"].includes(body.scope)
      ? body.scope
      : "state";
    const category: SchemeCategory = [
      "agriculture",
      "education",
      "employment",
      "women_child",
      "healthcare",
      "housing_finance",
      "student_welfare",
    ].includes(body.category)
      ? body.category
      : "agriculture";

    const record: SchemeRecord = {
      id: `adm-${scope}-${Date.now()}`,
      name: body.name.trim(),
      scope,
      stateCode: scope === "central" ? "ALL" : body.stateCode.trim().toUpperCase(),
      category,
      description: body.description.trim(),
      benefits: body.benefits.trim(),
      eligibility: body.eligibility.trim(),
      requiredDocuments: Array.isArray(body.requiredDocuments)
        ? body.requiredDocuments.map(String)
        : String(body.requiredDocuments || "Aadhaar Card")
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean),
      applicationProcedure: body.applicationProcedure.trim(),
      statusLink: body.statusLink ? body.statusLink.trim() : undefined,
      officialWebsite: body.officialWebsite.trim(),
      helpline: body.helpline ? String(body.helpline).trim() : undefined,
      lastVerifiedDate:
        typeof body.lastVerifiedDate === "string" && body.lastVerifiedDate.trim()
          ? body.lastVerifiedDate.trim()
          : new Date().toISOString().slice(0, 10),
      sourceName: body.sourceName.trim(),
      sourceUrl:
        body.sourceUrl && isSafePublicHttpsUrl(body.sourceUrl)
          ? body.sourceUrl.trim()
          : body.officialWebsite.trim(),
      verified: true,
      outdated: false,
    };

    saveDb((db) => {
      if (scope === "central") db.central_schemes.unshift(record);
      else db.state_schemes.unshift(record);
    });

    appendUpdateLog({
      target: record.id,
      action: "admin_create",
      status: "ok",
      message: `Added verified scheme: ${record.name}`,
    });

    res.status(201).json({ scheme: record });
  });

  // Mark scheme outdated / verified or update it
  app.patch("/api/admin/schemes/:id", requireAdmin, (req, res) => {
    const id = req.params.id;
    const { outdated, benefits, lastVerifiedDate } = req.body ?? {};
    let updated: SchemeRecord | null = null;

    saveDb((db) => {
      const lists = [db.central_schemes, db.state_schemes];
      for (const list of lists) {
        const found = list.find((s) => s.id === id);
        if (found) {
          if (typeof outdated === "boolean") found.outdated = outdated;
          if (typeof benefits === "string" && benefits.trim()) {
            found.benefits = benefits.trim();
          }
          if (typeof lastVerifiedDate === "string" && lastVerifiedDate.trim()) {
            found.lastVerifiedDate = lastVerifiedDate.trim();
          }
          updated = found;
          break;
        }
      }
    });

    if (!updated) {
      res.status(404).json({ error: "Scheme record not found." });
      return;
    }

    appendUpdateLog({
      target: id,
      action: "admin_update",
      status: "ok",
      message: `Updated scheme ${id} (outdated=${String((updated as SchemeRecord).outdated)})`,
    });

    res.json({ scheme: updated });
  });

  // Delete scheme record permanently
  app.delete("/api/admin/schemes/:id", requireAdmin, (req, res) => {
    const id = req.params.id;
    let removed = false;

    saveDb((db) => {
      const before = db.central_schemes.length + db.state_schemes.length;
      db.central_schemes = db.central_schemes.filter((s) => s.id !== id);
      db.state_schemes = db.state_schemes.filter((s) => s.id !== id);
      const after = db.central_schemes.length + db.state_schemes.length;
      removed = after < before;
    });

    if (!removed) {
      res.status(404).json({ error: "Scheme not found." });
      return;
    }

    appendUpdateLog({
      target: id,
      action: "admin_delete",
      status: "ok",
      message: `Removed scheme record ${id}`,
    });

    res.json({ ok: true });
  });

  // Add Official Source
  app.post("/api/admin/sources", requireAdmin, (req, res) => {
    const { name, url, category, apiAccessType, notes } = req.body ?? {};
    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof url !== "string" ||
      !isSafePublicHttpsUrl(url)
    ) {
      res.status(400).json({ error: "Valid name and public http(s) URL are required." });
      return;
    }
    const parsedUrl = new URL(url.trim());
    const newSource = {
      id: `src-${Date.now()}`,
      name: name.trim(),
      domain: parsedUrl.hostname,
      url: url.trim(),
      category: category || "schemes",
      apiAccessType: apiAccessType || "web_portal_only",
      notes: typeof notes === "string" ? notes.trim() : "",
      lastVerifiedDate: new Date().toISOString().slice(0, 10),
      reachabilityStatus:
        apiAccessType === "key_required_api"
          ? ("pending_integration" as const)
          : ("unchecked" as const),
    };

    saveDb((db) => {
      db.official_sources.unshift(newSource);
    });
    appendUpdateLog({
      target: newSource.domain,
      action: "admin_create",
      status: "ok",
      message: `Added official source: ${newSource.name}`,
    });
    res.status(201).json({ source: newSource });
  });

  // Live Source Reachability & API Freshness Probe
  app.post("/api/admin/probe-sources", requireAdmin, async (_req, res) => {
    const db = getDb();
    const results = await Promise.all(
      db.official_sources.map(async (src) => {
        if (!isSafePublicHttpsUrl(src.url)) {
          return { id: src.id, status: "error", code: null };
        }
        try {
          const r = await fetch(src.url, {
            method: "GET",
            headers: { "User-Agent": "GramAI-Source-Checker/1.0" },
            signal: AbortSignal.timeout(5500),
          });
          const status =
            src.apiAccessType === "key_required_api"
              ? ("pending_integration" as const)
              : r.ok || r.status === 403 || r.status === 405
                ? ("verified" as const)
                : ("unavailable" as const);
          const today = new Date().toISOString().slice(0, 10);
          updateSourceStatus(src.id, {
            lastCheckedAt: new Date().toISOString(),
            lastHttpStatus: r.status,
            reachabilityStatus: status,
            ...(status === "verified" ? { lastVerifiedDate: today } : {}),
          });
          return { id: src.id, domain: src.domain, httpStatus: r.status, status };
        } catch {
          updateSourceStatus(src.id, {
            lastCheckedAt: new Date().toISOString(),
            lastHttpStatus: null,
            reachabilityStatus:
              src.apiAccessType === "key_required_api"
                ? "pending_integration"
                : "unavailable",
          });
          appendUpdateLog({
            target: src.domain,
            action: "source_probe",
            status: "unavailable",
            message: `Probe could not reach ${src.url} from sandbox.`,
          });
          return {
            id: src.id,
            domain: src.domain,
            httpStatus: null,
            status: "unavailable",
          };
        }
      })
    );

    appendUpdateLog({
      target: "official_sources",
      action: "source_probe",
      status: "ok",
      message: `Probed ${results.length} official portals for live reachability.`,
    });

    res.json({
      probedAt: new Date().toISOString(),
      results,
      official_sources: getDb().official_sources,
    });
  });

  // Dismiss unverified submission
  app.delete("/api/admin/unverified/:id", requireAdmin, (req, res) => {
    const id = req.params.id;
    saveDb((db) => {
      db.unverified_submissions = db.unverified_submissions.filter(
        (u) => u.id !== id
      );
    });
    res.json({ ok: true });
  });
}
