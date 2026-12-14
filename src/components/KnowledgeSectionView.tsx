import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Building2,
  Calendar,
  Camera,
  FileCheck2,
  GraduationCap,
  HeartPulse,
  Landmark,
  Loader2,
  MapPin,
  MessageSquareText,
  Phone,
  Search,
  Sprout,
} from "lucide-react";
import { useGram } from "../context/GramContext";
import { SECTION_CATEGORIES, VERIFIED_RESOURCES } from "../data/verifiedData";
import {
  AppSection,
  DbSchemeRecord,
  GroundingSource,
  StateServiceItem,
} from "../types";
import { MarkdownLite } from "./MarkdownLite";
import { NearbyMapDirectory } from "./NearbyMapDirectory";
import { SchemeEligibilityChecker } from "./SchemeEligibilityChecker";

interface KnowledgeSectionViewProps {
  section: "agriculture" | "schemes" | "education" | "healthcare" | "services";
  onNavigate?: (section: AppSection) => void;
  onAskAi: (prompt: string, topic: AppSection) => void;
}

interface KnowledgeTablesResponse {
  state_service?: StateServiceItem | null;
  agriculture_knowledge: Array<{
    id: string;
    topic: string;
    title: string;
    regionApplicability: string;
    season: string;
    summary: string;
    verifiedGuidance: string[];
    officialWebsite: string;
    sourceName: string;
    lastVerifiedDate: string;
  }>;
  crop_information: Array<{
    id: string;
    cropName: string;
    majorStates: string[];
    seasons: string[];
    sowingWindow: string;
    soilPreference: string;
    nutrientNotes?: string;
    irrigationNotes?: string;
    fertilizerGuidance: string;
    irrigationGuidance: string;
    pestWatch: string;
    sourceUrl?: string;
    officialWebsite: string;
    sourceName: string;
    lastVerifiedDate: string;
  }>;
  education_schemes: Array<{
    id: string;
    title: string;
    subType: string;
    stateCode: string;
    provider: string;
    description: string;
    benefits: string;
    eligibility: string;
    deadlineNote: string;
    officialWebsite: string;
    sourceName: string;
    lastVerifiedDate: string;
  }>;
  employment_information: Array<{
    id: string;
    title: string;
    subType: string;
    stateCode: string;
    department: string;
    description: string;
    eligibility: string;
    applicationLink: string;
    sourceName: string;
    lastVerifiedDate: string;
  }>;
  healthcare_services: Array<{
    id: string;
    title: string;
    subType: string;
    stateCode: string;
    description: string;
    helpline?: string;
    officialWebsite: string;
    sourceName: string;
    lastVerifiedDate: string;
  }>;
}

const SCHEME_SCOPES = [
  { id: "all", label: "All Applicable" },
  { id: "central", labelKey: "centralSchemesTab" as const },
  { id: "state", labelKey: "stateSchemesTab" as const },
];

const SCHEME_CATEGORIES = [
  { id: "all", label: "All Categories" },
  { id: "agriculture", label: "Agriculture" },
  { id: "education", label: "Education Scholarships" },
  { id: "employment", label: "Employment Schemes" },
  { id: "women_child", label: "Women & Child Welfare" },
  { id: "healthcare", label: "Healthcare Schemes" },
  { id: "housing_finance", label: "Housing & Financial Assistance" },
  { id: "student_welfare", label: "Student Welfare" },
];

function isSafeUrl(url?: string): boolean {
  if (!url) return false;
  return url.startsWith("https://") || url.startsWith("http://");
}

export function KnowledgeSectionView({
  section,
  onNavigate,
  onAskAi,
}: KnowledgeSectionViewProps) {
  const {
    stateCode,
    currentState,
    currentLanguage,
    languageCode,
    tr,
    trDynamic,
    translateDynamicBatch,
    saveOfflineItem,
    isSaved,
    isOnline,
    offlineLiteMode,
  } = useGram();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  // State + Central Schemes Database Filters
  const [schemeScope, setSchemeScope] = useState<string>("all");
  const [schemeCategory, setSchemeCategory] = useState<string>("all");
  const [dbSchemes, setDbSchemes] = useState<DbSchemeRecord[]>([]);
  const [schemesLoading, setSchemesLoading] = useState(false);
  const [schemesError, setSchemesError] = useState<string | null>(null);

  // Knowledge Tables (State Services, Agriculture, Crops, Education, Employment, Healthcare)
  const [seasonFilter, setSeasonFilter] = useState<string>("All");
  const [knowledgeData, setKnowledgeData] =
    useState<KnowledgeTablesResponse | null>(null);
  const [knowledgeLoading, setKnowledgeLoading] = useState(false);

  // State & Local Public Services AI Finder state (Services section)
  const [locationInput, setLocationInput] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<{
    summary: string;
    sources: GroundingSource[];
    officialPortals: GroundingSource[];
    location: string;
  } | null>(null);

  const lookupInFlightRef = useRef(false);
  const categories =
    section === "healthcare"
      ? SECTION_CATEGORIES.services
      : SECTION_CATEGORIES[section];

  const sectionHeading =
    section === "agriculture"
      ? tr("navAgriculture")
      : section === "schemes"
        ? tr("navSchemes")
        : section === "education"
          ? tr("navEducation")
          : section === "healthcare"
            ? tr("navHealthcare")
            : tr("navServices");

  // Fetch verified schemes strictly for Central + Selected State/UT
  useEffect(() => {
    if (section !== "schemes") return;
    let active = true;
    setSchemesLoading(true);
    setSchemesError(null);

    const params = new URLSearchParams();
    params.set("stateCode", stateCode);
    if (schemeScope !== "all") {
      if (schemeScope === "state" && currentState.type === "ut") {
        params.set("scope", "ut");
      } else {
        params.set("scope", schemeScope);
      }
    }
    if (schemeCategory !== "all") {
      params.set("category", schemeCategory);
    }
    if (searchQuery.trim()) {
      params.set("search", searchQuery.trim());
    }

    fetch(`/api/db/schemes?${params.toString()}`)
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d?.error || "Could not load verified schemes.");
        return d;
      })
      .then((d) => {
        if (active) {
          setDbSchemes(Array.isArray(d.schemes) ? d.schemes : []);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setSchemesError(
            err instanceof Error ? err.message : "Failed to load schemes."
          );
        }
      })
      .finally(() => {
        if (active) setSchemesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    section,
    stateCode,
    currentState.type,
    schemeScope,
    schemeCategory,
    searchQuery,
  ]);

  // Fetch State Services / Agriculture / Education / Employment / Healthcare records
  useEffect(() => {
    if (section === "schemes") return;
    let active = true;
    setKnowledgeLoading(true);

    const params = new URLSearchParams({ stateCode });
    if (searchQuery.trim()) params.set("search", searchQuery.trim());
    if (seasonFilter !== "All") params.set("season", seasonFilter);

    fetch(`/api/db/knowledge?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) setKnowledgeData(d as KnowledgeTablesResponse);
      })
      .catch(() => {
        // Offline fallback gracefully displays VERIFIED_RESOURCES
      })
      .finally(() => {
        if (active) setKnowledgeLoading(false);
      });

    return () => {
      active = false;
    };
  }, [section, stateCode, searchQuery, seasonFilter]);

  // Translate all dynamic scheme labels, schemes, crops, agri guides, education, employment, healthcare, and state services
  useEffect(() => {
    if (languageCode === "en") return;
    const entries: Array<{ key: string; text: string }> = [];

    if (section === "schemes") {
      entries.push({ key: "sch.ui.allApplicable", text: "All Applicable" });
      SCHEME_CATEGORIES.forEach((cat) => {
        entries.push({ key: `sch.cat.${cat.id}`, text: cat.label });
      });
      dbSchemes.forEach((sch) => {
        entries.push({ key: `sch.${sch.id}.name`, text: sch.name });
        entries.push({ key: `sch.${sch.id}.desc`, text: sch.description });
        entries.push({ key: `sch.${sch.id}.benefits`, text: sch.benefits });
        entries.push({ key: `sch.${sch.id}.elig`, text: sch.eligibility });
        entries.push({
          key: `sch.${sch.id}.proc`,
          text: sch.applicationProcedure,
        });
        entries.push({ key: `sch.${sch.id}.src`, text: sch.sourceName });
        entries.push({
          key: `sch.${sch.id}.docs`,
          text: sch.requiredDocuments.join(", "),
        });
      });
    } else if (knowledgeData) {
      if (section === "agriculture") {
        knowledgeData.crop_information.forEach((crop) => {
          entries.push({ key: `crop.${crop.id}.name`, text: crop.cropName });
          entries.push({
            key: `crop.${crop.id}.soil`,
            text: crop.soilPreference,
          });
          entries.push({ key: `crop.${crop.id}.sow`, text: crop.sowingWindow });
          entries.push({
            key: `crop.${crop.id}.fert`,
            text: crop.fertilizerGuidance || crop.nutrientNotes || "",
          });
          entries.push({
            key: `crop.${crop.id}.irr`,
            text: crop.irrigationGuidance || crop.irrigationNotes || "",
          });
          entries.push({ key: `crop.${crop.id}.pest`, text: crop.pestWatch });
          entries.push({ key: `crop.${crop.id}.src`, text: crop.sourceName });
        });
        knowledgeData.agriculture_knowledge.forEach((guide) => {
          entries.push({ key: `agri.${guide.id}.topic`, text: guide.topic });
          entries.push({ key: `agri.${guide.id}.title`, text: guide.title });
          entries.push({ key: `agri.${guide.id}.sum`, text: guide.summary });
          entries.push({ key: `agri.${guide.id}.src`, text: guide.sourceName });
          guide.verifiedGuidance.forEach((step, idx) => {
            entries.push({ key: `agri.${guide.id}.g.${idx}`, text: step });
          });
        });
      }

      if (section === "education") {
        knowledgeData.education_schemes.forEach((edu) => {
          entries.push({ key: `edu.${edu.id}.prov`, text: edu.provider });
          entries.push({ key: `edu.${edu.id}.title`, text: edu.title });
          entries.push({ key: `edu.${edu.id}.desc`, text: edu.description });
          entries.push({ key: `edu.${edu.id}.ben`, text: edu.benefits });
          entries.push({ key: `edu.${edu.id}.dead`, text: edu.deadlineNote });
          entries.push({ key: `edu.${edu.id}.src`, text: edu.sourceName });
        });
        knowledgeData.employment_information.forEach((emp) => {
          entries.push({ key: `emp.${emp.id}.dept`, text: emp.department });
          entries.push({ key: `emp.${emp.id}.title`, text: emp.title });
          entries.push({ key: `emp.${emp.id}.desc`, text: emp.description });
          entries.push({ key: `emp.${emp.id}.elig`, text: emp.eligibility });
          entries.push({ key: `emp.${emp.id}.src`, text: emp.sourceName });
        });
      }

      if (section === "services" || section === "healthcare") {
        if (knowledgeData.state_service) {
          const sv = knowledgeData.state_service;
          entries.push({ key: `srv.${sv.id}.egov`, text: sv.eGovernanceName });
          entries.push({
            key: `srv.${sv.id}.agri`,
            text: sv.agricultureDeptName,
          });
          entries.push({ key: `srv.${sv.id}.src`, text: sv.sourceName });
        }
        knowledgeData.healthcare_services.forEach((hc) => {
          entries.push({ key: `hc.${hc.id}.title`, text: hc.title });
          entries.push({ key: `hc.${hc.id}.desc`, text: hc.description });
          entries.push({ key: `hc.${hc.id}.src`, text: hc.sourceName });
        });
      }
    }

    if (entries.length > 0) {
      void translateDynamicBatch(entries);
    }
  }, [languageCode, section, dbSchemes, knowledgeData, translateDynamicBatch]);

  const items = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return VERIFIED_RESOURCES.filter((item) => {
      if (section === "healthcare") {
        if (item.category !== "health" && !item.id.includes("health") && !item.id.includes("pmjay")) {
          return false;
        }
      } else if (item.section !== section) {
        return false;
      }
      // Strict State Isolation: show pan-India ("ALL"/omitted) or items belonging solely to selected state
      if (item.stateCode && item.stateCode !== "ALL" && item.stateCode !== stateCode) {
        return false;
      }
      if (selectedCategory !== "all" && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const titleTr = trDynamic(
        `res.${item.id}.title`,
        item.title.en,
        item.title.ta
      );
      const sumTr = trDynamic(
        `res.${item.id}.sum`,
        item.summary.en,
        item.summary.ta
      );
      const haystack = [
        item.title.en,
        item.title.ta,
        titleTr,
        item.authority.en,
        item.summary.en,
        sumTr,
        item.sourceLabel,
        item.helpline ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [section, stateCode, selectedCategory, searchQuery, trDynamic]);

  const handleStateLocationLookup = async (targetLocation: string) => {
    const clean = targetLocation.trim();
    if (clean.length < 2 || lookupInFlightRef.current || lookupLoading) return;
    if (!isOnline || offlineLiteMode) {
      setLookupError(tr("offlineBrowserNotice"));
      return;
    }

    lookupInFlightRef.current = true;
    setLocationInput(clean);
    setLookupLoading(true);
    setLookupError(null);

    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(
        () => controller.abort("timeout"),
        25000
      );

      const res = await fetch("/api/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location: clean,
          category:
            "State e-Governance CSC, Krishi Vigyan Kendra, Primary Health Centre, Official State Portal",
          language: languageCode,
          languageName: `${currentLanguage.englishName} (${currentLanguage.nativeName})`,
          stateName: currentState.name,
        }),
        signal: controller.signal,
      });
      window.clearTimeout(timeoutId);

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLookupError(
          typeof data?.error === "string"
            ? data.error
            : "Could not retrieve state and local service links right now."
        );
        return;
      }
      setLookupResult({
        location: clean,
        summary: data.summary,
        sources: Array.isArray(data.sources) ? data.sources : [],
        officialPortals: Array.isArray(data.officialPortals)
          ? data.officialPortals
          : [],
      });
    } catch {
      setLookupError(
        "Network error while searching official directories. Please try again."
      );
    } finally {
      lookupInFlightRef.current = false;
      setLookupLoading(false);
    }
  };

  const onSubmitLookup = (e: FormEvent) => {
    e.preventDefault();
    void handleStateLocationLookup(locationInput);
  };

  const stateService = knowledgeData?.state_service ?? null;

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#E2ECE5] dark:border-[#1E2E3E] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#111C15] dark:text-white">
            {sectionHeading}
          </h2>
          <p className="mt-1.5 text-sm text-[#425B4B] dark:text-[#94A3B8]">
            {currentState.name} · {currentLanguage.nativeName} (
            {currentLanguage.englishName})
          </p>
        </div>

        {section === "agriculture" && onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate("crop-doctor")}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer whitespace-nowrap"
          >
            <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{tr("navCropDoctor")}</span>
          </button>
        )}
      </div>

      {/* Healthcare Emergency Helplines + Hospital Map in Healthcare view */}
      {section === "healthcare" && (
        <>
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { num: "108", title: "Emergency Ambulance", note: "24x7 National Free EMS" },
              { num: "104", title: "Health Advice Helpline", note: "State Medical Guidance" },
              { num: "102", title: "Maternal & Child Care", note: "Pregnancy & Infant Transport" },
              { num: "14416", title: "Tele-MANAS", note: "Free Mental Health Support" },
            ].map((item) => (
              <div
                key={item.num}
                className="rounded-2xl border border-[#FCD2DC] dark:border-[#5A2237] bg-[#FFF5F7] dark:bg-[#241018] p-4 space-y-1"
              >
                <p className="font-mono text-xl font-extrabold text-[#BE123C] dark:text-[#FDA4AF]">
                  {item.num}
                </p>
                <p className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-white">
                  {item.title}
                </p>
                <p className="text-[11px] text-[#475569] dark:text-[#CBD5E1]">
                  {item.note}
                </p>
              </div>
            ))}
          </section>

          {stateService && isSafeUrl(stateService.healthOrWelfarePortal) && (
            <section className="rounded-2xl border border-[#CBE0D2] dark:border-[#243749] bg-white dark:bg-[#0E1824] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-[#0F172A] dark:text-white">
                  {currentState.name} Health &amp; Family Welfare Portal
                </p>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  Helplines: {stateService.helplines}
                </p>
              </div>
              <a
                href={stateService.healthOrWelfarePortal}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <span>Official Health Portal</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </section>
          )}
        </>
      )}

      {/* Scheme Eligibility Checker in Schemes view */}
      {section === "schemes" && <SchemeEligibilityChecker onAskAi={onAskAi} />}

      {/* State-Specific Services, Interactive Map Directory & AI Finder in Services view */}
      {section === "services" && (
        <>
          {stateService && (
            <section className="rounded-2xl border border-[#CBE0D2] bg-white p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#ECF7F0] border border-[#CBE0D2] flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#111C15]">
                      {currentState.name} — State Government Services &amp; Portals
                    </h3>
                    <p className="mt-1 text-xs text-[#4A6353] font-mono tabular-nums">
                      {tr("lastVerifiedLabel")}: {stateService.lastVerifiedDate} ·{" "}
                      {trDynamic(`srv.${stateService.id}.src`, stateService.sourceName)}
                    </p>
                  </div>
                </div>
                {isSafeUrl(stateService.officialStatePortal) && (
                  <a
                    href={stateService.officialStatePortal}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#F2F7F4] hover:bg-[#E4EFE8] border border-[#CBDCD1] text-xs font-semibold text-[#15803D] inline-flex items-center gap-1.5"
                  >
                    <span>Official State Portal</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                {isSafeUrl(stateService.eGovernancePortal) && (
                  <a
                    href={stateService.eGovernancePortal}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3.5 rounded-xl bg-[#FAFDFB] border border-[#DCE8E0] hover:border-[#15803D] flex flex-col justify-between gap-1.5"
                  >
                    <span className="text-[#4A6353]">Citizen e-Governance</span>
                    <span className="font-bold text-[#111C15] flex items-center justify-between gap-1">
                      <span className="truncate">
                        {trDynamic(
                          `srv.${stateService.id}.egov`,
                          stateService.eGovernanceName
                        )}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                    </span>
                  </a>
                )}
                {isSafeUrl(stateService.agriculturePortal) && (
                  <a
                    href={stateService.agriculturePortal}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3.5 rounded-xl bg-[#FAFDFB] border border-[#DCE8E0] hover:border-[#15803D] flex flex-col justify-between gap-1.5"
                  >
                    <span className="text-[#4A6353]">Agriculture Dept.</span>
                    <span className="font-bold text-[#111C15] flex items-center justify-between gap-1">
                      <span className="truncate">
                        {trDynamic(
                          `srv.${stateService.id}.agri`,
                          stateService.agricultureDeptName
                        )}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                    </span>
                  </a>
                )}
                {isSafeUrl(stateService.scholarshipOrSkillPortal) && (
                  <a
                    href={stateService.scholarshipOrSkillPortal}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3.5 rounded-xl bg-[#FAFDFB] border border-[#DCE8E0] hover:border-[#15803D] flex flex-col justify-between gap-1.5"
                  >
                    <span className="text-[#4A6353]">Scholarships &amp; Skills</span>
                    <span className="font-bold text-[#15803D] flex items-center justify-between gap-1">
                      <span>Open State Portal</span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                    </span>
                  </a>
                )}
                {isSafeUrl(stateService.healthOrWelfarePortal) && (
                  <a
                    href={stateService.healthOrWelfarePortal}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3.5 rounded-xl bg-[#FAFDFB] border border-[#DCE8E0] hover:border-[#15803D] flex flex-col justify-between gap-1.5"
                  >
                    <span className="text-[#4A6353]">Health &amp; Welfare</span>
                    <span className="font-bold text-[#15803D] flex items-center justify-between gap-1">
                      <span>Open Health Portal</span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                    </span>
                  </a>
                )}
              </div>

              <div className="text-xs font-mono text-[#14532D] tabular-nums flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                <span>
                  {tr("helplineLabel")}: {stateService.helplines}
                </span>
              </div>
            </section>
          )}

          <NearbyMapDirectory />

          <section className="rounded-2xl border border-[#CBE0D2] bg-white p-5 sm:p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#ECF7F0] border border-[#CBE0D2] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#111C15]">
                  State &amp; Local Public Portal Guide ({currentState.name})
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#425B4B]">
                  Get verified e-Governance, Krishi Vigyan Kendra, and CSC
                  guidance for your city or village in{" "}
                  {currentLanguage.nativeName}.
                </p>
              </div>
            </div>

            <form
              onSubmit={onSubmitLookup}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
            >
              <input
                type="text"
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
                placeholder={`Enter city, town, or village in ${currentState.name}`}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] focus:border-[#15803D] focus:outline-none text-sm text-[#111C15]"
              />
              <button
                type="submit"
                disabled={lookupLoading || locationInput.trim().length < 2}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:bg-[#9CC3AA] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                {lookupLoading ? tr("chatSending") : tr("nearbyFindBtn")}
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={lookupLoading}
                onClick={() => void handleStateLocationLookup(currentState.capital)}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-[#F2F7F4] hover:bg-[#E4EFE8] border border-[#D8E5DC] text-xs font-medium text-[#2E4637] cursor-pointer"
              >
                {currentState.capital}
              </button>
            </div>

            {lookupError && (
              <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs sm:text-sm text-[#991B1B] flex items-start gap-2.5">
                <AlertCircle
                  className="w-4 h-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{lookupError}</span>
              </div>
            )}

            {lookupResult && (
              <div className="p-4 sm:p-5 rounded-xl bg-[#F5F9F6] border border-[#DCE8E0] space-y-3">
                <p className="text-xs font-semibold text-[#15803D]">
                  {lookupResult.location}
                </p>
                <MarkdownLite content={lookupResult.summary} />
                {(lookupResult.sources.length > 0 ||
                  lookupResult.officialPortals.length > 0) && (
                  <div className="pt-3 border-t border-[#DCE8E0]">
                    <p className="text-xs font-semibold text-[#14532D] mb-2">
                      {lookupResult.sources.length > 0
                        ? tr("chatVerifiedSources")
                        : tr("chatOfficialPortals")}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(lookupResult.sources.length > 0
                        ? lookupResult.sources
                        : lookupResult.officialPortals
                      )
                        .slice(0, 6)
                        .map((src) => (
                          <a
                            key={src.uri}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-[#D4E2D8] hover:border-[#15803D] text-xs font-medium text-[#15803D]"
                          >
                            <span className="truncate max-w-[240px]">
                              {src.title}
                            </span>
                            <ArrowUpRight
                              className="w-3.5 h-3.5 shrink-0"
                              aria-hidden="true"
                            />
                          </a>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </>
      )}

      {/* Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-[#526B5B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr("searchPlaceholder")}
            className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-white border border-[#CBDCD1] focus:border-[#15803D] focus:outline-none text-sm text-[#111C15]"
          />
        </div>

        {section !== "schemes" && (
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EEF4F0] border border-[#DCE8E0] overflow-x-auto">
            {categories.map((cat) => {
              const active = selectedCategory === cat.id;
              const catText =
                cat.id === "all"
                  ? tr("allFilter")
                  : trDynamic(
                      `cat.${section}.${cat.id}`,
                      cat.label.en,
                      cat.label.ta
                    );
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "bg-white text-[#15803D] shadow-xs"
                      : "text-[#425B4B] hover:text-[#111C15]"
                  }`}
                >
                  {catText}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ================= SCHEMES DATABASE (STRICT CENTRAL + SELECTED STATE/UT ONLY) ================= */}
      {section === "schemes" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {SCHEME_SCOPES.map((sc) => {
              const active = schemeScope === sc.id;
              const label =
                sc.id === "state"
                  ? `${currentState.name} ${
                      currentState.type === "ut" ? "UT" : "State"
                    } Schemes`
                  : sc.labelKey
                    ? tr(sc.labelKey)
                    : trDynamic("sch.ui.allApplicable", sc.label);
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setSchemeScope(sc.id)}
                  className={`min-h-[38px] px-4 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-[#15803D] border-[#15803D] text-white"
                      : "bg-white border-[#CBDCD1] text-[#2E4637] hover:bg-[#F2F7F4]"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#EEF4F0] border border-[#DCE8E0] overflow-x-auto">
            {SCHEME_CATEGORIES.map((cat) => {
              const active = schemeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSchemeCategory(cat.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "bg-white text-[#15803D] shadow-xs"
                      : "text-[#425B4B] hover:text-[#111C15]"
                  }`}
                >
                  {trDynamic(`sch.cat.${cat.id}`, cat.label)}
                </button>
              );
            })}
          </div>

          {schemesLoading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-sm text-[#425B4B]">
              <Loader2
                className="w-4 h-4 animate-spin text-[#15803D]"
                aria-hidden="true"
              />
              <span>
                Loading verified Central &amp; {currentState.name} schemes...
              </span>
            </div>
          ) : schemesError ? (
            <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs sm:text-sm text-[#991B1B]">
              {schemesError}
            </div>
          ) : dbSchemes.length === 0 ? (
            <div className="rounded-2xl border border-[#DCE8E0] bg-white p-8 text-center space-y-3">
              <p className="text-sm text-[#425B4B]">
                No verified schemes matched this filter for {currentState.name}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSchemeScope("all");
                  setSchemeCategory("all");
                  setSearchQuery("");
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-[#CBDCD1] text-xs font-semibold text-[#15803D] cursor-pointer"
              >
                Reset Scheme Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {dbSchemes.map((sch) => {
                const nameTr = trDynamic(`sch.${sch.id}.name`, sch.name);
                const descTr = trDynamic(`sch.${sch.id}.desc`, sch.description);
                const benefitsTr = trDynamic(
                  `sch.${sch.id}.benefits`,
                  sch.benefits
                );
                const eligTr = trDynamic(`sch.${sch.id}.elig`, sch.eligibility);
                const procTr = trDynamic(
                  `sch.${sch.id}.proc`,
                  sch.applicationProcedure
                );
                const docsTr = trDynamic(
                  `sch.${sch.id}.docs`,
                  sch.requiredDocuments.join(", ")
                );
                const srcTr = trDynamic(`sch.${sch.id}.src`, sch.sourceName);

                return (
                  <article
                    key={sch.id}
                    className="rounded-2xl border border-[#DCE8E0] bg-white p-5 sm:p-6 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A6353]">
                        <span className="font-semibold text-[#15803D] inline-flex items-center gap-1.5">
                          <Landmark className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {sch.scope === "central"
                              ? "Central Govt"
                              : `${sch.stateCode} ${
                                  sch.scope === "ut" ? "UT" : "State"
                                }`}{" "}
                            · {sch.category.replace("_", " ")}
                          </span>
                        </span>
                        <span className="font-mono tabular-nums">
                          {tr("lastVerifiedLabel")}: {sch.lastVerifiedDate}
                        </span>
                      </div>

                      <h3 className="font-display text-base sm:text-lg font-bold text-[#111C15] leading-snug">
                        {nameTr}
                      </h3>

                      <p className="text-xs sm:text-sm text-[#3F5647] leading-relaxed">
                        {descTr}
                      </p>

                      <div className="space-y-2 pt-1 text-xs">
                        <div className="p-3 rounded-xl bg-[#FAFDFB] border border-[#E6EFE9]">
                          <p className="font-semibold text-[#14532D]">
                            {tr("benefitsLabel")}
                          </p>
                          <p className="mt-0.5 text-[#24382B]">{benefitsTr}</p>
                        </div>

                        <div className="p-3 rounded-xl bg-[#FAFDFB] border border-[#E6EFE9]">
                          <p className="font-semibold text-[#14532D]">
                            {tr("eligibilityLabel")}
                          </p>
                          <p className="mt-0.5 text-[#24382B]">{eligTr}</p>
                        </div>

                        <div>
                          <span className="font-semibold text-[#111C15]">
                            {tr("documentsLabel")}:{" "}
                          </span>
                          <span className="text-[#3F5647]">{docsTr}</span>
                        </div>

                        <div>
                          <span className="font-semibold text-[#111C15]">
                            {tr("applicationStepsLabel")}:{" "}
                          </span>
                          <span className="text-[#3F5647]">{procTr}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#E6EFE9] space-y-2.5">
                      <div className="text-xs text-[#4A6353]">
                        {tr("sourceLabelText")}:{" "}
                        {isSafeUrl(sch.sourceUrl) ? (
                          <a
                            href={sch.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#15803D] font-medium hover:underline"
                          >
                            {srcTr}
                          </a>
                        ) : (
                          <span>{srcTr}</span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {isSafeUrl(sch.officialWebsite) && (
                          <a
                            href={sch.officialWebsite}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F2F7F4] hover:bg-[#E4EFE8] border border-[#D4E2D8] text-xs font-semibold text-[#111C15] inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <span>{tr("officialWebsiteBtn")}</span>
                            <ArrowUpRight
                              className="w-3.5 h-3.5 text-[#15803D]"
                              aria-hidden="true"
                            />
                          </a>
                        )}

                        {isSafeUrl(sch.statusLink) && (
                          <a
                            href={sch.statusLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white hover:bg-[#F2F7F4] border border-[#CBDCD1] text-xs font-semibold text-[#15803D] inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{tr("checkStatusBtn")}</span>
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            onAskAi(
                              `Explain step-by-step eligibility, required documents, and official application process for "${sch.name}" (${sch.officialWebsite}) in ${currentState.name}. Respond in ${currentLanguage.englishName}.`,
                              "schemes"
                            )
                          }
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <MessageSquareText
                            className="w-3.5 h-3.5"
                            aria-hidden="true"
                          />
                          <span>{tr("askAiAbout")}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            saveOfflineItem({
                              id: sch.id,
                              type: "scheme",
                              title: nameTr,
                              subtitle: `${srcTr} · Verified ${sch.lastVerifiedDate}`,
                              body: `${descTr}\n\nBenefits: ${benefitsTr}\nEligibility: ${eligTr}\nDocuments: ${docsTr}\nHow to apply: ${procTr}`,
                              url: sch.officialWebsite,
                            })
                          }
                          className="min-h-[40px] px-3 py-2 rounded-xl border border-[#CBDCD1] bg-white hover:bg-[#F2F7F4] text-xs font-semibold text-[#2E4637] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {isSaved(sch.id) ? (
                            <>
                              <BookmarkCheck
                                className="w-3.5 h-3.5 text-[#15803D]"
                                aria-hidden="true"
                              />
                              <span>{tr("savedOffline")}</span>
                            </>
                          ) : (
                            <>
                              <Bookmark
                                className="w-3.5 h-3.5 text-[#15803D]"
                                aria-hidden="true"
                              />
                              <span>{tr("saveOffline")}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ================= AGRICULTURE & CROPS DATABASE (STATE-FILTERED) ================= */}
      {section === "agriculture" && knowledgeData && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-base sm:text-lg font-bold text-[#111C15] flex items-center gap-2">
              <Sprout className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
              <span>
                Regional Crop Cultivation &amp; Scientific Advisories (
                {currentState.name})
              </span>
            </h3>
            <div className="flex items-center gap-1.5">
              {["All", "Kharif", "Rabi", "Zaid"].map((sn) => (
                <button
                  key={sn}
                  type="button"
                  onClick={() => setSeasonFilter(sn)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                    seasonFilter === sn
                      ? "bg-[#15803D] border-[#15803D] text-white"
                      : "bg-white border-[#CBDCD1] text-[#2E4637]"
                  }`}
                >
                  {sn}
                </button>
              ))}
            </div>
          </div>

          {knowledgeLoading ? (
            <div className="py-6 text-xs text-[#425B4B]">
              Loading ICAR/State crop guides...
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {knowledgeData.crop_information.map((crop) => {
                  const cropNameTr = trDynamic(
                    `crop.${crop.id}.name`,
                    crop.cropName
                  );
                  const soilTr = trDynamic(
                    `crop.${crop.id}.soil`,
                    crop.soilPreference
                  );
                  const sowTr = trDynamic(
                    `crop.${crop.id}.sow`,
                    crop.sowingWindow
                  );
                  const fertText =
                    crop.fertilizerGuidance || crop.nutrientNotes || "";
                  const irrText =
                    crop.irrigationGuidance || crop.irrigationNotes || "";
                  const fertTr = trDynamic(`crop.${crop.id}.fert`, fertText);
                  const irrTr = trDynamic(`crop.${crop.id}.irr`, irrText);
                  const pestTr = trDynamic(
                    `crop.${crop.id}.pest`,
                    crop.pestWatch
                  );
                  const srcTr = trDynamic(
                    `crop.${crop.id}.src`,
                    crop.sourceName
                  );
                  const cropLink = crop.officialWebsite || crop.sourceUrl;

                  return (
                    <article
                      key={crop.id}
                      className="rounded-2xl border border-[#DCE8E0] bg-white p-5 space-y-2.5 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#15803D]">
                            {crop.seasons.join(" / ")} · {currentState.name}
                          </span>
                          <span className="font-mono text-[#4A6353] tabular-nums">
                            {crop.lastVerifiedDate}
                          </span>
                        </div>
                        <h4 className="font-display text-base font-bold text-[#111C15]">
                          {cropNameTr}
                        </h4>
                        <div className="text-xs text-[#24382B] space-y-1.5">
                          <p>
                            <strong>Sowing Window:</strong> {sowTr}
                          </p>
                          <p>
                            <strong>Soil:</strong> {soilTr}
                          </p>
                          <p>
                            <strong>Nutrients / Fertilizer:</strong> {fertTr}
                          </p>
                          <p>
                            <strong>Irrigation:</strong> {irrTr}
                          </p>
                          <p>
                            <strong>Pest &amp; Disease Watch:</strong> {pestTr}
                          </p>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#E6EFE9] flex flex-wrap items-center justify-between gap-2 text-xs">
                        {isSafeUrl(cropLink) && (
                          <a
                            href={cropLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#15803D] hover:underline"
                          >
                            <span>{srcTr}</span>
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            saveOfflineItem({
                              id: crop.id,
                              type: "agriculture",
                              title: cropNameTr,
                              subtitle: `${crop.seasons.join("/")} · ${srcTr}`,
                              body: `Sowing: ${sowTr}\nSoil: ${soilTr}\nNutrients: ${fertTr}\nIrrigation: ${irrTr}\nPest Watch: ${pestTr}`,
                              url: cropLink,
                            })
                          }
                          className="text-xs font-semibold text-[#2E4637] hover:text-[#15803D] cursor-pointer"
                        >
                          {isSaved(crop.id) ? tr("savedOffline") : tr("saveOffline")}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {knowledgeData.agriculture_knowledge.map((guide) => (
                  <article
                    key={guide.id}
                    className="rounded-2xl border border-[#DCE8E0] bg-[#FAFDFB] p-5 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs text-[#4A6353]">
                      <span className="font-semibold text-[#15803D]">
                        {trDynamic(`agri.${guide.id}.topic`, guide.topic)} ·{" "}
                        {guide.regionApplicability}
                      </span>
                      <span className="font-mono tabular-nums">
                        {guide.lastVerifiedDate}
                      </span>
                    </div>
                    <h4 className="font-display text-sm sm:text-base font-bold text-[#111C15]">
                      {trDynamic(`agri.${guide.id}.title`, guide.title)}
                    </h4>
                    <p className="text-xs text-[#3F5647]">
                      {trDynamic(`agri.${guide.id}.sum`, guide.summary)}
                    </p>
                    <ul className="space-y-1 text-xs text-[#24382B]">
                      {guide.verifiedGuidance.map((step, i) => (
                        <li key={i}>
                          • {trDynamic(`agri.${guide.id}.g.${i}`, step)}
                        </li>
                      ))}
                    </ul>
                    {isSafeUrl(guide.officialWebsite) && (
                      <a
                        href={guide.officialWebsite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-[#15803D] hover:underline"
                      >
                        <span>{trDynamic(`agri.${guide.id}.src`, guide.sourceName)}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </article>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {/* ================= EDUCATION & EMPLOYMENT DATABASE ================= */}
      {section === "education" && knowledgeData && (
        <section className="space-y-6">
          <div className="space-y-3">
            <h3 className="font-display text-base sm:text-lg font-bold text-[#111C15] flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
              <span>
                Scholarships, Institutions &amp; Exam Portals ({currentState.name})
              </span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {knowledgeData.education_schemes.map((edu) => (
                <article
                  key={edu.id}
                  className="rounded-2xl border border-[#DCE8E0] bg-white p-5 space-y-2.5 flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-[#4A6353]">
                      <span className="font-semibold text-[#15803D]">
                        {trDynamic(`edu.${edu.id}.prov`, edu.provider)} ·{" "}
                        {edu.stateCode === "ALL" ? "All India" : edu.stateCode}
                      </span>
                      <span className="font-mono tabular-nums">
                        {edu.lastVerifiedDate}
                      </span>
                    </div>
                    <h4 className="font-display text-base font-bold text-[#111C15]">
                      {trDynamic(`edu.${edu.id}.title`, edu.title)}
                    </h4>
                    <p className="text-xs text-[#3F5647]">
                      {trDynamic(`edu.${edu.id}.desc`, edu.description)}
                    </p>
                    <p className="text-xs text-[#24382B]">
                      <strong>{tr("benefitsLabel")}:</strong>{" "}
                      {trDynamic(`edu.${edu.id}.ben`, edu.benefits)}
                    </p>
                    <p className="text-xs text-[#24382B] flex items-start gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{trDynamic(`edu.${edu.id}.dead`, edu.deadlineNote)}</span>
                    </p>
                  </div>
                  {isSafeUrl(edu.officialWebsite) && (
                    <a
                      href={edu.officialWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 pt-2 text-xs font-semibold text-[#15803D] hover:underline"
                    >
                      <span>{trDynamic(`edu.${edu.id}.src`, edu.sourceName)}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </article>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-base sm:text-lg font-bold text-[#111C15] flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
              <span>
                Skill Development, Apprenticeships &amp; Job Portals (
                {currentState.name})
              </span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {knowledgeData.employment_information.map((emp) => (
                <article
                  key={emp.id}
                  className="rounded-2xl border border-[#DCE8E0] bg-white p-5 space-y-2 flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-[#4A6353]">
                      <span className="font-semibold text-[#15803D]">
                        {trDynamic(`emp.${emp.id}.dept`, emp.department)}
                      </span>
                      <span className="font-mono tabular-nums">
                        {emp.lastVerifiedDate}
                      </span>
                    </div>
                    <h4 className="font-display text-base font-bold text-[#111C15]">
                      {trDynamic(`emp.${emp.id}.title`, emp.title)}
                    </h4>
                    <p className="text-xs text-[#3F5647]">
                      {trDynamic(`emp.${emp.id}.desc`, emp.description)}
                    </p>
                    <p className="text-xs text-[#24382B]">
                      <strong>{tr("eligibilityLabel")}:</strong>{" "}
                      {trDynamic(`emp.${emp.id}.elig`, emp.eligibility)}
                    </p>
                  </div>
                  {isSafeUrl(emp.applicationLink) && (
                    <a
                      href={emp.applicationLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 pt-2 text-xs font-semibold text-[#15803D] hover:underline"
                    >
                      <span>{trDynamic(`emp.${emp.id}.src`, emp.sourceName)}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ================= HEALTHCARE SCHEMES & SERVICES ================= */}
      {(section === "services" || section === "healthcare") && knowledgeData && (
        <section className="space-y-3">
          <h3 className="font-display text-base sm:text-lg font-bold text-[#111C15] flex items-center gap-2">
            <HeartPulse className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
            <span>
              Healthcare Programs &amp; Emergency Helplines ({currentState.name})
            </span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {knowledgeData.healthcare_services.map((hc) => (
              <article
                key={hc.id}
                className="rounded-2xl border border-[#DCE8E0] bg-white p-5 space-y-2 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#4A6353]">
                    <span className="font-semibold text-[#15803D]">
                      {trDynamic(`hc.${hc.id}.src`, hc.sourceName)}
                    </span>
                    <span className="font-mono tabular-nums">
                      {hc.lastVerifiedDate}
                    </span>
                  </div>
                  <h4 className="font-display text-base font-bold text-[#111C15]">
                    {trDynamic(`hc.${hc.id}.title`, hc.title)}
                  </h4>
                  <p className="text-xs text-[#3F5647]">
                    {trDynamic(`hc.${hc.id}.desc`, hc.description)}
                  </p>
                  {hc.helpline && (
                    <p className="text-xs font-mono font-semibold text-[#14532D] tabular-nums">
                      {tr("helplineLabel")}: {hc.helpline}
                    </p>
                  )}
                </div>
                {isSafeUrl(hc.officialWebsite) && (
                  <a
                    href={hc.officialWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 pt-2 text-xs font-semibold text-[#15803D] hover:underline"
                  >
                    <span>Official Health Portal</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {section === "healthcare" && <NearbyMapDirectory initialCategory="hospital" />}

      {/* Preserved Curated Bilingual Reference Guides (Strict State Isolation + Dynamic Translation) */}
      {items.length > 0 && (
        <section className="space-y-3 pt-2">
          <h3 className="font-display text-base font-bold text-[#111C15]">
            Quick Multilingual Guides &amp; Helplines
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {items.map((item) => {
              const catLabel = trDynamic(
                `res.${item.id}.cat`,
                item.categoryLabel.en,
                item.categoryLabel.ta
              );
              const title = trDynamic(
                `res.${item.id}.title`,
                item.title.en,
                item.title.ta
              );
              const authority = trDynamic(
                `res.${item.id}.auth`,
                item.authority.en,
                item.authority.ta
              );
              const summary = trDynamic(
                `res.${item.id}.sum`,
                item.summary.en,
                item.summary.ta
              );
              const aiPrompt = trDynamic(
                `res.${item.id}.prompt`,
                item.aiPrompt.en,
                item.aiPrompt.ta
              );
              const highlights = item.highlights.en.map((hEn, idx) =>
                trDynamic(
                  `res.${item.id}.h.${idx}`,
                  hEn,
                  item.highlights.ta[idx]
                )
              );

              const offlineType =
                item.section === "schemes"
                  ? "scheme"
                  : item.section === "agriculture"
                    ? "agriculture"
                    : item.section === "education"
                      ? "education"
                      : "service";

              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-[#DCE8E0] bg-white p-5 sm:p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#4A6353]">
                      <span className="font-semibold text-[#15803D]">
                        {catLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{authority}</span>
                    </div>

                    <h3 className="font-display text-lg font-bold text-[#111C15] leading-snug">
                      {title}
                    </h3>

                    <p className="text-sm text-[#3F5647] leading-relaxed">
                      {summary}
                    </p>

                    <ul className="space-y-1.5 pt-1">
                      {highlights.map((point, idx) => (
                        <li
                          key={idx}
                          className="text-xs sm:text-sm text-[#24382B] flex items-start gap-2"
                        >
                          <span
                            className="text-[#15803D] font-bold leading-5 shrink-0"
                            aria-hidden="true"
                          >
                            •
                          </span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-4 border-t border-[#E6EFE9] space-y-3">
                    {item.helpline && (
                      <div className="flex items-center gap-2 text-xs text-[#24382B]">
                        <Phone
                          className="w-3.5 h-3.5 text-[#15803D]"
                          aria-hidden="true"
                        />
                        <span className="text-[#4A6353]">
                          {tr("helplineLabel")}:
                        </span>
                        <span className="font-mono font-semibold tabular-nums">
                          {item.helpline}
                        </span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={item.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F2F7F4] hover:bg-[#E4EFE8] border border-[#D4E2D8] text-xs font-semibold text-[#111C15] inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <span>{item.sourceLabel}</span>
                        <ArrowUpRight
                          className="w-4 h-4 text-[#15803D]"
                          aria-hidden="true"
                        />
                      </a>

                      <button
                        type="button"
                        onClick={() => onAskAi(aiPrompt, section)}
                        className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <MessageSquareText
                          className="w-4 h-4"
                          aria-hidden="true"
                        />
                        <span>{tr("askAiAbout")}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          saveOfflineItem({
                            id: item.id,
                            type: offlineType,
                            title,
                            subtitle: authority,
                            body: `${summary}\n\n${highlights
                              .map((h) => `• ${h}`)
                              .join("\n")}${
                              item.helpline
                                ? `\n\nHelpline: ${item.helpline}`
                                : ""
                            }`,
                            url: item.officialUrl,
                          })
                        }
                        className="min-h-[42px] px-3 py-2 rounded-xl border border-[#CBDCD1] bg-white hover:bg-[#F2F7F4] text-xs font-semibold text-[#2E4637] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        {isSaved(item.id) ? (
                          <>
                            <BookmarkCheck
                              className="w-4 h-4 text-[#15803D]"
                              aria-hidden="true"
                            />
                            <span>{tr("savedOffline")}</span>
                          </>
                        ) : (
                          <>
                            <Bookmark
                              className="w-4 h-4 text-[#15803D]"
                              aria-hidden="true"
                            />
                            <span>{tr("saveOffline")}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
