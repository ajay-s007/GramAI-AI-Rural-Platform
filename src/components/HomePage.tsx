import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  Building2,
  Camera,
  CloudSun,
  ExternalLink,
  HeartPulse,
  Landmark,
  Mic,
  ShieldAlert,
  Sprout,
  Star,
  Store,
  TrendingUp,
} from "lucide-react";
import heroRuralImg from "../assets/images/hero_rural_agriculture_1797171602214.jpg";
import smartFarmingImg from "../assets/images/pillar_smart_farming_1797171602319.jpg";
import { useGram } from "../context/GramContext";
import { OFFICIAL_PORTAL_STRIP } from "../data/verifiedData";
import { AppSection } from "../types";
import { StateLanguageBar } from "./StateLanguageBar";

interface HomePageProps {
  onSelectSection: (section: AppSection, initialPrompt?: string) => void;
}

interface StateOverviewSummary {
  stateService: {
    eGovernanceName: string;
    officialStatePortal: string;
    agriculturePortal: string;
    lastVerifiedDate: string;
  } | null;
  stateSchemes: Array<{
    id: string;
    name: string;
    category: string;
    lastVerifiedDate: string;
    officialWebsite: string;
  }>;
  centralSchemes: Array<{
    id: string;
    name: string;
    category: string;
    lastVerifiedDate: string;
    officialWebsite: string;
  }>;
  stateCrops: Array<{
    id: string;
    cropName: string;
    seasons: string[];
    soilPreference: string;
    sourceUrl: string;
  }>;
  weather: {
    temperatureC: number;
    humidityPct: number;
    precipitationMm: number;
    windKmh: number;
    placeName: string;
    fetchedAt: string;
    sourceUrl: string;
  } | null;
  weatherUnavailableReason: string | null;
}

function IndiaMapVector() {
  return (
    <svg
      viewBox="0 0 180 200"
      fill="none"
      className="w-28 sm:w-36 lg:w-40 h-auto shrink-0 drop-shadow-sm"
      aria-label="Map of India"
      role="img"
    >
      <defs>
        <linearGradient id="indiaTricolorGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F97316" />
          <stop offset="48%" stopColor="#F8FAFC" />
          <stop offset="52%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#15803D" />
        </linearGradient>
      </defs>
      <path
        d="M66 10L78 14L86 24L80 35L90 42L103 48L116 49L129 44L142 48L150 56L164 52L170 60L161 71L165 81L155 86L146 78L137 74L130 85L120 82L116 93L110 105L99 116L90 128L82 146L76 168L68 187L61 174L55 152L49 130L42 115L27 109L17 98L23 86L35 80L30 69L40 58L49 46L52 30L58 18L66 10Z"
        fill="url(#indiaTricolorGrad)"
        stroke="#0F172A"
        strokeOpacity="0.22"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle
        cx="79"
        cy="93"
        r="14"
        fill="#FFFFFF"
        fillOpacity="0.88"
        stroke="#1E3A8A"
        strokeWidth="2"
      />
      <circle cx="79" cy="93" r="3.2" fill="#1E3A8A" />
      <path
        d="M79 81V105M67 93H91M70.5 84.5L87.5 101.5M87.5 84.5L70.5 101.5"
        stroke="#1E3A8A"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function HomePage({ onSelectSection }: HomePageProps) {
  const {
    stateCode,
    currentState,
    languageCode,
    isOnline,
    offlineLiteMode,
    tr,
    trDynamic,
    translateDynamicBatch,
  } = useGram();

  const [overview, setOverview] = useState<StateOverviewSummary | null>(null);
  const [loadingOverview, setLoadingOverview] = useState<boolean>(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadOverview() {
      if (!isOnline || offlineLiteMode) {
        setLoadingOverview(false);
        return;
      }
      setLoadingOverview(true);
      setOverviewError(null);
      try {
        const [ovRes, cenRes] = await Promise.all([
          fetch(
            `/api/db/state-overview?stateCode=${encodeURIComponent(stateCode)}`
          ),
          fetch(
            `/api/db/schemes?stateCode=${encodeURIComponent(
              stateCode
            )}&scope=central`
          ),
        ]);
        const data = await ovRes.json();
        if (!ovRes.ok) {
          throw new Error(data?.error || "Failed to load state overview");
        }
        const cenData = await cenRes.json().catch(() => ({ schemes: [] }));
        if (!cancelled) {
          setOverview({
            stateService: data.stateService ?? null,
            stateSchemes: Array.isArray(data.stateSchemes) ? data.stateSchemes : [],
            centralSchemes: Array.isArray(cenData?.schemes) ? cenData.schemes : [],
            stateCrops: Array.isArray(data.stateCrops) ? data.stateCrops : [],
            weather: data.weather ?? null,
            weatherUnavailableReason: data.weatherUnavailableReason ?? null,
          });
        }
      } catch (err: any) {
        if (!cancelled) {
          setOverviewError(
            err instanceof Error
              ? err.message
              : "Could not load state updates."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingOverview(false);
        }
      }
    }
    void loadOverview();
    return () => {
      cancelled = true;
    };
  }, [stateCode, isOnline, offlineLiteMode]);

  useEffect(() => {
    if (!overview || languageCode === "en") return;
    const entries: Array<{ key: string; text: string }> = [];
    (overview.stateSchemes ?? []).slice(0, 3).forEach((s) => {
      entries.push({ key: `home.sch.${s.id}`, text: s.name });
    });
    (overview.centralSchemes ?? []).slice(0, 3).forEach((s) => {
      entries.push({ key: `home.sch.${s.id}`, text: s.name });
    });
    (overview.stateCrops ?? []).slice(0, 4).forEach((c) => {
      entries.push({ key: `home.crop.${c.id}.name`, text: c.cropName });
      entries.push({ key: `home.crop.${c.id}.soil`, text: c.soilPreference });
    });
    void translateDynamicBatch(entries);
  }, [overview, languageCode, translateDynamicBatch]);

  const featureCards: Array<{
    id: AppSection;
    title: string;
    desc: string;
    icon: typeof Bot;
    cardBg: string;
    iconBg: string;
    btnBg: string;
  }> = [
    {
      id: "chat",
      title: tr("navAssistant"),
      desc: tr("cardDescAi"),
      icon: Bot,
      cardBg:
        "bg-[#EAF2FF] dark:bg-[#112036] border-[#CFE0FC] dark:border-[#1E3A63]",
      iconBg: "bg-[#2563EB] text-white",
      btnBg: "bg-[#2563EB] text-white",
    },
    {
      id: "schemes",
      title: tr("navSchemes"),
      desc: tr("cardDescSchemes"),
      icon: Landmark,
      cardBg:
        "bg-[#EAF7EE] dark:bg-[#0D2719] border-[#CBEAD6] dark:border-[#1B4A31]",
      iconBg: "bg-[#15803D] text-white",
      btnBg: "bg-[#15803D] text-white",
    },
    {
      id: "agriculture",
      title: tr("smartAgriTitle"),
      desc: tr("cardDescAgri"),
      icon: Sprout,
      cardBg:
        "bg-[#FFF3E6] dark:bg-[#2B1B0D] border-[#FDE0C2] dark:border-[#593718]",
      iconBg: "bg-[#D97706] text-white",
      btnBg: "bg-[#D97706] text-white",
    },
    {
      id: "education",
      title: tr("navEducation"),
      desc: tr("cardDescEdu"),
      icon: BookOpen,
      cardBg:
        "bg-[#F3EEFF] dark:bg-[#1E1635] border-[#DFD4FC] dark:border-[#3A2B66]",
      iconBg: "bg-[#7C3AED] text-white",
      btnBg: "bg-[#7C3AED] text-white",
    },
    {
      id: "healthcare",
      title: tr("navHealthcare"),
      desc: tr("cardDescHealth"),
      icon: HeartPulse,
      cardBg:
        "bg-[#FFECF0] dark:bg-[#2C121C] border-[#FCD2DC] dark:border-[#5A2237]",
      iconBg: "bg-[#E11D48] text-white",
      btnBg: "bg-[#E11D48] text-white",
    },
    {
      id: "weather",
      title: tr("navWeather"),
      desc: tr("cardDescWeather"),
      icon: CloudSun,
      cardBg:
        "bg-[#E7F8FC] dark:bg-[#0C242C] border-[#C5EEF8] dark:border-[#184B5B]",
      iconBg: "bg-[#0891B2] text-white",
      btnBg: "bg-[#0891B2] text-white",
    },
    {
      id: "mandi",
      title: tr("navMandi"),
      desc: tr("cardDescMandi"),
      icon: TrendingUp,
      cardBg:
        "bg-[#EAF7F0] dark:bg-[#0E261C] border-[#CBEBD9] dark:border-[#1E4D39]",
      iconBg: "bg-[#059669] text-white",
      btnBg: "bg-[#059669] text-white",
    },
    {
      id: "services",
      title: tr("navServices"),
      desc: tr("cardDescServices"),
      icon: Building2,
      cardBg:
        "bg-[#EDF5FF] dark:bg-[#102133] border-[#D0E3FA] dark:border-[#1F4164]",
      iconBg: "bg-[#0284C7] text-white",
      btnBg: "bg-[#0284C7] text-white",
    },
  ];

  const latestVerifiedUpdates = useMemo(() => {
    if (!overview) return [];
    const combined = [
      ...(overview.stateSchemes ?? []).slice(0, 2).map((s) => ({
        id: s.id,
        title: trDynamic(`home.sch.${s.id}`, s.name),
        date: s.lastVerifiedDate,
        scope: currentState.code,
      })),
      ...(overview.centralSchemes ?? []).slice(0, 2).map((s) => ({
        id: s.id,
        title: trDynamic(`home.sch.${s.id}`, s.name),
        date: s.lastVerifiedDate,
        scope: "IN",
      })),
    ];
    return combined.slice(0, 4);
  }, [overview, currentState.code, trDynamic]);

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 1. Hero Banner: India Map + GramAI Branding + Rural Landscape Visual */}
      <section className="relative rounded-3xl overflow-hidden border border-[#DCE8E0] dark:border-[#1F352A] bg-gradient-to-br from-[#FFFFFF] via-[#F2FAF4] to-[#E4F4E9] dark:from-[#0E1924] dark:via-[#0E2219] dark:to-[#0A291B] shadow-sm">
        {/* Background Rural Landscape Image (subtle right-side blend) */}
        <div className="absolute inset-y-0 right-0 w-full md:w-[52%] pointer-events-none">
          <img
            src={heroRuralImg}
            alt="Indian rural agricultural fields"
            className="w-full h-full object-cover object-center opacity-25 md:opacity-45 dark:opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#FFFFFF] via-[#F4FBF6]/90 to-transparent dark:from-[#0E1924] dark:via-[#0E2219]/88 dark:to-transparent" />
        </div>

        <div className="relative z-10 px-5 sm:px-8 py-6 sm:py-8 flex flex-col md:flex-row items-center gap-5 sm:gap-7">
          <IndiaMapVector />

          <div className="flex-1 text-center md:text-left space-y-2.5 min-w-0">
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-none">
              <span className="text-[#15803D] dark:text-[#34D399]">Gram</span>
              <span className="text-[#0F172A] dark:text-white">AI</span>
            </h1>

            <p className="font-display text-base sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {tr("heroTitle")}
            </p>

            <p className="text-xs sm:text-sm font-medium text-[#334155] dark:text-[#CBD5E1]">
              {tr("heroSubtitle")}
            </p>

            <div className="pt-1 flex flex-wrap items-center justify-center md:justify-start gap-2.5">
              <div className="inline-flex items-center px-4 py-2 rounded-xl bg-gradient-to-r from-[#0B4D2B] to-[#15803D] text-white text-xs sm:text-sm font-semibold shadow-sm">
                {tr("heroBannerSubnote")}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. State & Language Selection Bar (28 States + 8 UTs, Zero Districts) */}
      <section className="rounded-2xl bg-white dark:bg-[#0E1824] border border-[#DCE8E0] dark:border-[#243749] p-3.5 sm:p-4 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
        <StateLanguageBar showLabels />

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onSelectSection("chat")}
            className="min-h-[42px] px-4 sm:px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-sm"
          >
            <span>{tr("startWithGramAi")}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onSelectSection("chat")}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#EAF7EE] dark:bg-[#102B1D] hover:bg-[#D7F0DF] dark:hover:bg-[#173C28] border border-[#BDE3C9] dark:border-[#1E4F34] text-[#14532D] dark:text-[#86EFAC] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{tr("voiceAssistantBtn")}</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectSection("crop-doctor")}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#132231] hover:bg-[#EFF6FF] dark:hover:bg-[#192D40] border border-[#DCE8E0] dark:border-[#243749] text-[#0F172A] dark:text-[#F1F5F9] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Camera className="w-4 h-4 shrink-0 text-[#15803D] dark:text-[#34D399]" aria-hidden="true" />
            <span>{tr("cropDoctorCta")}</span>
          </button>
        </div>
      </section>

      {/* 3. 8 Responsive Feature Cards Grid */}
      <section aria-label="Core GramAI modules">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4">
          {featureCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onSelectSection(card.id)}
                className={`group rounded-2xl border p-4 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md cursor-pointer flex flex-col justify-between gap-3 ${card.cardBg}`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${card.iconBg}`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h2 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-white leading-snug">
                    {card.title}
                  </h2>
                </div>

                <div className="flex items-center justify-between gap-2.5">
                  <p className="flex-1 text-xs text-[#334155] dark:text-[#CBD5E1] bg-white/75 dark:bg-[#0B141E]/75 border border-black/5 dark:border-white/10 rounded-xl px-3 py-2 leading-snug line-clamp-2">
                    {card.desc}
                  </p>
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 ${card.btnBg}`}
                  >
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Lower Trio: Latest Updates | Popular Services | Empowering Farmers Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Latest Updates (Verified State & Central Records Only) */}
        <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#0E1824] border border-[#DCE8E0] dark:border-[#243749] p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Sprout
                  className="w-4 h-4 text-[#15803D] dark:text-[#34D399] shrink-0"
                  aria-hidden="true"
                />
                <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                  {tr("latestUpdatesHeading")}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onSelectSection("schemes")}
                className="text-xs font-semibold text-[#15803D] dark:text-[#34D399] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span>{tr("viewAllLabel")}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {loadingOverview ? (
              <div className="space-y-2.5">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-9 rounded-xl bg-[#F1F5F9] dark:bg-[#162433] animate-pulse"
                  />
                ))}
              </div>
            ) : overviewError ? (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {overviewError}
              </p>
            ) : latestVerifiedUpdates.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {tr("noResults")}
              </p>
            ) : (
              <ul className="divide-y divide-[#EEF3F0] dark:divide-[#1D2D3D]">
                {latestVerifiedUpdates.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectSection("schemes")}
                      className="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:text-[#15803D] dark:hover:text-[#34D399] transition-colors cursor-pointer"
                    >
                      <span className="text-xs sm:text-[13px] font-medium text-[#1E293B] dark:text-[#E2E8F0] truncate">
                        {item.title}
                      </span>
                      <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] shrink-0">
                        {item.date}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Popular Services */}
        <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#0E1824] border border-[#DCE8E0] dark:border-[#243749] p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-3">
            <Star
              className="w-4 h-4 text-[#F59E0B] shrink-0 fill-[#F59E0B]"
              aria-hidden="true"
            />
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
              {tr("popularServicesHeading")}
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-2.5">
            {[
              {
                label: "PM-KISAN",
                section: "schemes" as AppSection,
                icon: Sprout,
                color:
                  "bg-[#EAF7EE] dark:bg-[#102A1D] text-[#15803D] dark:text-[#34D399]",
              },
              {
                label: "Ayushman Bharat",
                section: "healthcare" as AppSection,
                icon: HeartPulse,
                color:
                  "bg-[#FFECF0] dark:bg-[#2C121C] text-[#E11D48] dark:text-[#FB7185]",
              },
              {
                label: "Scholarships",
                section: "education" as AppSection,
                icon: Award,
                color:
                  "bg-[#EFF6FF] dark:bg-[#112036] text-[#2563EB] dark:text-[#60A5FA]",
              },
              {
                label: `${currentState.code} Portals`,
                section: "services" as AppSection,
                icon: Building2,
                color:
                  "bg-[#FFF3E6] dark:bg-[#2B1B0D] text-[#D97706] dark:text-[#FBBF24]",
              },
            ].map((srv) => {
              const Icon = srv.icon;
              return (
                <button
                  key={srv.label}
                  type="button"
                  onClick={() => onSelectSection(srv.section)}
                  className="p-3 rounded-xl bg-[#F8FAF9] dark:bg-[#13202E] hover:bg-[#EAF5EE] dark:hover:bg-[#182B3E] border border-[#E6EFE9] dark:border-[#243749] flex flex-col items-center justify-center text-center gap-2 transition-colors cursor-pointer"
                >
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center ${srv.color}`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <span className="text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] leading-tight">
                    {srv.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Empowering Farmers Banner Card */}
        <div className="lg:col-span-4 relative rounded-2xl overflow-hidden min-h-[168px] border border-[#15803D]/30 shadow-sm group">
          <img
            src={smartFarmingImg}
            alt="Indian farmer using smartphone in green crop field"
            className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#073B1E]/95 via-[#0B4D2B]/80 to-[#0B4D2B]/30" />

          <div className="relative z-10 h-full p-5 flex flex-col justify-between gap-3">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-white leading-snug">
                {tr("empowermentBannerTitle")}
              </h2>
              <p className="text-xs sm:text-sm font-medium text-emerald-100 mt-1">
                {tr("empowermentBannerSubtitle")}
              </p>
            </div>

            <div>
              <button
                type="button"
                onClick={() => onSelectSection("crop-doctor")}
                className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#052E16] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>{tr("learnMoreLabel")}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Featured Agriculture, Live Alerts & Verified Source Links */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Featured Agriculture Information (Real State Crops) */}
        <div className="rounded-2xl bg-white dark:bg-[#0E1824] border border-[#DCE8E0] dark:border-[#243749] p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-white flex items-center gap-2">
              <Sprout
                className="w-4 h-4 text-[#15803D] dark:text-[#34D399]"
                aria-hidden="true"
              />
              <span>{tr("featuredAgriHeading")}</span>
            </h2>
            <button
              type="button"
              onClick={() => onSelectSection("agriculture")}
              className="text-xs font-semibold text-[#15803D] dark:text-[#34D399] hover:underline cursor-pointer"
            >
              {tr("viewAllLabel")} →
            </button>
          </div>

          <div className="space-y-2">
            {(overview?.stateCrops ?? []).slice(0, 3).map((crop) => (
              <div
                key={crop.id}
                className="p-2.5 rounded-xl bg-[#F8FAF9] dark:bg-[#13202E] border border-[#E6EFE9] dark:border-[#243749] flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0F172A] dark:text-white truncate">
                    {trDynamic(`home.crop.${crop.id}.name`, crop.cropName)}
                  </p>
                  <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] truncate">
                    {crop.seasons.join(" · ")} ·{" "}
                    {trDynamic(`home.crop.${crop.id}.soil`, crop.soilPreference)}
                  </p>
                </div>
                <a
                  href={crop.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-semibold text-[#15803D] dark:text-[#34D399] shrink-0 inline-flex items-center gap-1 hover:underline"
                >
                  <span>ICAR</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>
            ))}
            {!loadingOverview && (overview?.stateCrops ?? []).length === 0 && (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {tr("noResults")}
              </p>
            )}
          </div>
        </div>

        {/* Important Alerts (Live Open-Meteo Weather + Honest Mandi Integration Status) */}
        <div className="rounded-2xl bg-white dark:bg-[#0E1824] border border-[#DCE8E0] dark:border-[#243749] p-4 sm:p-5 space-y-3">
          <h2 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-white flex items-center gap-2">
            <ShieldAlert
              className="w-4 h-4 text-[#D97706] shrink-0"
              aria-hidden="true"
            />
            <span>{tr("importantAlertsHeading")}</span>
          </h2>

          <div className="space-y-2.5">
            {overview?.weather ? (
              <button
                type="button"
                onClick={() => onSelectSection("weather")}
                className="w-full text-left p-3 rounded-xl bg-[#ECFEFF] dark:bg-[#0C242C] border border-[#C5EEF8] dark:border-[#184B5B] hover:border-[#0891B2] transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0F172A] dark:text-white">
                    {overview.weather.placeName}
                  </span>
                  <span className="text-sm font-extrabold font-mono text-[#0891B2] dark:text-[#38BDF8]">
                    {Math.round(overview.weather.temperatureC)}°C
                  </span>
                </div>
                <p className="text-[11px] text-[#334155] dark:text-[#CBD5E1] mt-1">
                  Humidity {overview.weather.humidityPct}% · Wind{" "}
                  {overview.weather.windKmh} km/h · Rain{" "}
                  {overview.weather.precipitationMm} mm (Open-Meteo Live)
                </p>
              </button>
            ) : (
              <div className="p-3 rounded-xl bg-[#F8FAF9] dark:bg-[#13202E] border border-[#E6EFE9] dark:border-[#243749] text-xs text-[#475569] dark:text-[#94A3B8]">
                {overview?.weatherUnavailableReason || tr("liveUnavailableLabel")}
              </div>
            )}

            <button
              type="button"
              onClick={() => onSelectSection("mandi")}
              className="w-full text-left p-3 rounded-xl bg-[#FFF7ED] dark:bg-[#2B1B0D] border border-[#FDE0C2] dark:border-[#593718] hover:border-[#D97706] transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F172A] dark:text-white inline-flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
                  <span>{tr("navMandi")}</span>
                </span>
                <span className="text-[10px] font-semibold text-[#92400E] dark:text-[#FCD34D]">
                  MSP Verified
                </span>
              </div>
              <p className="text-[11px] text-[#475569] dark:text-[#CBD5E1] mt-1">
                {tr("mandiUnavailableBadge")} — check official AGMARKNET, e-NAM,
                and CACP MSP rates inside Mandi Prices.
              </p>
            </button>
          </div>
        </div>

        {/* Official Source Links */}
        <div className="rounded-2xl bg-white dark:bg-[#0E1824] border border-[#DCE8E0] dark:border-[#243749] p-4 sm:p-5 space-y-3">
          <h2 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-white flex items-center gap-2">
            <Landmark
              className="w-4 h-4 text-[#15803D] dark:text-[#34D399]"
              aria-hidden="true"
            />
            <span>{tr("officialSourcesHeading")}</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
            {OFFICIAL_PORTAL_STRIP.map((portal) => (
              <a
                key={portal.domain}
                href={portal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-xl bg-[#F8FAF9] dark:bg-[#13202E] hover:bg-[#EAF5EE] dark:hover:bg-[#192D3F] border border-[#E6EFE9] dark:border-[#243749] flex items-center justify-between gap-2 text-xs transition-colors"
              >
                <span className="font-semibold text-[#0F172A] dark:text-white truncate">
                  {portal.name}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-[#15803D] dark:text-[#34D399] font-medium shrink-0">
                  <span>{portal.domain}</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </span>
              </a>
            ))}

            {overview?.stateService && overview.stateService.officialStatePortal && (
              <a
                href={overview.stateService.officialStatePortal}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-xl bg-[#EAF7EE] dark:bg-[#0F2A1C] border border-[#BDE3C9] dark:border-[#1E4F34] flex items-center justify-between gap-2 text-xs transition-colors"
              >
                <span className="font-semibold text-[#14532D] dark:text-[#86EFAC] truncate">
                  {overview.stateService.eGovernanceName || `${currentState.name} Portal`}
                </span>
                <ExternalLink
                  className="w-3.5 h-3.5 text-[#15803D] dark:text-[#34D399] shrink-0"
                  aria-hidden="true"
                />
              </a>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
