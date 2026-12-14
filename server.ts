import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";
import {
  appendUpdateLog,
  getDb,
  querySchemes,
  upsertWeatherCache,
} from "./server/db/database.ts";
import {
  createRateLimiter,
  getCached,
  registerKnowledgeAndAdminRoutes,
  setCached,
} from "./server/routes/knowledgeRoutes.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = "gemini-4-hydrogen";
const FALLBACK_MODEL = "gemini-3.5-flash-lite";
const TRANSCRIBE_MODEL = "gemini-3.5-transcribe";
const TTS_MODEL = "gemini-3.8-flash-lite-tts";

let searchGroundingCooldownUntil = 0;
const SEARCH_COOLDOWN_MS = 5 * 60 * 1000;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function getTtsAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

interface ChatHistoryMessage {
  role: "user" | "assistant";
  text: string;
}

interface GroundingSource {
  title: string;
  uri: string;
}

const VERIFIED_PORTAL_CATALOG: Array<{
  keywords: string[];
  title: string;
  uri: string;
}> = [
  { keywords: ["kisan", "pm-kisan", "pmkisan", "6000", "installment", "ekyc", "கிசான்", "किसान"], title: "PM-KISAN Official Portal", uri: "https://pmkisan.gov.in/" },
  { keywords: ["crop", "insurance", "pmfby", "fasal", "bima", "காப்பீடு", "பயிர்", "बीमा", "फसल"], title: "PM Fasal Bima Yojana (PMFBY)", uri: "https://pmfby.gov.in/" },
  { keywords: ["soil", "fertilizer", "paddy", "rice", "pest", "agri", "tnau", "icar", "farm", "disease", "blight", "விவசாய", "நெல்", "மண்", "உரம்", "பூச்சி", "कृषि", "मिट्टी"], title: "ICAR & Agritech Portal", uri: "https://icar.org.in/" },
  { keywords: ["soil", "health", "card", "nutrient", "மண் வள", "मृदा"], title: "Soil Health Card Portal", uri: "https://soilhealth.dac.gov.in/" },
  { keywords: ["msp", "mandi", "market", "price", "agmarknet", "enam", "e-nam", "சந்தை", "விலை", "मंडी"], title: "AGMARKNET Mandi Portal", uri: "https://agmarknet.gov.in/" },
  { keywords: ["msp", "mandi", "market", "price", "enam", "e-nam", "சந்தை", "விலை", "मंडी"], title: "e-NAM National Agriculture Market", uri: "https://www.enam.gov.in/web/" },
  { keywords: ["weather", "rain", "monsoon", "cyclone", "imd", "வானிலை", "மழை", "मौसम"], title: "India Meteorological Department (IMD)", uri: "https://mausam.imd.gov.in/" },
  { keywords: ["scheme", "mgnrega", "housing", "pmay", "women", "welfare", "திட்டம்", "நலத்திட்டம்", "योजना"], title: "myScheme National Portal", uri: "https://www.myscheme.gov.in/" },
  { keywords: ["india", "portal", "govt", "government", "state", "citizen", "அரசு", "भारत"], title: "India.gov.in National Portal", uri: "https://www.india.gov.in/" },
  { keywords: ["health", "ayushman", "pmjay", "hospital", "medical", "108", "104", "மருத்துவ", "ஆயுஷ்மான்", "आयुष्मान"], title: "Ayushman Bharat PM-JAY Portal", uri: "https://beneficiary.nha.gov.in/" },
  { keywords: ["scholarship", "nsp", "student", "college", "school", "உதவித்தொகை", "மாணவர்", "छात्रवृत्ति"], title: "National Scholarship Portal (NSP)", uri: "https://scholarships.gov.in/" },
  { keywords: ["skill", "training", "job", "employment", "career", "ncs", "திறன்", "வேலை", "कौशल", "रोजगार"], title: "Skill India Digital Hub", uri: "https://www.skillindiadigital.gov.in/" },
  { keywords: ["job", "career", "ncs", "employment", "வேலைவாய்ப்பு"], title: "National Career Service (NCS)", uri: "https://www.ncs.gov.in/" },
  { keywords: ["esevai", "e-sevai", "csc", "certificate", "income", "community", "patta", "chitta", "இ-சேவை", "சான்றிதழ்", "प्रमाणपत्र"], title: "CSC & e-Governance Locator", uri: "https://locator.csccloud.in/" },
  { keywords: ["bank", "post", "ippb", "aadhaar", "pension", "வங்கி", "அஞ்சல்", "बैंक", "डाक"], title: "India Post Payments Bank (IPPB)", uri: "https://www.ippbonline.com/" },
  { keywords: ["legal", "law", "tele-law", "nalsa", "சட்ட", "कानून"], title: "Tele-Law Legal Aid Portal", uri: "https://www.tele-law.in/" },
];

function matchOfficialPortals(queryText: string, topic?: string): GroundingSource[] {
  const haystack = `${queryText} ${topic ?? ""}`.toLowerCase();
  const matched: GroundingSource[] = [];
  const seen = new Set<string>();
  for (const entry of VERIFIED_PORTAL_CATALOG) {
    if (entry.keywords.some((kw) => haystack.includes(kw.toLowerCase()))) {
      if (!seen.has(entry.uri)) {
        seen.add(entry.uri);
        matched.push({ title: entry.title, uri: entry.uri });
      }
    }
  }
  return matched.slice(0, 4);
}

function extractGroundingSources(response: any): {
  sources: GroundingSource[];
  searchQueries: string[];
} {
  const metadata = response?.candidates?.[0]?.groundingMetadata;
  const chunks = Array.isArray(metadata?.groundingChunks)
    ? metadata.groundingChunks
    : [];
  const seen = new Set<string>();
  const sources: GroundingSource[] = [];

  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    const title = chunk?.web?.title;
    if (typeof uri === "string" && uri.startsWith("http") && !seen.has(uri)) {
      seen.add(uri);
      sources.push({
        uri,
        title: typeof title === "string" && title.trim() ? title.trim() : uri,
      });
    }
  }

  const searchQueries = Array.isArray(metadata?.webSearchQueries)
    ? metadata.webSearchQueries.filter((q: unknown) => typeof q === "string")
    : [];

  return { sources, searchQueries };
}

function getHttpStatus(err: unknown): number {
  const anyErr = err as any;
  if (typeof anyErr?.status === "number") return anyErr.status;
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) return 429;
  if (msg.includes("403") || msg.includes("PERMISSION_DENIED")) return 403;
  if (msg.includes("400") || msg.includes("INVALID_ARGUMENT") || msg.includes("API_KEY_INVALID")) return 400;
  if (msg.includes("404") || msg.includes("NOT_FOUND")) return 404;
  if (msg.includes("503") || msg.includes("UNAVAILABLE")) return 503;
  if (msg.includes("504") || msg.includes("DEADLINE_EXCEEDED")) return 504;
  return 502;
}

function parseApiError(err: unknown, langCode: string) {
  const raw = err instanceof Error ? err.message : String(err);
  const status = getHttpStatus(err);
  const isTa = langCode === "ta";

  if (status === 403) {
    return {
      status: 403,
      code: "PERMISSION_DENIED",
      message: isTa
        ? "AI சேவை அனுமதி மறுக்கப்பட்டது. அமைப்புகளில் Gemini API விசையைச் சரிபார்க்கவும்."
        : "AI service authorization failed. Please verify the Gemini API key in Settings > Secrets.",
      retryable: false,
    };
  }
  if (status === 400 && raw.includes("API_KEY")) {
    return {
      status: 400,
      code: "API_KEY_INVALID",
      message: isTa
        ? "கட்டமைக்கப்பட்ட Gemini API விசை தவறானது."
        : "The configured Gemini API key is invalid. Please update it in Settings > Secrets.",
      retryable: false,
    };
  }
  if (status === 429) {
    return {
      status: 429,
      code: "RATE_LIMITED",
      message: isTa
        ? "AI சேவை வரம்பு தற்காலிகமாக நிரம்பியுள்ளது. சில வினாடிகள் கழித்து மீண்டும் முயற்சிக்கவும்."
        : "The AI service rate limit was reached. Please wait a few seconds and try again.",
      retryable: true,
    };
  }
  if (status === 503 || status === 504) {
    return {
      status,
      code: "SERVICE_TEMPORARILY_UNAVAILABLE",
      message: isTa
        ? "AI சேவையகம் தற்காலிகமாக பிஸியாக உள்ளது. மீண்டும் முயற்சிக்கவும்."
        : "The AI service is temporarily unavailable. Please try again shortly.",
      retryable: true,
    };
  }
  return {
    status: 502,
    code: "UPSTREAM_ERROR",
    message: isTa
      ? "AI சேவையகத்தைத் தொடர்பு கொள்ள முடியவில்லை. மீண்டும் முயற்சிக்கவும்."
      : "Unable to reach the AI service right now. Please check your connection and try again.",
    retryable: true,
  };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callModelWithBackoff(
  ai: GoogleGenAI,
  params: {
    model: string;
    contents: any;
    config?: Record<string, any>;
  },
  maxAttempts = 3
) {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await ai.models.generateContent({
        model: params.model,
        contents: params.contents,
        config: params.config,
      });
    } catch (err) {
      lastError = err;
      const status = getHttpStatus(err);
      const retryable = status === 429 || status >= 500;
      if (!retryable || attempt === maxAttempts) {
        throw err;
      }
      const jitter = Math.floor(Math.random() * 250);
      await sleep(700 * Math.pow(2, attempt - 1) + jitter);
    }
  }
  throw lastError;
}

async function generateWithFallback(
  ai: GoogleGenAI,
  options: {
    contents: any;
    systemInstruction: string;
    trySearch?: boolean;
    extraConfig?: Record<string, any>;
  }
) {
  const canTrySearch =
    Boolean(options.trySearch) && Date.now() >= searchGroundingCooldownUntil;

  if (canTrySearch) {
    try {
      const response = await callModelWithBackoff(
        ai,
        {
          model: PRIMARY_MODEL,
          contents: options.contents,
          config: {
            systemInstruction: options.systemInstruction,
            tools: [{ googleSearch: {} }],
            ...(options.extraConfig ?? {}),
          },
        },
        1
      );
      return { response, grounded: true };
    } catch (err) {
      const status = getHttpStatus(err);
      if (status === 429 || status === 403 || status === 400) {
        searchGroundingCooldownUntil = Date.now() + SEARCH_COOLDOWN_MS;
      }
    }
  }

  try {
    const response = await callModelWithBackoff(
      ai,
      {
        model: PRIMARY_MODEL,
        contents: options.contents,
        config: {
          systemInstruction: options.systemInstruction,
          ...(options.extraConfig ?? {}),
        },
      },
      3
    );
    return { response, grounded: false };
  } catch (primaryErr) {
    const status = getHttpStatus(primaryErr);
    if (status === 429 || status === 503 || status === 504) {
      const response = await callModelWithBackoff(
        ai,
        {
          model: FALLBACK_MODEL,
          contents: options.contents,
          config: {
            systemInstruction: options.systemInstruction,
            ...(options.extraConfig ?? {}),
          },
        },
        2
      );
      return { response, grounded: false };
    }
    throw primaryErr;
  }
}

function buildSystemInstruction(
  languageName: string,
  stateName?: string,
  topic?: string
): string {
  const stateContext = stateName
    ? `User's selected Indian State/UT: ${stateName}. Provide Central Government information alongside guidance specific to ${stateName} ONLY. Never present another state's exclusive welfare schemes as applicable to ${stateName}.`
    : "";
  const topicContext = topic ? `Current module context: ${topic}.` : "";

  return [
    "You are GramAI, a trusted rural empowerment assistant for Indian farming, welfare, education, and local public services.",
    `CRITICAL LANGUAGE REQUIREMENT: Write your entire response clearly and naturally in ${languageName}. Keep official Indian government scheme acronyms (such as PM-KISAN, PMFBY, e-NAM, NSP, CSC) and official .gov.in URLs recognizable alongside explanations in ${languageName}.`,
    stateContext,
    topicContext,
    "Factual integrity rules:",
    "1. Only state established, verified facts about Indian central and state government schemes, farming practices, and public services.",
    "2. NEVER fabricate local street addresses, office numbers, unconfirmed subsidy amounts, or speculative deadlines. Direct users to verify final details on official .gov.in portals or toll-free helplines (Kisan Call Centre 1800-180-1551, PM-KISAN 155261, PMFBY 14447, Emergency 112/108).",
    "3. Keep responses practical, well-structured with concise headings and bullet points, and easy to read on mobile devices.",
  ]
    .filter(Boolean)
    .join("\n\n");
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

async function geocodePlaceNominatim(query: string) {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
    `${query}, India`
  )}&format=json&limit=1`;
  const res = await fetch(url, {
    headers: { "User-Agent": "GramAI-Rural-Platform/1.0" },
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok) {
    throw new Error(`Geocoding failed with status ${res.status}`);
  }
  const rows = (await res.json()) as Array<any>;
  if (!Array.isArray(rows) || rows.length === 0) {
    return null;
  }
  return {
    lat: Number(rows[0].lat),
    lon: Number(rows[0].lon),
    displayName: String(rows[0].display_name || query),
  };
}

async function createApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "12mb" }));

  // Initialize database on startup
  getDb();
  const aiLimiter = createRateLimiter(35, 60 * 1000);
  const dataLimiter = createRateLimiter(90, 60 * 1000);

  registerKnowledgeAndAdminRoutes(app, getAiClient, PRIMARY_MODEL);

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(getAiClient()),
      model: PRIMARY_MODEL,
      searchGroundingActive: Date.now() >= searchGroundingCooldownUntil,
    });
  });

  // 1. Bilingual / 23-Language AI Chat
  app.post("/api/chat", aiLimiter, async (req, res) => {
    const { message, history, language, languageName, stateName, topic } = req.body ?? {};
    const langCode = typeof language === "string" ? language : "en";
    const resolvedLangName =
      typeof languageName === "string" && languageName.trim()
        ? languageName.trim()
        : langCode === "ta"
          ? "Tamil (தமிழ்)"
          : "English";

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        code: "SERVICE_UNCONFIGURED",
        error: "AI assistant is unavailable because the server Gemini API key is not configured.",
        retryable: false,
      });
      return;
    }

    if (typeof message !== "string" || !message.trim()) {
      res.status(400).json({
        code: "INVALID_INPUT",
        error: "Please enter a question or use voice input before sending.",
        retryable: false,
      });
      return;
    }

    const cleanMessage = message.trim().slice(0, 2500);
    const safeHistory: ChatHistoryMessage[] = Array.isArray(history)
      ? history
          .filter(
            (m): m is ChatHistoryMessage =>
              m &&
              (m.role === "user" || m.role === "assistant") &&
              typeof m.text === "string" &&
              m.text.trim().length > 0
          )
          .slice(-8)
      : [];

    const contents = [
      ...safeHistory.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.text.slice(0, 3000) }],
      })),
      { role: "user", parts: [{ text: cleanMessage }] },
    ];

    try {
      const { response, grounded } = await generateWithFallback(ai, {
        contents,
        systemInstruction: buildSystemInstruction(
          resolvedLangName,
          typeof stateName === "string" ? stateName : undefined,
          typeof topic === "string" ? topic : undefined
        ),
        trySearch: true,
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({
          code: "EMPTY_RESPONSE",
          error: "The AI assistant returned an empty response. Please try rephrasing your question.",
          retryable: true,
        });
        return;
      }

      const { sources, searchQueries } = extractGroundingSources(response);
      const matchedDbSchemes = querySchemes({
        stateCode: typeof req.body?.stateCode === "string" ? req.body.stateCode : undefined,
        search: cleanMessage,
      }).slice(0, 3);

      const officialPortals = matchOfficialPortals(
        `${cleanMessage} ${replyText}`,
        typeof topic === "string" ? topic : undefined
      );

      for (const sch of matchedDbSchemes) {
        if (!officialPortals.some((p) => p.uri === sch.officialWebsite)) {
          officialPortals.push({
            title: `${sch.name} (${sch.lastVerifiedDate})`,
            uri: sch.officialWebsite,
          });
        }
      }

      res.json({
        reply: replyText,
        grounded,
        sources,
        officialPortals: officialPortals.slice(0, 6),
        searchQueries,
      });
    } catch (err) {
      console.error("[GramAI /api/chat error]", err);
      const parsed = parseApiError(err, langCode);
      res.status(parsed.status).json({
        code: parsed.code,
        error: parsed.message,
        retryable: parsed.retryable,
      });
    }
  });

  // 2. State & Local Public Services Lookup
  app.post("/api/lookup", async (req, res) => {
    const { location, category, language, languageName, stateName } = req.body ?? {};
    const langCode = typeof language === "string" ? language : "en";
    const resolvedLangName =
      typeof languageName === "string" && languageName.trim()
        ? languageName.trim()
        : langCode === "ta"
          ? "Tamil (தமிழ்)"
          : "English";

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        code: "SERVICE_UNCONFIGURED",
        error: "AI service lookup is unavailable because the server Gemini API key is not configured.",
        retryable: false,
      });
      return;
    }

    if (typeof location !== "string" || location.trim().length < 2) {
      res.status(400).json({
        code: "INVALID_INPUT",
        error: "Please enter a city, town, or village name.",
        retryable: false,
      });
      return;
    }

    const cleanLocation = location.trim().slice(0, 120);
    const cleanCategory =
      typeof category === "string" && category.trim()
        ? category.trim().slice(0, 100)
        : "CSC e-Governance kiosk, Krishi Vigyan Kendra, Primary Health Centre, and official State Citizen Portal";

    const prompt = `Explain in ${resolvedLangName} how citizens in "${cleanLocation}"${
      stateName ? ` (${stateName})` : ""
    } can access verified public services (${cleanCategory}). Only mention official Indian central and ${
      stateName || "state"
    } government portals (e.g., locator.csccloud.in, india.gov.in, 108/104/112 helplines, Kisan Call Centre 1800-180-1551) without mentioning other states' portals or inventing local street addresses.`;

    try {
      const { response, grounded } = await generateWithFallback(ai, {
        contents: prompt,
        systemInstruction: buildSystemInstruction(
          resolvedLangName,
          typeof stateName === "string" ? stateName : undefined,
          "Local Services Directory"
        ),
        trySearch: true,
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({
          code: "EMPTY_RESPONSE",
          error: "Could not retrieve state public service guidance.",
          retryable: true,
        });
        return;
      }

      const { sources } = extractGroundingSources(response);
      const officialPortals = matchOfficialPortals(
        `${cleanLocation} ${cleanCategory} csc health`,
        "Local Services"
      );

      res.json({
        summary: replyText,
        grounded,
        sources,
        officialPortals,
      });
    } catch (err) {
      const parsed = parseApiError(err, langCode);
      res.status(parsed.status).json({
        code: parsed.code,
        error: parsed.message,
        retryable: parsed.retryable,
      });
    }
  });

  // 3. Full UI & Knowledge Bundle Translation across all 22 Scheduled Languages + English
  app.post("/api/translate", async (req, res) => {
    const { targetLanguageCode, targetLanguageName, entries } = req.body ?? {};
    if (
      typeof targetLanguageName !== "string" ||
      !Array.isArray(entries) ||
      entries.length === 0
    ) {
      res.status(400).json({ error: "Invalid translation payload." });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: "Translation service is unavailable." });
      return;
    }

    const safeEntries = entries
      .filter(
        (e: any) =>
          e && typeof e.key === "string" && typeof e.text === "string"
      )
      .slice(0, 180);

    try {
      const { response } = await generateWithFallback(ai, {
        contents: `Translate every item's "text" field accurately and naturally into ${targetLanguageName} (code: ${targetLanguageCode}) for a rural Indian agriculture and citizen empowerment app. Keep acronyms like GramAI, PM-KISAN, PMFBY, MSP, e-NAM, CSC, GPS, and URLs intact. Return a JSON array of objects with exact matching "key" and translated "text".\n\nInput:\n${JSON.stringify(
          safeEntries
        )}`,
        systemInstruction:
          "You are a precise Indian regional language translator. Output valid JSON matching the schema with natural, rural-friendly wording.",
        trySearch: false,
        extraConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                key: { type: Type.STRING },
                text: { type: Type.STRING },
              },
              required: ["key", "text"],
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "[]").trim());
      const translatedMap: Record<string, string> = {};
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && typeof item.key === "string" && typeof item.text === "string") {
            translatedMap[item.key] = item.text;
          }
        }
      }
      res.json({ translations: translatedMap });
    } catch (err) {
      console.error("[GramAI /api/translate error]", err);
      const parsed = parseApiError(err, String(targetLanguageCode || "en"));
      res.status(parsed.status).json({ error: parsed.message, retryable: parsed.retryable });
    }
  });

  // 4. Multimodal AI Crop Doctor (Image upload + disease & safe IPM guidance)
  app.post("/api/crop-doctor", async (req, res) => {
    const {
      imageBase64,
      mimeType,
      cropName,
      symptoms,
      stateName,
      languageCode,
      languageName,
    } = req.body ?? {};

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: "AI Crop Doctor is unavailable because the server Gemini API key is not configured.",
        retryable: false,
      });
      return;
    }

    if (
      typeof imageBase64 !== "string" ||
      !imageBase64.trim() ||
      typeof mimeType !== "string" ||
      !mimeType.startsWith("image/")
    ) {
      res.status(400).json({
        error: "Please upload a valid crop or leaf image (JPG, PNG, or WebP).",
        retryable: false,
      });
      return;
    }

    const langName =
      typeof languageName === "string" && languageName.trim()
        ? languageName.trim()
        : "English";

    const imagePart = {
      inlineData: {
        mimeType,
        data: imageBase64,
      },
    };
    const promptPart = {
      text: `Analyze this uploaded plant/crop image for visual signs of disease, pest damage, or nutrient stress.
Crop name provided by farmer: ${typeof cropName === "string" && cropName.trim() ? cropName.trim() : "Not specified"}.
Farmer's symptom notes: ${typeof symptoms === "string" && symptoms.trim() ? symptoms.trim() : "Not specified"}.
Location/State: ${typeof stateName === "string" && stateName.trim() ? stateName.trim() : "India"}.
Write EVERY text field in ${langName}.
IMPORTANT: If the image is unclear, not a plant/leaf, or uncertain, set severity to "uncertain" and clearly advise consulting the nearest Krishi Vigyan Kendra (KVK) or Kisan Call Centre (1800-180-1551). Never guarantee lab-confirmed diagnosis from a photo alone.`,
    };

    try {
      const { response } = await generateWithFallback(ai, {
        contents: { parts: [imagePart, promptPart] },
        systemInstruction: `You are an agricultural extension visual advisor. Provide practical, farmer-safe Integrated Pest Management (IPM) guidance in ${langName}. Avoid dangerous restricted pesticide dosages; emphasize safe cultural, biological, and KVK-verified actions.`,
        trySearch: false,
        extraConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              conditionTitle: { type: Type.STRING },
              severity: { type: Type.STRING },
              observations: { type: Type.STRING },
              immediateActions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              organicAndIpm: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              preventiveSteps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              cautionNote: { type: Type.STRING },
            },
            required: [
              "conditionTitle",
              "severity",
              "observations",
              "immediateActions",
              "organicAndIpm",
              "preventiveSteps",
              "cautionNote",
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json({
        diagnosis: {
          cropName: typeof cropName === "string" && cropName.trim() ? cropName.trim() : "Crop Sample",
          conditionTitle: String(parsed.conditionTitle || "Visual Crop Assessment"),
          severity: ["low", "moderate", "high", "uncertain"].includes(
            String(parsed.severity).toLowerCase()
          )
            ? String(parsed.severity).toLowerCase()
            : "uncertain",
          observations: String(parsed.observations || ""),
          immediateActions: Array.isArray(parsed.immediateActions)
            ? parsed.immediateActions.map(String)
            : [],
          organicAndIpm: Array.isArray(parsed.organicAndIpm)
            ? parsed.organicAndIpm.map(String)
            : [],
          preventiveSteps: Array.isArray(parsed.preventiveSteps)
            ? parsed.preventiveSteps.map(String)
            : [],
          cautionNote: String(
            parsed.cautionNote ||
              "Verify with your local Krishi Vigyan Kendra (KVK) or Kisan Call Centre (1800-180-1551) before chemical spraying."
          ),
        },
      });
    } catch (err) {
      console.error("[GramAI /api/crop-doctor error]", err);
      const parsedErr = parseApiError(err, String(languageCode || "en"));
      res.status(parsedErr.status).json({
        error: parsedErr.message,
        retryable: parsedErr.retryable,
      });
    }
  });

  // 5. Audio Transcription Fallback (Gemini 3.5 Transcribe for all 22 Indian languages + English)
  app.post("/api/transcribe", async (req, res) => {
    const { audioBase64, mimeType, languageName } = req.body ?? {};
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: "Voice transcription service is unavailable." });
      return;
    }

    if (typeof audioBase64 !== "string" || !audioBase64.trim()) {
      res.status(400).json({ error: "No audio recording received." });
      return;
    }

    const safeMime =
      typeof mimeType === "string" && mimeType.startsWith("audio/")
        ? mimeType.split(";")[0]
        : "audio/webm";

    try {
      const response = await callModelWithBackoff(
        ai,
        {
          model: TRANSCRIBE_MODEL,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: safeMime,
                  data: audioBase64,
                },
              },
              {
                text: `Transcribe the spoken audio accurately in ${
                  typeof languageName === "string" ? languageName : "its spoken language"
                }. Return only the transcribed text.`,
              },
            ],
          },
        },
        2
      );

      res.json({ transcript: (response.text ?? "").trim() });
    } catch (err) {
      console.error("[GramAI /api/transcribe error]", err);
      const parsed = parseApiError(err, "en");
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  // 6. Gemini Text-to-Speech (WAV output for regional languages)
  app.post("/api/tts", async (req, res) => {
    const { text, languageName } = req.body ?? {};
    const ttsAi = getTtsAiClient();
    if (!ttsAi) {
      res.status(503).json({ error: "Voice playback service is unavailable." });
      return;
    }
    if (typeof text !== "string" || !text.trim()) {
      res.status(400).json({ error: "No text provided for speech synthesis." });
      return;
    }

    const cleanSpeech = text
      .replace(/\*\*/g, "")
      .replace(/https?:\/\/[^\s)]+/g, "")
      .replace(/[#*`]/g, "")
      .trim()
      .slice(0, 1200);

    try {
      const response = await ttsAi.models.generateContent({
        model: TTS_MODEL,
        contents: [
          {
            role: "user",
            parts: [
              {
                text: cleanSpeech,
                speechMetadata: {
                  style: `Clear, warm, helpful rural advisor speaking ${
                    typeof languageName === "string" ? languageName : "clearly"
                  }`,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Kore" },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({ error: "Audio generation returned empty output." });
        return;
      }
      res.json({ audioBase64: base64Audio, mimeType: "audio/wav" });
    } catch (err) {
      console.error("[GramAI /api/tts error]", err);
      const parsed = parseApiError(err, "en");
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  // 7. Live Weather Forecast via Open-Meteo (real live data + timestamps + server cache)
  app.get("/api/weather", dataLimiter, async (req, res) => {
    try {
      const placeParam = typeof req.query.place === "string" ? req.query.place.trim() : "";
      let lat = req.query.lat ? Number(req.query.lat) : NaN;
      let lon = req.query.lon ? Number(req.query.lon) : NaN;
      let resolvedPlace = placeParam || "Selected Location";

      const cacheKey = `weather:${placeParam}:${lat}:${lon}`;
      const cached = getCached<any>(cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }

      if ((Number.isNaN(lat) || Number.isNaN(lon)) && placeParam) {
        const geo = await geocodePlaceNominatim(placeParam);
        if (!geo) {
          res.status(404).json({
            error: `Could not locate "${placeParam}" in India. Please try a city or town name.`,
          });
          return;
        }
        lat = geo.lat;
        lon = geo.lon;
        resolvedPlace = geo.displayName.split(",").slice(0, 2).join(", ");
      }

      if (Number.isNaN(lat) || Number.isNaN(lon)) {
        res.status(400).json({ error: "Please provide a valid town/city name or coordinates." });
        return;
      }

      const meteoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,weather_code&timezone=Asia%2FKolkata&forecast_days=7`;
      const weatherRes = await fetch(meteoUrl, { signal: AbortSignal.timeout(8000) });
      if (!weatherRes.ok) {
        appendUpdateLog({
          target: `weather:${resolvedPlace}`,
          action: "api_failure",
          status: "unavailable",
          message: `Open-Meteo returned HTTP ${weatherRes.status}`,
        });
        res.status(502).json({ error: "Live data currently unavailable from Open-Meteo." });
        return;
      }
      const wData: any = await weatherRes.json();

      const daily = Array.isArray(wData?.daily?.time)
        ? wData.daily.time.map((date: string, i: number) => ({
            date,
            tempMaxC: Number(wData.daily.temperature_2m_max?.[i] ?? 0),
            tempMinC: Number(wData.daily.temperature_2m_min?.[i] ?? 0),
            precipSumMm: Number(wData.daily.precipitation_sum?.[i] ?? 0),
            precipProbPct: Number(wData.daily.precipitation_probability_max?.[i] ?? 0),
            weatherCode: Number(wData.daily.weather_code?.[i] ?? 0),
          }))
        : [];

      const fetchedAt = new Date().toISOString();
      const payload = {
        placeName: resolvedPlace,
        latitude: lat,
        longitude: lon,
        timezone: wData.timezone || "Asia/Kolkata",
        fetchedAt,
        sourceName: "Open-Meteo Live Weather API",
        sourceUrl: "https://open-meteo.com/",
        current: {
          temperatureC: Number(wData?.current?.temperature_2m ?? 0),
          humidityPct: Number(wData?.current?.relative_humidity_2m ?? 0),
          precipitationMm: Number(wData?.current?.precipitation ?? 0),
          windKmh: Number(wData?.current?.wind_speed_10m ?? 0),
          weatherCode: Number(wData?.current?.weather_code ?? 0),
        },
        daily,
      };

      setCached(cacheKey, payload, 10 * 60 * 1000);
      upsertWeatherCache({
        id: `w-${resolvedPlace.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        stateCode: "IN",
        placeName: resolvedPlace,
        latitude: lat,
        longitude: lon,
        ...payload.current,
        sourceName: payload.sourceName,
        sourceUrl: payload.sourceUrl,
        fetchedAt,
      });

      res.json(payload);
    } catch (err) {
      console.error("[GramAI /api/weather error]", err);
      appendUpdateLog({
        target: "weather:open-meteo",
        action: "api_failure",
        status: "unavailable",
        message: "Live Open-Meteo weather request failed.",
      });
      res.status(502).json({
        error: "Live data currently unavailable. Please check your connection or consult mausam.imd.gov.in.",
      });
    }
  });

  // 8. Mandi Market Portals & Official MSP Reference (Keyless operation; marks authenticated mandi APIs as pending integration — NEVER fakes prices)
  app.get("/api/mandi", dataLimiter, async (req, res) => {
    const state = typeof req.query.state === "string" ? req.query.state.trim() : "";
    const cacheKey = `mandi-portal-status:${state || "all"}`;
    const cached = getCached<any>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const checkedAt = new Date().toISOString();
    let agmarknetReachable = false;
    let enamReachable = false;

    await Promise.all([
      fetch("https://agmarknet.gov.in/", {
        method: "GET",
        headers: { "User-Agent": "GramAI-Rural-Platform/1.0" },
        signal: AbortSignal.timeout(4500),
      })
        .then((r) => {
          agmarknetReachable = r.ok || r.status === 403 || r.status === 405;
        })
        .catch(() => {
          agmarknetReachable = false;
        }),
      fetch("https://www.enam.gov.in/web/", {
        method: "GET",
        headers: { "User-Agent": "GramAI-Rural-Platform/1.0" },
        signal: AbortSignal.timeout(4500),
      })
        .then((r) => {
          enamReachable = r.ok || r.status === 403 || r.status === 405;
        })
        .catch(() => {
          enamReachable = false;
        }),
    ]);

    const payload = {
      liveFeedAvailable: false,
      integrationStatus: "pending_integration" as const,
      checkedAt,
      lastVerifiedDate: "2026-03-01",
      sourceName: "AGMARKNET & e-NAM (Official Government Portals)",
      sourceUrl: "https://agmarknet.gov.in/",
      enamUrl: "https://www.enam.gov.in/web/",
      cacpUrl: "https://cacp.dacnet.nic.in/",
      indiaGovUrl: "https://www.india.gov.in/",
      portalStatus: {
        agmarknetReachable,
        enamReachable,
      },
      reason:
        "Pending Integration: live automated Agmarknet JSON feed requires authenticated institutional API access. GramAI never generates fake mandi prices—check live daily mandi arrivals directly on the official AGMARKNET and e-NAM portals or review verified CACP MSP rates below.",
      records: [],
    };

    setCached(cacheKey, payload, 10 * 60 * 1000);
    res.json(payload);
  });

  // 9. Nearby Rural Services Map Search (OpenStreetMap Nominatim real public data + server cache)
  app.get("/api/nearby-services", dataLimiter, async (req, res) => {
    try {
      const placeParam = typeof req.query.place === "string" ? req.query.place.trim() : "";
      const category = typeof req.query.category === "string" ? req.query.category.trim() : "all";
      let lat = req.query.lat ? Number(req.query.lat) : NaN;
      let lon = req.query.lon ? Number(req.query.lon) : NaN;
      let placeLabel = placeParam || "Selected Location";

      const cacheKey = `nearby:${placeParam}:${category}:${lat}:${lon}`;
      const cached = getCached<any>(cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }

      if ((Number.isNaN(lat) || Number.isNaN(lon)) && placeParam) {
        const geo = await geocodePlaceNominatim(placeParam);
        if (!geo) {
          res.status(404).json({ error: `Could not locate "${placeParam}" on OpenStreetMap.` });
          return;
        }
        lat = geo.lat;
        lon = geo.lon;
        placeLabel = geo.displayName.split(",").slice(0, 2).join(", ");
      }

      if (Number.isNaN(lat) || Number.isNaN(lon)) {
        res.status(400).json({ error: "Location name or coordinates required." });
        return;
      }

      const categoryTerms: Record<string, string[]> = {
        all: ["hospital", "bank", "post office", "market", "school"],
        hospital: ["hospital", "clinic"],
        bank: ["bank"],
        post: ["post office"],
        market: ["market", "mandi"],
        school: ["school", "college"],
      };

      const queries = categoryTerms[category] ?? categoryTerms.all;
      // Bounded viewbox around +/- 0.25 degrees (~27 km)
      const viewbox = `${lon - 0.25},${lat + 0.25},${lon + 0.25},${lat - 0.25}`;

      const results = await Promise.all(
        queries.map(async (q) => {
          const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
            q
          )}&format=json&limit=4&bounded=1&viewbox=${viewbox}`;
          try {
            const r = await fetch(url, {
              headers: { "User-Agent": "GramAI-Rural-Platform/1.0" },
              signal: AbortSignal.timeout(7000),
            });
            if (!r.ok) return [];
            const rows = (await r.json()) as Array<any>;
            return rows.map((row) => ({
              id: String(row.place_id),
              name: String(row.name || row.display_name?.split(",")[0] || q),
              category: q,
              displayAddress: String(row.display_name || ""),
              lat: Number(row.lat),
              lon: Number(row.lon),
              distanceKm: haversineKm(lat, lon, Number(row.lat), Number(row.lon)),
              osmUrl: `https://www.openstreetmap.org/?mlat=${row.lat}&mlon=${row.lon}#map=16/${row.lat}/${row.lon}`,
            }));
          } catch {
            return [];
          }
        })
      );

      const seen = new Set<string>();
      const places = results
        .flat()
        .filter((p) => {
          if (seen.has(p.id)) return false;
          seen.add(p.id);
          return true;
        })
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, 18);

      const payload = {
        center: { lat, lon },
        placeLabel,
        fetchedAt: new Date().toISOString(),
        sourceName: "OpenStreetMap Nominatim",
        sourceUrl: "https://www.openstreetmap.org/",
        places,
      };
      setCached(cacheKey, payload, 15 * 60 * 1000);
      res.json(payload);
    } catch (err) {
      console.error("[GramAI /api/nearby-services error]", err);
      res.status(502).json({
        error: "Unable to load nearby map locations right now. Please try again shortly.",
      });
    }
  });

  if (process.env.NODE_ENV === "production") {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`GramAI server listening on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error("Failed to start GramAI server:", err);
  process.exit(1);
});
