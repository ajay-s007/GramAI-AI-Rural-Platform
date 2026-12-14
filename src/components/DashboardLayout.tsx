import { ReactNode, useEffect, useRef, useState } from "react";
import {
  Bell,
  BookmarkCheck,
  BookOpen,
  Building2,
  Camera,
  ChevronLeft,
  ChevronRight,
  CloudSun,
  HeartPulse,
  Home,
  Info,
  Landmark,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Moon,
  Shield,
  Sprout,
  Sun,
  TrendingUp,
  User,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { useGram } from "../context/GramContext";
import { AppSection } from "../types";
import { StateLanguageBar } from "./StateLanguageBar";
import smartFarmingImg from "../assets/images/pillar_smart_farming_1797171602319.jpg";

interface DashboardLayoutProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  children: ReactNode;
}

export function GramAiLogoMark({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 44 44"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="44" height="44" rx="12" fill="#EAF5EE" />
      <path
        d="M11 29C14.5 23.5 29.5 23.5 33 29"
        stroke="#15803D"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M8.5 33.5C14 28.5 30 28.5 35.5 33.5"
        stroke="#16A34A"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M22 25V12"
        stroke="#15803D"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M22 18C22 12.5 17 9.5 11.5 10.5C11.5 16 15.5 19.5 22 18Z"
        fill="#16A34A"
      />
      <path
        d="M22 16C22 11 26.5 8 32 9C32 14.5 28 17.8 22 16Z"
        fill="#0F172A"
      />
      <circle cx="22" cy="9.5" r="2.1" fill="#F59E0B" />
    </svg>
  );
}

function CivicDigitalEmblem() {
  return (
    <svg viewBox="0 0 36 36" fill="none" className="w-7 h-7 shrink-0" aria-hidden="true">
      <circle cx="18" cy="18" r="15.5" stroke="#1E3A8A" strokeWidth="1.5" className="dark:stroke-[#60A5FA]" />
      <circle cx="18" cy="18" r="3" fill="#EA580C" />
      <path
        d="M18 4V9M18 27V32M4 18H9M27 18H32M8.1 8.1L11.6 11.6M24.4 24.4L27.9 27.9M27.9 8.1L24.4 11.6M11.6 24.4L8.1 27.9"
        stroke="#15803D"
        strokeWidth="1.6"
        strokeLinecap="round"
        className="dark:stroke-[#34D399]"
      />
    </svg>
  );
}

export function DashboardLayout({
  activeSection,
  onSelectSection,
  children,
}: DashboardLayoutProps) {
  const {
    tr,
    currentState,
    currentLanguage,
    farmerProfile,
    cachedWeather,
    savedItems,
    isOnline,
    offlineLiteMode,
    setOfflineLiteMode,
    statusBanner,
    translationError,
    dismissStatusBanner,
    theme,
    toggleTheme,
  } = useGram();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifSeen, setNotifSeen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const primaryNavItems: Array<{
    id: AppSection;
    label: string;
    icon: typeof Home;
    matchIds?: AppSection[];
  }> = [
    { id: "home", label: tr("navHome"), icon: Home },
    { id: "chat", label: tr("navAssistant"), icon: MessageSquareText },
    { id: "schemes", label: tr("navSchemes"), icon: Landmark },
    {
      id: "agriculture",
      label: tr("navAgriculture"),
      icon: Sprout,
      matchIds: ["agriculture", "crop-doctor"],
    },
    { id: "education", label: tr("navEducation"), icon: BookOpen },
    { id: "healthcare", label: tr("navHealthcare"), icon: HeartPulse },
    { id: "weather", label: tr("navWeather"), icon: CloudSun },
    { id: "mandi", label: tr("navMandi"), icon: TrendingUp },
    { id: "services", label: tr("navServices"), icon: Building2 },
    {
      id: "about",
      label: tr("navAbout"),
      icon: Info,
      matchIds: ["about", "state-hub", "admin"],
    },
  ];

  const mobilePrimaryTabs: Array<{
    id: AppSection;
    label: string;
    icon: typeof Home;
  }> = [
    { id: "home", label: tr("navHome"), icon: Home },
    { id: "chat", label: tr("navAssistant"), icon: MessageSquareText },
    { id: "schemes", label: tr("navSchemes"), icon: Landmark },
    { id: "agriculture", label: tr("navAgriculture"), icon: Sprout },
  ];

  const realNotifications: Array<{
    id: string;
    title: string;
    detail: string;
    section: AppSection;
  }> = [
    ...(cachedWeather
      ? [
          {
            id: "weather-latest",
            title: `${tr("navWeather")}: ${cachedWeather.placeName}`,
            detail: `${cachedWeather.current.temperatureC}°C · ${cachedWeather.current.humidityPct}% RH · Wind ${cachedWeather.current.windKmh} km/h`,
            section: "weather" as AppSection,
          },
        ]
      : [
          {
            id: "weather-check",
            title: `${tr("navWeather")}: ${currentState.capital}`,
            detail: `Check live Open-Meteo weather forecast & agricultural advisories for ${currentState.name}.`,
            section: "weather" as AppSection,
          },
        ]),
    {
      id: "state-schemes",
      title: `${currentState.name}: ${tr("navSchemes")}`,
      detail: `Central India & ${currentState.name}-specific verified welfare schemes.`,
      section: "schemes",
    },
    {
      id: "offline-saved",
      title: tr("navOffline"),
      detail: `${savedItems.length} ${tr("savedCountLabel").toLowerCase()}`,
      section: "offline",
    },
  ];

  const initials = farmerProfile.name.trim()
    ? farmerProfile.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase())
        .join("")
    : currentState.code;

  return (
    <div className="min-h-screen bg-[#F6FAF7] dark:bg-[#09111A] text-[#0F172A] dark:text-[#F1F5F9] flex flex-col">
      {/* Top Header Bar (48px mobile, 64px desktop) */}
      <header className="sticky top-0 z-40 h-12 sm:h-16 bg-white/95 dark:bg-[#0D1620]/95 backdrop-blur-md border-b border-[#DCE8E0] dark:border-[#1E2E3E] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: GramAI Logo & Tagline */}
        <button
          type="button"
          onClick={() => onSelectSection("home")}
          className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
        >
          <GramAiLogoMark className="w-8 h-8 sm:w-10 sm:h-10 shrink-0 transition-transform duration-150 group-hover:scale-105" />
          <div className="min-w-0">
            <div className="font-display text-lg sm:text-xl font-extrabold tracking-tight leading-none">
              <span className="text-[#15803D] dark:text-[#34D399]">Gram</span>
              <span className="text-[#0F172A] dark:text-white">AI</span>
            </div>
            <p className="hidden sm:block text-[11px] font-medium text-[#475569] dark:text-[#94A3B8] mt-0.5 truncate">
              {tr("tagline")}
            </p>
          </div>
        </button>

        {/* Center: Civic Digital India Inspired Emblem (never falsely claiming GoI ownership) */}
        <div className="hidden lg:flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-[#F8FAFC] dark:bg-[#13202E] border border-[#E2E8F0] dark:border-[#243749]">
          <CivicDigitalEmblem />
          <div className="leading-tight">
            <p className="text-[11px] font-bold text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap">
              {tr("civicSealLabel")}
            </p>
            <p className="text-[10px] text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
              {currentState.name} · {currentLanguage.nativeName}
            </p>
          </div>
        </div>

        {/* Right: Language Selector + Theme Toggle + Notifications + Profile */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="hidden sm:block">
            <StateLanguageBar languageOnly />
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={tr("themeToggleLabel")}
            title={tr("themeToggleLabel")}
            className="min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] rounded-xl border border-[#DCE8E0] dark:border-[#243749] bg-[#F8FAFC] dark:bg-[#13202E] hover:bg-[#EAF5EE] dark:hover:bg-[#1B2C3D] flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] transition-colors cursor-pointer"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4 text-[#FBBF24]" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 text-[#1E293B]" aria-hidden="true" />
            )}
          </button>

          {/* Notifications Popover */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setNotifSeen(true);
                setProfileOpen(false);
              }}
              aria-label={tr("notificationsLabel")}
              title={tr("notificationsLabel")}
              className="relative min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] rounded-xl border border-[#DCE8E0] dark:border-[#243749] bg-[#F8FAFC] dark:bg-[#13202E] hover:bg-[#EAF5EE] dark:hover:bg-[#1B2C3D] flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              {!notifSeen && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#DC2626] text-white text-[9px] font-bold flex items-center justify-center">
                  {realNotifications.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl bg-white dark:bg-[#111C28] border border-[#DCE8E0] dark:border-[#243749] shadow-xl p-3.5 z-50 space-y-2.5">
                <div className="flex items-center justify-between border-b border-[#E2ECE5] dark:border-[#1E2E3E] pb-2">
                  <p className="text-xs font-bold text-[#0F172A] dark:text-white">
                    {tr("notificationsLabel")}
                  </p>
                  <span className="text-[10px] text-[#475569] dark:text-[#94A3B8]">
                    {currentState.code}
                  </span>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {realNotifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectSection(item.section);
                        setNotifOpen(false);
                      }}
                      className="w-full text-left p-2.5 rounded-xl bg-[#F6FAF7] dark:bg-[#162433] hover:bg-[#EAF5EE] dark:hover:bg-[#1C3042] transition-colors cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5 line-clamp-2">
                        {item.detail}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* User Profile & Tools Popover */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              aria-label={tr("profileLabel")}
              title={tr("profileLabel")}
              className="min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] rounded-full bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold flex items-center justify-center transition-colors cursor-pointer"
            >
              {initials}
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#111C28] border border-[#DCE8E0] dark:border-[#243749] shadow-xl p-3.5 z-50 space-y-2">
                <div className="pb-2 border-b border-[#E2ECE5] dark:border-[#1E2E3E]">
                  <p className="text-xs font-bold text-[#0F172A] dark:text-white truncate">
                    {farmerProfile.name || tr("profileLabel")}
                  </p>
                  <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] truncate">
                    {currentState.name} · {farmerProfile.primaryCrops}
                  </p>
                </div>

                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSection("dashboard");
                      setProfileOpen(false);
                    }}
                    className="w-full px-2.5 py-2 rounded-xl text-xs font-medium text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#EAF5EE] dark:hover:bg-[#1B2C3D] flex items-center gap-2 cursor-pointer"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5 text-[#15803D] dark:text-[#34D399]" />
                    <span>{tr("navDashboard")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSection("crop-doctor");
                      setProfileOpen(false);
                    }}
                    className="w-full px-2.5 py-2 rounded-xl text-xs font-medium text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#EAF5EE] dark:hover:bg-[#1B2C3D] flex items-center gap-2 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#15803D] dark:text-[#34D399]" />
                    <span>{tr("navCropDoctor")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSection("offline");
                      setProfileOpen(false);
                    }}
                    className="w-full px-2.5 py-2 rounded-xl text-xs font-medium text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#EAF5EE] dark:hover:bg-[#1B2C3D] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <BookmarkCheck className="w-3.5 h-3.5 text-[#15803D] dark:text-[#34D399]" />
                      <span>{tr("navOffline")}</span>
                    </span>
                    <span className="text-[11px] font-bold text-[#15803D] dark:text-[#34D399]">
                      {savedItems.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSection("admin");
                      setProfileOpen(false);
                    }}
                    className="w-full px-2.5 py-2 rounded-xl text-xs font-medium text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#EAF5EE] dark:hover:bg-[#1B2C3D] flex items-center gap-2 cursor-pointer"
                  >
                    <Shield className="w-3.5 h-3.5 text-[#15803D] dark:text-[#34D399]" />
                    <span>{tr("navAdmin")}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Layout: Forest Green Sidebar + Fluid Main Surface */}
      <div className="flex-1 flex min-w-0">
        {/* Desktop Forest Green Sidebar */}
        <aside
          className={`hidden lg:flex lg:flex-col lg:shrink-0 lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] bg-[#0B4D2B] dark:bg-[#071C12] text-white border-r border-[#083A20] dark:border-[#102F20] transition-all duration-200 ${
            sidebarCollapsed ? "lg:w-20" : "lg:w-64"
          }`}
        >
          <div className="flex items-center justify-between px-3.5 pt-3 pb-1">
            {!sidebarCollapsed && (
              <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200/80 px-2">
                {currentState.name}
              </span>
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={sidebarCollapsed ? "Expand navigation" : "Collapse navigation"}
              className="ml-auto min-h-[32px] min-w-[32px] rounded-lg hover:bg-white/10 flex items-center justify-center text-emerald-100 cursor-pointer"
            >
              {sidebarCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          </div>

          <nav
            aria-label="Primary navigation"
            className="flex-1 px-3 py-2 space-y-1 overflow-y-auto"
          >
            {primaryNavItems.map((item) => {
              const Icon = item.icon;
              const active =
                activeSection === item.id ||
                (item.matchIds?.includes(activeSection) ?? false);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  aria-current={active ? "page" : undefined}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-[13px] font-medium flex items-center gap-3 transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    sidebarCollapsed ? "justify-center px-2" : ""
                  } ${
                    active
                      ? "bg-[#22C55E] text-[#052E16] font-bold shadow-sm"
                      : "text-emerald-50/90 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {!sidebarCollapsed && (
                    <span className="truncate">{item.label}</span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Sidebar Bottom Rural Empowerment Card + Offline Lite Toggle */}
          <div className="p-3 border-t border-white/10 space-y-2.5">
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={() => onSelectSection("crop-doctor")}
                className="w-full rounded-2xl overflow-hidden bg-[#0F5D35] border border-white/15 text-left group cursor-pointer"
              >
                <div className="relative h-24 overflow-hidden">
                  <img
                    src={smartFarmingImg}
                    alt={tr("empowermentBannerTitle")}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#062916]/90 via-[#062916]/35 to-transparent" />
                  <div className="absolute bottom-2 left-2.5 right-2.5">
                    <p className="text-[11px] font-bold text-white leading-tight">
                      {tr("empowermentBannerTitle")}
                    </p>
                    <p className="text-[10px] text-emerald-200 leading-tight mt-0.5">
                      {tr("cropDoctorCta")} →
                    </p>
                  </div>
                </div>
              </button>
            )}

            <button
              type="button"
              onClick={() => setOfflineLiteMode(!offlineLiteMode)}
              title={offlineLiteMode ? tr("offlineModeOn") : tr("offlineModeLabel")}
              className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                offlineLiteMode
                  ? "bg-white text-[#0B4D2B] border-white"
                  : "bg-white/10 border-white/20 text-white hover:bg-white/15"
              }`}
            >
              {offlineLiteMode || !isOnline ? (
                <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Wifi className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
              )}
              {!sidebarCollapsed && (
                <span className="truncate">
                  {offlineLiteMode ? tr("offlineModeOn") : tr("offlineModeLabel")}
                </span>
              )}
            </button>
          </div>
        </aside>

        {/* Main Scrollable Content + Footer */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Status / Offline / Translation Strip */}
          {(!isOnline || offlineLiteMode || statusBanner || translationError) && (
            <div className="px-4 sm:px-6 lg:px-8 pt-3 max-w-7xl w-full mx-auto">
              {(!isOnline || offlineLiteMode) && (
                <div className="mb-2 px-4 py-2 rounded-xl bg-[#0F172A] dark:bg-[#172636] text-white text-xs sm:text-sm flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2">
                    <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{tr("offlineBrowserNotice")}</span>
                  </span>
                  {offlineLiteMode && (
                    <button
                      type="button"
                      onClick={() => setOfflineLiteMode(false)}
                      className="text-xs underline font-semibold shrink-0 cursor-pointer"
                    >
                      Disable
                    </button>
                  )}
                </div>
              )}

              {(statusBanner || translationError) && (
                <div
                  role="status"
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm flex items-center justify-between gap-3 ${
                    translationError
                      ? "bg-[#FEF3C7] dark:bg-[#3A2A0A] border border-[#FDE68A] dark:border-[#78530E] text-[#92400E] dark:text-[#FDE68A]"
                      : "bg-[#ECF7F0] dark:bg-[#0F2C1C] border border-[#BBDEC7] dark:border-[#1E5334] text-[#14532D] dark:text-[#86EFAC]"
                  }`}
                >
                  <span>
                    {translationError ||
                      `${tr("autoSelectedNotice")}: ${statusBanner}`}
                  </span>
                  <button
                    type="button"
                    onClick={dismissStatusBanner}
                    className="text-xs font-semibold underline cursor-pointer shrink-0"
                  >
                    OK
                  </button>
                </div>
              )}
            </div>
          )}

          <main className="flex-1 px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-8 max-w-7xl w-full mx-auto">
            {children}
          </main>

          {/* Bottom Green Footer Bar */}
          <footer className="bg-[#0A4426] dark:bg-[#05140D] text-white px-4 sm:px-8 py-3.5 pb-20 lg:pb-4 border-t border-[#14532D]/40">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1 text-emerald-100">
                <span className="font-semibold text-white">
                  {tr("brandName")} · {tr("tagline")}
                </span>
                <span aria-hidden="true">|</span>
                <span>{tr("registryVerifiedLabel")}</span>
                <span aria-hidden="true">|</span>
                <span>{tr("lastVerifiedLabel")}: 2026-03-01</span>
              </div>

              <div className="flex items-center gap-2 text-emerald-100 font-medium">
                <span>{tr("madeForIndia")}</span>
                <span
                  className="inline-flex flex-col w-5 h-3.5 rounded-xs overflow-hidden border border-white/25"
                  aria-hidden="true"
                >
                  <span className="flex-1 bg-[#FF9933]" />
                  <span className="flex-1 bg-white" />
                  <span className="flex-1 bg-[#138808]" />
                </span>
              </div>
            </div>
          </footer>
        </div>
      </div>

      {/* Mobile Drawer Sheet for All Modules + State/Language + Theme */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-white dark:bg-[#0F1B26] border-t border-[#DCE8E0] dark:border-[#243749] p-5 max-h-[85vh] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GramAiLogoMark className="w-7 h-7" />
                <p className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                  {tr("brandName")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#3B5243] dark:text-[#CBD5E1] hover:bg-[#EFF6F1] dark:hover:bg-[#1B2C3D]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-[#F6FAF7] dark:bg-[#142332] border border-[#DCE8E0] dark:border-[#243749]">
              <StateLanguageBar showLabels />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {primaryNavItems.map((item) => {
                const Icon = item.icon;
                const active =
                  activeSection === item.id ||
                  (item.matchIds?.includes(activeSection) ?? false);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`min-h-[46px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 text-left ${
                      active
                        ? "bg-[#15803D] border-[#15803D] text-white"
                        : "bg-[#FAFDFB] dark:bg-[#13202E] border-[#DCE8E0] dark:border-[#243749] text-[#0F172A] dark:text-[#F1F5F9]"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  onSelectSection("crop-doctor");
                  setMobileMenuOpen(false);
                }}
                className="min-h-[46px] px-3 py-2 rounded-xl border bg-[#FAFDFB] dark:bg-[#13202E] border-[#DCE8E0] dark:border-[#243749] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2 text-left"
              >
                <Camera className="w-4 h-4 shrink-0 text-[#15803D] dark:text-[#34D399]" />
                <span className="truncate">{tr("navCropDoctor")}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectSection("dashboard");
                  setMobileMenuOpen(false);
                }}
                className="min-h-[46px] px-3 py-2 rounded-xl border bg-[#FAFDFB] dark:bg-[#13202E] border-[#DCE8E0] dark:border-[#243749] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2 text-left"
              >
                <User className="w-4 h-4 shrink-0 text-[#15803D] dark:text-[#34D399]" />
                <span className="truncate">{tr("navDashboard")}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectSection("offline");
                  setMobileMenuOpen(false);
                }}
                className="min-h-[46px] px-3 py-2 rounded-xl border bg-[#FAFDFB] dark:bg-[#13202E] border-[#DCE8E0] dark:border-[#243749] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2 text-left"
              >
                <BookmarkCheck className="w-4 h-4 shrink-0 text-[#15803D] dark:text-[#34D399]" />
                <span className="truncate">{tr("navOffline")}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectSection("admin");
                  setMobileMenuOpen(false);
                }}
                className="min-h-[46px] px-3 py-2 rounded-xl border bg-[#FAFDFB] dark:bg-[#13202E] border-[#DCE8E0] dark:border-[#243749] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2 text-left"
              >
                <Shield className="w-4 h-4 shrink-0 text-[#15803D] dark:text-[#34D399]" />
                <span className="truncate">{tr("navAdmin")}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setOfflineLiteMode(!offlineLiteMode);
                setMobileMenuOpen(false);
              }}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-[#CBDCD1] dark:border-[#243749] bg-[#F5F9F6] dark:bg-[#13202E] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] inline-flex items-center justify-center gap-2"
            >
              {offlineLiteMode ? (
                <WifiOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Wifi className="w-4 h-4 text-[#15803D] dark:text-[#34D399]" aria-hidden="true" />
              )}
              <span>
                {offlineLiteMode ? tr("offlineModeOn") : tr("offlineModeLabel")}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Mobile Bottom Tab Bar (56px height + 48px header = 104px <= 15% cap) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 dark:bg-[#0D1620]/95 backdrop-blur-md border-t border-[#DCE8E0] dark:border-[#1E2E3E] grid grid-cols-5 items-center px-1"
      >
        {mobilePrimaryTabs.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              aria-current={active ? "page" : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-lg transition-colors cursor-pointer px-1 ${
                active
                  ? "text-[#15803D] dark:text-[#34D399] font-semibold"
                  : "text-[#4A6353] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="text-[10px] leading-tight truncate max-w-full">
                {item.label}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-lg transition-colors cursor-pointer px-1 ${
            !mobilePrimaryTabs.some((t) => t.id === activeSection)
              ? "text-[#15803D] dark:text-[#34D399] font-semibold"
              : "text-[#4A6353] dark:text-[#94A3B8]"
          }`}
        >
          <Menu className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="text-[10px] leading-tight">Menu</span>
        </button>
      </nav>
    </div>
  );
}
