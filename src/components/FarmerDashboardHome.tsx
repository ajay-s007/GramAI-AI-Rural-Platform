import { FormEvent, useState } from "react";
import {
  ArrowRight,
  BookmarkCheck,
  Camera,
  CloudSun,
  Database,
  Landmark,
  MapPin,
  MessageSquareText,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import { useGram } from "../context/GramContext";
import { AppSection, FarmerProfile } from "../types";

interface FarmerDashboardHomeProps {
  onNavigate: (section: AppSection) => void;
  onAskAi: (prompt: string, topic: AppSection) => void;
}

export function FarmerDashboardHome({
  onNavigate,
  onAskAi,
}: FarmerDashboardHomeProps) {
  const {
    currentState,
    currentLanguage,
    farmerProfile,
    updateFarmerProfile,
    savedItems,
    cropReports,
    cachedWeather,
    tr,
  } = useGram();

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<FarmerProfile>(farmerProfile);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    updateFarmerProfile({ ...draft, stateCode: currentState.code });
    setEditing(false);
  };

  const quickTools: Array<{
    section: AppSection;
    title: string;
    subtitle: string;
    icon: typeof MessageSquareText;
  }> = [
    {
      section: "chat",
      title: tr("navAssistant"),
      subtitle: `${currentLanguage.nativeName} · Voice & Text`,
      icon: MessageSquareText,
    },
    {
      section: "crop-doctor",
      title: tr("navCropDoctor"),
      subtitle: "Photo disease diagnosis",
      icon: Camera,
    },
    {
      section: "weather",
      title: tr("navWeather"),
      subtitle: cachedWeather
        ? `${cachedWeather.current.temperatureC}°C · ${cachedWeather.placeName}`
        : `Forecast for ${farmerProfile.cityOrVillage || currentState.capital}`,
      icon: CloudSun,
    },
    {
      section: "mandi",
      title: tr("navMandi"),
      subtitle: "Agmarknet & CACP MSP",
      icon: TrendingUp,
    },
    {
      section: "schemes",
      title: tr("navSchemes"),
      subtitle: "Eligibility & .gov.in portals",
      icon: Landmark,
    },
    {
      section: "services",
      title: tr("navServices"),
      subtitle: "Map & toll-free helplines",
      icon: MapPin,
    },
    {
      section: "state-hub",
      title: tr("navStateHub"),
      subtitle: `${currentState.name} · Verified Knowledge Engine`,
      icon: Database,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#E2ECE5]">
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#111C15]">
          {tr("farmerDashTitle")}
        </h2>
        <p className="mt-1.5 text-sm sm:text-base text-[#425B4B]">
          {tr("farmerDashSubtitle")}
        </p>
      </div>

      {/* Personalized Profile & Summary Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-8 rounded-2xl border border-[#DCE8E0] bg-white p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#ECF7F0] border border-[#CBE0D2] flex items-center justify-center">
                <UserCheck className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#111C15]">
                  {farmerProfile.name
                    ? `${farmerProfile.name} · ${currentState.name}`
                    : `${tr("profileHeading")} · ${currentState.name}`}
                </h3>
                <p className="text-xs text-[#4A6353]">
                  {farmerProfile.cityOrVillage || currentState.capital} ·{" "}
                  {currentLanguage.nativeName} ({currentLanguage.englishName})
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setDraft({ ...farmerProfile, stateCode: currentState.code });
                setEditing(!editing);
              }}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#CBDCD1] hover:bg-[#F2F7F4] text-xs font-semibold text-[#15803D] cursor-pointer"
            >
              {editing ? "Cancel" : tr("editProfile")}
            </button>
          </div>

          {editing ? (
            <form
              onSubmit={handleSave}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2"
            >
              <div>
                <label className="block text-xs font-semibold text-[#2E4637] mb-1">
                  {tr("farmerNameLabel")}
                </label>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="e.g. Murugan K."
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2E4637] mb-1">
                  {tr("cityVillageLabel")}
                </label>
                <input
                  type="text"
                  value={draft.cityOrVillage}
                  onChange={(e) =>
                    setDraft({ ...draft, cityOrVillage: e.target.value })
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2E4637] mb-1">
                  {tr("primaryCropsLabel")}
                </label>
                <input
                  type="text"
                  value={draft.primaryCrops}
                  onChange={(e) =>
                    setDraft({ ...draft, primaryCrops: e.target.value })
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-[#2E4637] mb-1">
                    {tr("landSizeLabel")}
                  </label>
                  <input
                    type="text"
                    value={draft.landAcres}
                    onChange={(e) =>
                      setDraft({ ...draft, landAcres: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2E4637] mb-1">
                    {tr("soilTypeLabel")}
                  </label>
                  <input
                    type="text"
                    value={draft.soilType}
                    onChange={(e) =>
                      setDraft({ ...draft, soilType: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-sm"
                  />
                </div>
              </div>
              <div className="sm:col-span-2 flex justify-end pt-1">
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold cursor-pointer"
                >
                  {tr("saveProfile")}
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-[#E6EFE9]">
              <div>
                <p className="text-xs text-[#4A6353]">{tr("primaryCropsLabel")}</p>
                <p className="text-sm font-semibold text-[#111C15] mt-0.5">
                  {farmerProfile.primaryCrops || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#4A6353]">{tr("landSizeLabel")}</p>
                <p className="text-sm font-mono font-semibold text-[#111C15] tabular-nums mt-0.5">
                  {farmerProfile.landAcres || "—"} ac
                </p>
              </div>
              <div>
                <p className="text-xs text-[#4A6353]">{tr("soilTypeLabel")}</p>
                <p className="text-sm font-semibold text-[#111C15] mt-0.5">
                  {farmerProfile.soilType || "—"}
                </p>
              </div>
            </div>
          )}

          <div className="pt-2">
            <button
              type="button"
              onClick={() =>
                onAskAi(
                  `Give seasonal crop care, Soil Health Card, and state scheme advice for a farmer in ${
                    farmerProfile.cityOrVillage || currentState.capital
                  }, ${currentState.name} growing ${
                    farmerProfile.primaryCrops || "paddy and pulses"
                  } on ${farmerProfile.landAcres || "2"} acres (${
                    farmerProfile.soilType || "loamy soil"
                  }). Respond in ${currentLanguage.englishName}.`,
                  "agriculture"
                )
              }
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <MessageSquareText className="w-4 h-4" aria-hidden="true" />
              <span>{tr("askAiAbout")}</span>
            </button>
          </div>
        </section>

        {/* Compact Status Summary */}
        <section className="lg:col-span-4 rounded-2xl border border-[#DCE8E0] bg-white p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#4A6353]">
                {tr("savedCountLabel")}
              </span>
              <span className="font-mono text-xl font-bold text-[#15803D] tabular-nums">
                {savedItems.length}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[#E6EFE9]">
              <span className="text-xs font-semibold text-[#4A6353]">
                {tr("recentCropChecksLabel")}
              </span>
              <span className="font-mono text-xl font-bold text-[#111C15] tabular-nums">
                {cropReports.length}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("offline")}
            className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-[#CBDCD1] bg-[#FAFDFB] hover:bg-[#EEF6F0] text-xs sm:text-sm font-semibold text-[#15803D] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
            <span>{tr("navOffline")}</span>
          </button>
        </section>
      </div>

      {/* Quick Rural Tools Grid */}
      <section className="space-y-3">
        <h3 className="font-display text-base sm:text-lg font-bold text-[#111C15]">
          {tr("quickActionsHeading")}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.section}
                type="button"
                onClick={() => onNavigate(tool.section)}
                className="text-left p-5 rounded-2xl border border-[#DCE8E0] bg-white hover:border-[#15803D] transition-colors flex items-center justify-between gap-4 cursor-pointer"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#ECF7F0] border border-[#CBE0D2] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#111C15] truncate">
                      {tool.title}
                    </p>
                    <p className="text-xs text-[#4A6353] truncate mt-0.5">
                      {tool.subtitle}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className="w-4 h-4 text-[#15803D] shrink-0"
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
