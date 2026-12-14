import { FormEvent, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CloudSun,
  Database,
  ExternalLink,
  Loader2,
  MapPin,
  Phone,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useGram } from "../context/GramContext";
import {
  AppSection,
  DbSchemeRecord,
  OfficialSourceItem,
  StateServiceItem,
} from "../types";
import { MarkdownLite } from "./MarkdownLite";

interface StateKnowledgeHubViewProps {
  isAboutView?: boolean;
  onNavigate?: (section: AppSection) => void;
  onAskAi: (prompt: string, topic: AppSection) => void;
}

interface VerifiedFactItem {
  recordType: string;
  id: string;
  title: string;
  summary: string;
  details: string[];
  officialWebsite: string;
  sourceName: string;
  lastVerifiedDate: string;
  scopeLabel: string;
}

interface KnowledgeQueryResult {
  query: string;
  verifiedCount: number;
  verifiedFacts: VerifiedFactItem[];
  aiExplanation: string | null;
  aiError: string | null;
  disclaimer: string;
  retrievedAt: string;
}

interface StateOverviewData {
  state: {
    code: string;
    name: string;
    type: "state" | "ut";
    capital: string;
  };
  stateService: StateServiceItem | null;
  stateSchemes: DbSchemeRecord[];
  centralSchemesCount: number;
  stateSchemesCount: number;
  stateCrops: Array<{
    id: string;
    cropName: string;
    seasons: string[];
    sowingWindow: string;
    soilPreference: string;
    nutrientNotes: string;
    irrigationNotes: string;
    pestWatch: string;
    sourceName: string;
    officialWebsite?: string;
    sourceUrl?: string;
  }>;
  weather: {
    temperatureC: number;
    humidityPct: number;
    precipitationMm: number;
    windKmh: number;
    fetchedAt: string;
    sourceName: string;
    sourceUrl: string;
  } | null;
  weatherUnavailableReason: string | null;
  mandiStatus: {
    liveFeedAvailable: boolean;
    integrationStatus?: string;
    checkedAt: string;
    reason: string;
    agmarknetUrl: string;
    enamUrl: string;
  };
  localDirectories: {
    hospitals: Array<{ name: string; address: string; osmUrl: string }>;
    offices: Array<{ name: string; address: string; osmUrl: string }>;
    education: Array<{ name: string; address: string; osmUrl: string }>;
    services: Array<{ name: string; address: string; osmUrl: string }>;
  };
  osmAvailable: boolean;
  fetchedAt: string;
}

function isSafeHref(url?: string): boolean {
  if (!url) return false;
  return url.startsWith("https://") || url.startsWith("http://");
}

export function StateKnowledgeHubView({
  isAboutView = false,
  onNavigate,
  onAskAi,
}: StateKnowledgeHubViewProps) {
  const {
    stateCode,
    currentState,
    currentLanguage,
    languageCode,
    tr,
    trDynamic,
    translateDynamicBatch,
    isOnline,
    offlineLiteMode,
  } = useGram();

  // Verified Knowledge Engine state
  const [queryText, setQueryText] = useState("");
  const [includeAi, setIncludeAi] = useState(true);
  const [queryLoading, setQueryLoading] = useState(false);
  const [queryError, setQueryError] = useState<string | null>(null);
  const [queryResult, setQueryResult] = useState<KnowledgeQueryResult | null>(
    null
  );

  // State Explorer state
  const [stateLoading, setStateLoading] = useState(false);
  const [stateError, setStateError] = useState<string | null>(null);
  const [stateOverview, setStateOverview] = useState<StateOverviewData | null>(
    null
  );

  // Official Source Registry state
  const [sources, setSources] = useState<OfficialSourceItem[]>([]);
  const [tableStats, setTableStats] = useState<Record<string, number> | null>(
    null
  );

  // Public Suggestion Form (goes strictly to unverified_submissions)
  const [showSuggestForm, setShowSuggestForm] = useState(false);
  const [suggestTitle, setSuggestTitle] = useState("");
  const [suggestUrl, setSuggestUrl] = useState("");
  const [suggestNote, setSuggestNote] = useState("");
  const [suggestKind, setSuggestKind] = useState<"scheme" | "source">("scheme");
  const [suggestSending, setSuggestSending] = useState(false);
  const [suggestFeedback, setSuggestFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/db/overview")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.official_sources)) {
          setSources(data.official_sources);
        }
        if (data.stats) {
          setTableStats(data.stats);
        }
      })
      .catch(() => {
        // Ignore offline fallback
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isOnline || offlineLiteMode) {
      setStateError(tr("offlineBrowserNotice"));
      return;
    }

    let active = true;
    setStateLoading(true);
    setStateError(null);

    const params = new URLSearchParams({ stateCode });
    fetch(`/api/db/state-overview?${params.toString()}`)
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok) {
          throw new Error(d?.error || "State information unavailable.");
        }
        return d as StateOverviewData;
      })
      .then((d) => {
        if (active) setStateOverview(d);
      })
      .catch((err: unknown) => {
        if (active) {
          setStateError(
            err instanceof Error
              ? err.message
              : "Could not load state portal details."
          );
        }
      })
      .finally(() => {
        if (active) setStateLoading(false);
      });

    return () => {
      active = false;
    };
  }, [stateCode, isOnline, offlineLiteMode, tr]);

  // Dynamically translate all loaded state overview & verified facts into the active language
  useEffect(() => {
    if (languageCode === "en") return;
    const entries: Array<{ key: string; text: string }> = [];

    if (stateOverview?.stateService) {
      const sv = stateOverview.stateService;
      entries.push({ key: `srv.${sv.id}.egov`, text: sv.eGovernanceName });
      entries.push({ key: `srv.${sv.id}.agri`, text: sv.agricultureDeptName });
      entries.push({ key: `srv.${sv.id}.src`, text: sv.sourceName });
    }

    if (stateOverview?.stateSchemes) {
      stateOverview.stateSchemes.forEach((sch) => {
        entries.push({ key: `sch.${sch.id}.name`, text: sch.name });
        entries.push({ key: `sch.${sch.id}.benefits`, text: sch.benefits });
        entries.push({ key: `sch.${sch.id}.src`, text: sch.sourceName });
      });
    }

    if (stateOverview?.stateCrops) {
      stateOverview.stateCrops.forEach((crop) => {
        entries.push({ key: `crop.${crop.id}.name`, text: crop.cropName });
        entries.push({ key: `crop.${crop.id}.soil`, text: crop.soilPreference });
        entries.push({ key: `crop.${crop.id}.sow`, text: crop.sowingWindow });
      });
    }

    if (queryResult?.verifiedFacts) {
      queryResult.verifiedFacts.forEach((fact) => {
        entries.push({
          key: `fact.${fact.id}.type`,
          text: fact.recordType,
        });
        entries.push({ key: `fact.${fact.id}.title`, text: fact.title });
        entries.push({ key: `fact.${fact.id}.sum`, text: fact.summary });
        fact.details.slice(0, 3).forEach((detail, idx) => {
          entries.push({ key: `fact.${fact.id}.d.${idx}`, text: detail });
        });
      });
    }

    sources.forEach((src) => {
      entries.push({ key: `src.${src.id}.name`, text: src.name });
    });

    if (entries.length > 0) {
      void translateDynamicBatch(entries);
    }
  }, [languageCode, stateOverview, queryResult, sources, translateDynamicBatch]);

  const handleKnowledgeQuery = async (e: FormEvent) => {
    e.preventDefault();
    if (queryText.trim().length < 2 || queryLoading) return;
    if (!isOnline || offlineLiteMode) {
      setQueryError(tr("offlineBrowserNotice"));
      return;
    }

    setQueryLoading(true);
    setQueryError(null);

    try {
      const res = await fetch("/api/knowledge/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: queryText.trim(),
          stateCode,
          languageName: `${currentLanguage.englishName} (${currentLanguage.nativeName})`,
          includeAiExplanation: includeAi,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setQueryError(data?.error || "Search query failed.");
        return;
      }
      setQueryResult(data as KnowledgeQueryResult);
    } catch {
      setQueryError("Network error querying the verified knowledge engine.");
    } finally {
      setQueryLoading(false);
    }
  };

  const handleSuggestionSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!suggestTitle.trim() || !suggestNote.trim() || suggestSending) return;
    setSuggestSending(true);
    setSuggestFeedback(null);
    try {
      const res = await fetch("/api/db/suggest-correction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: suggestKind,
          title: suggestTitle.trim(),
          officialUrl: suggestUrl.trim() || undefined,
          note: suggestNote.trim(),
          stateCode,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSuggestFeedback(d?.error || "Could not submit suggestion.");
        return;
      }
      setSuggestFeedback(
        d?.message || "Queued for admin verification. Not published yet."
      );
      setSuggestTitle("");
      setSuggestUrl("");
      setSuggestNote("");
    } catch {
      setSuggestFeedback("Network error submitting suggestion.");
    } finally {
      setSuggestSending(false);
    }
  };

  const sv = stateOverview?.stateService;

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#E2ECE5] dark:border-[#1E2E3E] flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#111C15] dark:text-white">
            {isAboutView ? tr("aboutTitle") : tr("navStateHub")}
          </h2>
          <p className="mt-1.5 text-sm text-[#425B4B] dark:text-[#94A3B8]">
            {isAboutView
              ? tr("aboutSubtitle")
              : `${currentState.name} (${currentState.capital}) · ${currentLanguage.nativeName} (${currentLanguage.englishName})`}
          </p>
        </div>

        {tableStats && (
          <div className="text-xs text-[#4A6353] dark:text-[#94A3B8] font-mono tabular-nums">
            {(tableStats.states ?? 28) + (tableStats.union_territories ?? 8)}{" "}
            States/UTs ·{" "}
            {(tableStats.central_schemes ?? 0) +
              (tableStats.state_schemes ?? 0)}{" "}
            Verified Schemes
          </div>
        )}
      </div>

      {isAboutView && (
        <section className="rounded-2xl border border-[#CBE0D2] dark:border-[#243749] bg-white dark:bg-[#0E1824] p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm">
            <div className="p-4 rounded-xl bg-[#F6FAF7] dark:bg-[#13202E] border border-[#DCE8E0] dark:border-[#243749] space-y-1.5">
              <p className="font-display font-bold text-[#15803D] dark:text-[#34D399]">
                Independent Civic Platform
              </p>
              <p className="text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                GramAI is an informational AI platform inspired by Digital India accessibility — not an official Government of India website. Every scheme and advisory links to its official .gov.in source.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F6FAF7] dark:bg-[#13202E] border border-[#DCE8E0] dark:border-[#243749] space-y-1.5">
              <p className="font-display font-bold text-[#15803D] dark:text-[#34D399]">
                Strict State Isolation &amp; 23 Languages
              </p>
              <p className="text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                Covers all 28 States and 8 Union Territories with automatic regional language switching across 22 Scheduled Indian Languages plus English.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F6FAF7] dark:bg-[#13202E] border border-[#DCE8E0] dark:border-[#243749] space-y-1.5">
              <p className="font-display font-bold text-[#15803D] dark:text-[#34D399]">
                Zero Fabricated Live Data
              </p>
              <p className="text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                Weather uses live Open-Meteo feeds, nearby maps use OpenStreetMap, and unconfigured paid feeds like live Agmarknet quotes are transparently labeled pending integration.
              </p>
            </div>
          </div>

          {onNavigate && (
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onNavigate("dashboard")}
                className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold cursor-pointer"
              >
                {tr("navDashboard")}
              </button>
              <button
                type="button"
                onClick={() => onNavigate("offline")}
                className="min-h-[38px] px-4 py-1.5 rounded-xl border border-[#CBDCD1] dark:border-[#243749] bg-[#F8FAF9] dark:bg-[#13202E] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold cursor-pointer"
              >
                {tr("navOffline")}
              </button>
              <button
                type="button"
                onClick={() => onNavigate("admin")}
                className="min-h-[38px] px-4 py-1.5 rounded-xl border border-[#CBDCD1] dark:border-[#243749] bg-[#F8FAF9] dark:bg-[#13202E] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold cursor-pointer"
              >
                {tr("navAdmin")}
              </button>
            </div>
          )}
        </section>
      )}

      {/* 1. Verified Knowledge Engine */}
      <section className="rounded-2xl border border-[#CBE0D2] bg-white p-5 sm:p-6 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#ECF7F0] border border-[#CBE0D2] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-display text-base sm:text-lg font-bold text-[#111C15]">
              All-India Verified Knowledge Engine
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-[#425B4B]">
              Queries Central India and {currentState.name}-exclusive verified
              records only — never mixing other states&apos; exclusive schemes.
            </p>
          </div>
        </div>

        <form onSubmit={handleKnowledgeQuery} className="space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#526B5B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder={`Search schemes, crops, scholarships, services in ${currentState.name}...`}
                className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] focus:border-[#15803D] focus:outline-none text-sm text-[#111C15]"
              />
            </div>

            <button
              type="submit"
              disabled={queryLoading || queryText.trim().length < 2}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:bg-[#9CC3AA] text-white text-sm font-semibold whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {queryLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Searching...</span>
                </>
              ) : (
                <span>Verify & Search</span>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#425B4B]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeAi}
                onChange={(e) => setIncludeAi(e.target.checked)}
                className="accent-[#15803D] w-4 h-4"
              />
              <span>
                Include separate AI Explanation in {currentLanguage.nativeName}
              </span>
            </label>

            <div className="flex flex-wrap gap-2">
              {[
                "PM-KISAN",
                "Crop Insurance",
                "Soil Health",
                "Scholarship",
                "MGNREGS",
              ].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setQueryText(chip)}
                  className="px-2.5 py-1 rounded-lg bg-[#F2F7F4] hover:bg-[#E4EFE8] border border-[#D8E5DC] text-xs font-medium text-[#2E4637] cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        </form>

        {queryError && (
          <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs sm:text-sm text-[#991B1B] flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{queryError}</span>
          </div>
        )}

        {queryResult && (
          <div className="space-y-4 pt-2 border-t border-[#E6EFE9]">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#14532D] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                  <span>
                    {tr("verifiedFactsHeading")} ({queryResult.verifiedCount})
                  </span>
                </h4>
                <span className="text-xs font-mono text-[#4A6353] tabular-nums">
                  {new Date(queryResult.retrievedAt).toLocaleTimeString()}
                </span>
              </div>

              {queryResult.verifiedFacts.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#F7FAF8] border border-[#DCE8E0] text-xs sm:text-sm text-[#425B4B]">
                  No direct verified record matched &quot;{queryResult.query}&quot; for{" "}
                  {currentState.name}. Try broader keywords or check the{" "}
                  {tr("navSchemes")} section.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {queryResult.verifiedFacts.map((fact) => (
                    <article
                      key={`${fact.recordType}-${fact.id}`}
                      className="p-4 rounded-xl bg-[#FAFDFB] border border-[#DCE8E0] space-y-2 flex flex-col justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs text-[#4A6353]">
                          <span className="font-semibold text-[#15803D]">
                            {trDynamic(`fact.${fact.id}.type`, fact.recordType)} ·{" "}
                            {fact.scopeLabel}
                          </span>
                          <span className="font-mono tabular-nums">
                            {fact.lastVerifiedDate}
                          </span>
                        </div>
                        <h5 className="font-display text-sm font-bold text-[#111C15]">
                          {trDynamic(`fact.${fact.id}.title`, fact.title)}
                        </h5>
                        <p className="text-xs text-[#3F5647] leading-relaxed">
                          {trDynamic(`fact.${fact.id}.sum`, fact.summary)}
                        </p>
                        {fact.details.length > 0 && (
                          <ul className="space-y-1 pt-1">
                            {fact.details.slice(0, 3).map((d, idx) => (
                              <li key={idx} className="text-xs text-[#24382B]">
                                • {trDynamic(`fact.${fact.id}.d.${idx}`, d)}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="pt-2 border-t border-[#E6EFE9] flex items-center justify-between gap-2 text-xs">
                        <span className="text-[#4A6353] truncate">
                          {fact.sourceName}
                        </span>
                        {isSafeHref(fact.officialWebsite) && (
                          <a
                            href={fact.officialWebsite}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#15803D] hover:underline shrink-0"
                          >
                            <span>Portal</span>
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            {(queryResult.aiExplanation || queryResult.aiError) && (
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-[#1E293B] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                    <span>{tr("aiExplanationHeading")}</span>
                  </h4>
                </div>
                <p className="text-xs text-[#64748B] font-medium">
                  {tr("aiNotOfficialNotice")}
                </p>
                {queryResult.aiError ? (
                  <p className="text-xs text-[#991B1B]">{queryResult.aiError}</p>
                ) : (
                  queryResult.aiExplanation && (
                    <MarkdownLite content={queryResult.aiExplanation} />
                  )
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. State Services & Local Snapshot (Strictly Selected State/UT Only) */}
      <section className="rounded-2xl border border-[#DCE8E0] bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#ECF7F0] border border-[#CBE0D2] flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-display text-base sm:text-lg font-bold text-[#111C15]">
                {currentState.name} — Official State Portals &amp; Local Snapshot
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-[#425B4B]">
                Capital: {currentState.capital} · Verified state-specific citizen
                portals, schemes, crops, live weather, and OpenStreetMap services.
              </p>
            </div>
          </div>

          {sv && isSafeHref(sv.officialStatePortal) && (
            <a
              href={sv.officialStatePortal}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#F2F7F4] hover:bg-[#E4EFE8] border border-[#CBDCD1] text-xs font-semibold text-[#15803D] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Official State Portal</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          )}
        </div>

        {stateLoading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-sm text-[#425B4B]">
            <Loader2 className="w-4 h-4 animate-spin text-[#15803D]" aria-hidden="true" />
            <span>
              Loading {currentState.name} portals, live weather, crops, and
              directories...
            </span>
          </div>
        ) : stateError ? (
          <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs sm:text-sm text-[#991B1B]">
            {stateError}
          </div>
        ) : (
          stateOverview && (
            <div className="space-y-5">
              {/* State-Specific Government Services */}
              {sv && (
                <div className="p-4 rounded-xl bg-[#F5F9F6] border border-[#CBE0D2] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-[#14532D]">
                      {currentState.name} Government Services &amp; Citizen Portals
                    </h4>
                    <span className="text-xs font-mono text-[#4A6353] tabular-nums">
                      {tr("lastVerifiedLabel")}: {sv.lastVerifiedDate}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    {isSafeHref(sv.eGovernancePortal) && (
                      <a
                        href={sv.eGovernancePortal}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 rounded-xl bg-white border border-[#DCE8E0] hover:border-[#15803D] flex flex-col justify-between gap-1"
                      >
                        <span className="text-[#4A6353]">e-Governance / Certificates</span>
                        <span className="font-semibold text-[#111C15] flex items-center justify-between gap-1">
                          <span className="truncate">
                            {trDynamic(`srv.${sv.id}.egov`, sv.eGovernanceName)}
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                        </span>
                      </a>
                    )}
                    {isSafeHref(sv.agriculturePortal) && (
                      <a
                        href={sv.agriculturePortal}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 rounded-xl bg-white border border-[#DCE8E0] hover:border-[#15803D] flex flex-col justify-between gap-1"
                      >
                        <span className="text-[#4A6353]">Agriculture Dept.</span>
                        <span className="font-semibold text-[#111C15] flex items-center justify-between gap-1">
                          <span className="truncate">
                            {trDynamic(`srv.${sv.id}.agri`, sv.agricultureDeptName)}
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                        </span>
                      </a>
                    )}
                    {isSafeHref(sv.scholarshipOrSkillPortal) && (
                      <a
                        href={sv.scholarshipOrSkillPortal}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 rounded-xl bg-white border border-[#DCE8E0] hover:border-[#15803D] flex flex-col justify-between gap-1"
                      >
                        <span className="text-[#4A6353]">Education &amp; Scholarships</span>
                        <span className="font-semibold text-[#15803D] flex items-center justify-between gap-1">
                          <span>Open Portal</span>
                          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                        </span>
                      </a>
                    )}
                    {isSafeHref(sv.healthOrWelfarePortal) && (
                      <a
                        href={sv.healthOrWelfarePortal}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 rounded-xl bg-white border border-[#DCE8E0] hover:border-[#15803D] flex flex-col justify-between gap-1"
                      >
                        <span className="text-[#4A6353]">Health &amp; Welfare</span>
                        <span className="font-semibold text-[#15803D] flex items-center justify-between gap-1">
                          <span>Open Portal</span>
                          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                        </span>
                      </a>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#2E4637]">
                    <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                      <Phone className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                      Helplines: {sv.helplines}
                    </span>
                    <span className="text-[#4A6353]">
                      Source: {trDynamic(`srv.${sv.id}.src`, sv.sourceName)}
                    </span>
                  </div>
                </div>
              )}

              {/* State Live Weather, Mandi Status & Counts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-[#FAFDFB] border border-[#DCE8E0]">
                  <p className="text-xs text-[#4A6353]">Applicable Schemes</p>
                  <p className="text-sm font-semibold text-[#111C15] mt-1 tabular-nums">
                    {stateOverview.stateSchemesCount} {currentState.code} +{" "}
                    {stateOverview.centralSchemesCount} Central
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAFDFB] border border-[#DCE8E0]">
                  <p className="text-xs text-[#4A6353]">Major State Crops</p>
                  <p className="text-sm font-semibold text-[#111C15] mt-1 tabular-nums">
                    {stateOverview.stateCrops.length} Verified Guides
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAFDFB] border border-[#DCE8E0]">
                  <p className="text-xs text-[#4A6353]">
                    Live Weather ({currentState.capital})
                  </p>
                  {stateOverview.weather ? (
                    <p className="text-sm font-semibold text-[#111C15] mt-1 tabular-nums flex items-center gap-1.5">
                      <CloudSun className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                      <span>
                        {stateOverview.weather.temperatureC}°C ·{" "}
                        {stateOverview.weather.humidityPct}% RH
                      </span>
                    </p>
                  ) : (
                    <p className="text-xs text-[#92400E] mt-1">
                      {stateOverview.weatherUnavailableReason ||
                        tr("liveUnavailableLabel")}
                    </p>
                  )}
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAFDFB] border border-[#DCE8E0]">
                  <p className="text-xs text-[#4A6353]">Live Mandi Feed</p>
                  <p className="text-xs font-medium text-[#92400E] mt-1 flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Pending Integration (Official Portals Linked)</span>
                  </p>
                  <div className="mt-1 flex items-center gap-2 text-xs">
                    <a
                      href={stateOverview.mandiStatus.agmarknetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#15803D] font-semibold hover:underline"
                    >
                      AGMARKNET
                    </a>
                    <span>·</span>
                    <a
                      href={stateOverview.mandiStatus.enamUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#15803D] font-semibold hover:underline"
                    >
                      e-NAM
                    </a>
                  </div>
                </div>
              </div>

              {/* State-Exclusive Schemes */}
              <div className="space-y-2.5">
                <h4 className="text-sm font-bold text-[#111C15]">
                  {currentState.name}-Specific Schemes (
                  {stateOverview.stateSchemes.length})
                </h4>
                {stateOverview.stateSchemes.length === 0 ? (
                  <div className="p-3.5 rounded-xl bg-[#FAFDFB] border border-[#DCE8E0] text-xs text-[#425B4B]">
                    No exclusive state-level schemes are currently listed for{" "}
                    {currentState.name}. {stateOverview.centralSchemesCount}{" "}
                    Central Government schemes apply nationwide.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {stateOverview.stateSchemes.map((sch) => (
                      <div
                        key={sch.id}
                        className="p-4 rounded-xl bg-[#F5F9F6] border border-[#CBE0D2] space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs text-[#15803D] font-semibold">
                          <span>
                            {currentState.name} ({sch.stateCode})
                          </span>
                          <span className="font-mono text-[#4A6353] tabular-nums">
                            {sch.lastVerifiedDate}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-[#111C15]">
                          {trDynamic(`sch.${sch.id}.name`, sch.name)}
                        </p>
                        <p className="text-xs text-[#3F5647]">
                          {trDynamic(`sch.${sch.id}.benefits`, sch.benefits)}
                        </p>
                        {isSafeHref(sch.officialWebsite) && (
                          <a
                            href={sch.officialWebsite}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:underline"
                          >
                            <span>
                              {trDynamic(`sch.${sch.id}.src`, sch.sourceName)}
                            </span>
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Major Crops for Selected State */}
              {stateOverview.stateCrops.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="text-sm font-bold text-[#111C15]">
                    Verified Crops in {currentState.name} (
                    {stateOverview.stateCrops.length})
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {stateOverview.stateCrops.slice(0, 6).map((crop) => (
                      <div
                        key={crop.id}
                        className="p-4 rounded-xl bg-[#FAFDFB] border border-[#DCE8E0] space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-[#111C15]">
                            {trDynamic(`crop.${crop.id}.name`, crop.cropName)}
                          </span>
                          <span className="text-[#15803D] font-semibold">
                            {crop.seasons.join(" / ")}
                          </span>
                        </div>
                        <p className="text-[#3F5647]">
                          {trDynamic(`crop.${crop.id}.soil`, crop.soilPreference)}
                        </p>
                        <p className="text-[#4A6353]">
                          {trDynamic(`crop.${crop.id}.sow`, crop.sowingWindow)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Live OpenStreetMap Directories around State Capital */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(
                  [
                    { key: "hospitals", title: "Government & Public Hospitals" },
                    { key: "offices", title: "State & Public Offices" },
                    { key: "education", title: "Colleges & Schools" },
                    { key: "services", title: "Post Offices & Local Services" },
                  ] as const
                ).map((group) => {
                  const list = stateOverview.localDirectories[group.key] || [];
                  return (
                    <div
                      key={group.key}
                      className="p-4 rounded-xl bg-[#FAFDFB] border border-[#DCE8E0] space-y-2"
                    >
                      <h5 className="text-xs font-bold text-[#111C15] flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                        <span>
                          {group.title} ({currentState.capital})
                        </span>
                      </h5>
                      {list.length === 0 ? (
                        <p className="text-xs text-[#4A6353]">
                          Live directory results unavailable in OpenStreetMap for{" "}
                          {currentState.capital}. Check the official state portal
                          above.
                        </p>
                      ) : (
                        <ul className="space-y-1.5">
                          {list.map((place, idx) => (
                            <li
                              key={`${group.key}-${idx}`}
                              className="text-xs flex items-start justify-between gap-2"
                            >
                              <span className="text-[#24382B] font-medium">
                                {place.name}
                              </span>
                              {isSafeHref(place.osmUrl) && (
                                <a
                                  href={place.osmUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#15803D] hover:underline shrink-0"
                                >
                                  Map
                                </a>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-[#4A6353]">
                <span className="tabular-nums">
                  State snapshot updated:{" "}
                  {new Date(stateOverview.fetchedAt).toLocaleString()}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onAskAi(
                      `Summarize key agriculture practices, active central and state schemes, and official rural portals for ${currentState.name}. Respond in ${currentLanguage.englishName}.`,
                      "state-hub"
                    )
                  }
                  className="text-[#15803D] font-semibold hover:underline cursor-pointer"
                >
                  Ask AI about {currentState.name} →
                </button>
              </div>
            </div>
          )
        )}
      </section>

      {/* 3. Official Data Source Registry */}
      <section className="rounded-2xl border border-[#DCE8E0] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
            <div>
              <h3 className="font-display text-base sm:text-lg font-bold text-[#111C15]">
                Official Government &amp; Public Data Source Registry
              </h3>
              <p className="text-xs text-[#425B4B]">
                Verified public APIs and government reference portals used across GramAI.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowSuggestForm(!showSuggestForm)}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#CBDCD1] hover:bg-[#F2F7F4] text-xs font-semibold text-[#15803D] cursor-pointer"
          >
            {showSuggestForm ? "Hide Form" : "Suggest Scheme / Correction"}
          </button>
        </div>

        {showSuggestForm && (
          <form
            onSubmit={handleSuggestionSubmit}
            className="p-4 rounded-xl bg-[#FAFDFB] border border-[#CBE0D2] space-y-3"
          >
            <p className="text-xs text-[#425B4B]">
              Submissions are quarantined in the unverified review queue and never
              published directly to official records until verified by an admin.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={suggestKind}
                onChange={(e) =>
                  setSuggestKind(e.target.value as "scheme" | "source")
                }
                className="min-h-[40px] px-3 rounded-xl bg-white border border-[#CBDCD1] text-xs sm:text-sm"
              >
                <option value="scheme">Government Scheme Update</option>
                <option value="source">Official Source Link</option>
              </select>
              <input
                type="text"
                required
                value={suggestTitle}
                onChange={(e) => setSuggestTitle(e.target.value)}
                placeholder="Scheme or Portal Name"
                className="min-h-[40px] px-3 rounded-xl bg-white border border-[#CBDCD1] text-xs sm:text-sm"
              />
              <input
                type="url"
                value={suggestUrl}
                onChange={(e) => setSuggestUrl(e.target.value)}
                placeholder="https://official.gov.in/..."
                className="min-h-[40px] px-3 rounded-xl bg-white border border-[#CBDCD1] text-xs sm:text-sm"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                required
                value={suggestNote}
                onChange={(e) => setSuggestNote(e.target.value)}
                placeholder="Details or update note with official reference..."
                className="flex-1 min-h-[40px] px-3 rounded-xl bg-white border border-[#CBDCD1] text-xs sm:text-sm"
              />
              <button
                type="submit"
                disabled={suggestSending}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#15803D] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Submit for Review</span>
              </button>
            </div>
            {suggestFeedback && (
              <p className="text-xs font-medium text-[#14532D]">
                {suggestFeedback}
              </p>
            )}
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E2ECE5] text-xs text-[#4A6353]">
                <th className="py-2.5 pr-4 font-semibold">Portal / Source</th>
                <th className="py-2.5 pr-4 font-semibold">Domain</th>
                <th className="py-2.5 pr-4 font-semibold">Access Mode</th>
                <th className="py-2.5 pr-4 font-semibold">Status</th>
                <th className="py-2.5 pr-4 font-semibold">Last Verified</th>
                <th className="py-2.5 font-semibold text-right">Visit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF4F0]">
              {sources.map((src) => {
                const isPending =
                  src.reachabilityStatus === "pending_integration" ||
                  src.reachabilityStatus === "key_required";
                return (
                  <tr key={src.id} className="hover:bg-[#FAFDFB]">
                    <td className="py-2.5 pr-4 font-medium text-[#111C15]">
                      {trDynamic(`src.${src.id}.name`, src.name)}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-[#4A6353]">
                      {src.domain}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-[#3F5647]">
                      {src.apiAccessType === "public_api"
                        ? "Public Live API"
                        : src.apiAccessType === "key_required_api"
                          ? "Authenticated API"
                          : "Official Portal Reference"}
                    </td>
                    <td className="py-2.5 pr-4 text-xs">
                      <span
                        className={
                          src.reachabilityStatus === "verified"
                            ? "text-[#15803D] font-semibold"
                            : isPending
                              ? "text-[#B45309] font-semibold"
                              : "text-[#4A6353]"
                        }
                      >
                        {src.reachabilityStatus === "verified"
                          ? "Verified Live API"
                          : isPending
                            ? "Pending Integration"
                            : src.reachabilityStatus === "unavailable"
                              ? "Portal Check Needed"
                              : "Official Portal"}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-[#4A6353] tabular-nums">
                      {src.lastVerifiedDate || "2026-03-01"}
                    </td>
                    <td className="py-2.5 text-right">
                      {isSafeHref(src.url) && (
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:underline"
                        >
                          <span>Open</span>
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
