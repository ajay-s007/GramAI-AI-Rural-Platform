import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ALL_LANGUAGES,
  IndianStateMeta,
  LanguageMeta,
  getLanguagesForState,
  getStateByCode,
} from "../data/indianStatesAndLanguages";
import {
  EN_UI,
  STATIC_UI_DICTIONARIES,
  UiKey,
} from "../data/translations";
import { SAMPLE_AI_PROMPTS, VERIFIED_RESOURCES } from "../data/verifiedData";
import {
  CropDiagnosisReport,
  FarmerProfile,
  LanguageCode,
  SavedOfflineItem,
  WeatherForecastData,
} from "../types";

const SESSION_STATE_KEY = "gramai_session_state_v2";
const SESSION_LANG_KEY = "gramai_session_lang_v2";
const PROFILE_STORAGE_KEY = "gramai_farmer_profile_v3";
const OFFLINE_MODE_KEY = "gramai_offline_lite_v2";
const SAVED_ITEMS_KEY = "gramai_saved_items_v2";
const CROP_REPORTS_KEY = "gramai_crop_reports_v2";
const CACHED_WEATHER_KEY = "gramai_cached_weather_v2";
const THEME_STORAGE_KEY = "gramai_theme_v1";
const TR_CACHE_PREFIX = "gramai_tr_v6_";

interface GramContextValue {
  stateCode: string;
  currentState: IndianStateMeta;
  stateLanguages: LanguageMeta[];
  languageCode: LanguageCode;
  currentLanguage: LanguageMeta;
  isManualLanguage: boolean;
  translating: boolean;
  translationError: string | null;
  statusBanner: string | null;
  dismissStatusBanner: () => void;

  setStateAndAutoLanguage: (newStateCode: string) => void;
  setLanguageManually: (newLangCode: LanguageCode, manualOverride?: boolean) => void;

  tr: (key: UiKey) => string;
  trDynamic: (key: string, enText: string, taText?: string) => string;
  translateDynamicBatch: (entries: Array<{ key: string; text: string }>) => Promise<void>;

  isOnline: boolean;
  offlineLiteMode: boolean;
  setOfflineLiteMode: (enabled: boolean) => void;

  farmerProfile: FarmerProfile;
  updateFarmerProfile: (profile: FarmerProfile) => void;

  savedItems: SavedOfflineItem[];
  saveOfflineItem: (item: Omit<SavedOfflineItem, "savedAt">) => void;
  removeOfflineItem: (id: string) => void;
  isSaved: (id: string) => boolean;

  cropReports: CropDiagnosisReport[];
  addCropReport: (report: CropDiagnosisReport) => void;

  cachedWeather: WeatherForecastData | null;
  setCachedWeather: (w: WeatherForecastData) => void;

  theme: "light" | "dark";
  toggleTheme: () => void;
}

const GramContext = createContext<GramContextValue | null>(null);

function loadStaticTranslationEntries(): Array<{ key: string; text: string }> {
  const entries: Array<{ key: string; text: string }> = [];

  (Object.keys(EN_UI) as UiKey[]).forEach((k) => {
    entries.push({ key: `ui.${k}`, text: EN_UI[k] });
  });

  VERIFIED_RESOURCES.forEach((r) => {
    entries.push({ key: `res.${r.id}.cat`, text: r.categoryLabel.en });
    entries.push({ key: `res.${r.id}.title`, text: r.title.en });
    entries.push({ key: `res.${r.id}.auth`, text: r.authority.en });
    entries.push({ key: `res.${r.id}.sum`, text: r.summary.en });
    entries.push({ key: `res.${r.id}.prompt`, text: r.aiPrompt.en });
    r.highlights.en.forEach((h, idx) => {
      entries.push({ key: `res.${r.id}.h.${idx}`, text: h });
    });
  });

  SAMPLE_AI_PROMPTS.forEach((s, idx) => {
    entries.push({ key: `sample.${idx}.label`, text: s.label.en });
    entries.push({ key: `sample.${idx}.prompt`, text: s.prompt.en });
  });

  return entries;
}

const ALL_TRANSLATABLE_ENTRIES = loadStaticTranslationEntries();

export function GramProvider({ children }: { children: ReactNode }) {
  const [stateCode, setStateCode] = useState<string>(() => {
    try {
      return (
        sessionStorage.getItem(SESSION_STATE_KEY) ||
        localStorage.getItem(SESSION_STATE_KEY) ||
        "TN"
      );
    } catch {
      return "TN";
    }
  });

  const [languageCode, setLanguageCode] = useState<LanguageCode>(() => {
    try {
      const saved =
        sessionStorage.getItem(SESSION_LANG_KEY) ||
        localStorage.getItem(SESSION_LANG_KEY);
      if (saved && saved in ALL_LANGUAGES) {
        return saved as LanguageCode;
      }
    } catch {
      // Ignore
    }
    return "en";
  });

  const [isManualLanguage, setIsManualLanguage] = useState<boolean>(false);
  const [translating, setTranslating] = useState<boolean>(false);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const [translatedBundles, setTranslatedBundles] = useState<
    Record<string, Record<string, string>>
  >(() => {
    const initial: Record<string, Record<string, string>> = {};
    try {
      const cached = localStorage.getItem(`${TR_CACHE_PREFIX}${languageCode}`);
      if (cached) {
        initial[languageCode] = JSON.parse(cached);
      }
    } catch {
      // Ignore
    }
    return initial;
  });

  const translatedBundlesRef = useRef(translatedBundles);
  useEffect(() => {
    translatedBundlesRef.current = translatedBundles;
  }, [translatedBundles]);

  const inFlightKeysRef = useRef<Set<string>>(new Set());

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [offlineLiteMode, setOfflineLiteModeState] = useState<boolean>(() => {
    try {
      return localStorage.getItem(OFFLINE_MODE_KEY) === "true";
    } catch {
      return false;
    }
  });

  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "dark" || saved === "light") return saved;
    } catch {
      // Ignore
    }
    return "light";
  });

  const [farmerProfile, setFarmerProfile] = useState<FarmerProfile>(() => {
    const st = getStateByCode(stateCode);
    try {
      const raw =
        localStorage.getItem(PROFILE_STORAGE_KEY) ||
        localStorage.getItem("gramai_farmer_profile_v2");
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          name: String(parsed?.name || ""),
          stateCode: String(parsed?.stateCode || st.code),
          cityOrVillage: String(
            parsed?.cityOrVillage || parsed?.district || st.capital
          ),
          primaryCrops: String(parsed?.primaryCrops || "Paddy, Pulses"),
          landAcres: String(parsed?.landAcres || "2.5"),
          soilType: String(parsed?.soilType || "Alluvial / Clay Loam"),
        };
      }
    } catch {
      // Ignore
    }
    return {
      name: "",
      stateCode: st.code,
      cityOrVillage: st.capital,
      primaryCrops: "Paddy, Pulses",
      landAcres: "2.5",
      soilType: "Alluvial / Clay Loam",
    };
  });

  const [savedItems, setSavedItems] = useState<SavedOfflineItem[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_ITEMS_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // Ignore
    }
    return [];
  });

  const [cropReports, setCropReports] = useState<CropDiagnosisReport[]>(() => {
    try {
      const raw = localStorage.getItem(CROP_REPORTS_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // Ignore
    }
    return [];
  });

  const [cachedWeather, setCachedWeatherState] =
    useState<WeatherForecastData | null>(() => {
      try {
        const raw = localStorage.getItem(CACHED_WEATHER_KEY);
        if (raw) return JSON.parse(raw);
      } catch {
        // Ignore
      }
      return null;
    });

  const activeTranslationLangRef = useRef<string>("");

  const currentState = useMemo(() => getStateByCode(stateCode), [stateCode]);
  const stateLanguages = useMemo(
    () => getLanguagesForState(stateCode),
    [stateCode]
  );
  const currentLanguage = useMemo(
    () => ALL_LANGUAGES[languageCode] ?? ALL_LANGUAGES.en,
    [languageCode]
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  }, []);

  useEffect(() => {
    document.documentElement.lang = languageCode;
    try {
      sessionStorage.setItem(SESSION_STATE_KEY, stateCode);
      sessionStorage.setItem(SESSION_LANG_KEY, languageCode);
      localStorage.setItem(SESSION_STATE_KEY, stateCode);
      localStorage.setItem(SESSION_LANG_KEY, languageCode);
    } catch {
      // Ignore
    }
  }, [stateCode, languageCode]);

  const readBundleFromCacheOrState = useCallback(
    (targetCode: LanguageCode): Record<string, string> => {
      const mem = translatedBundlesRef.current[targetCode];
      if (mem) return mem;
      try {
        const cached = localStorage.getItem(`${TR_CACHE_PREFIX}${targetCode}`);
        if (cached) {
          const parsed = JSON.parse(cached) as Record<string, string>;
          setTranslatedBundles((prev) => ({
            ...prev,
            [targetCode]: { ...(prev[targetCode] ?? {}), ...parsed },
          }));
          return parsed;
        }
      } catch {
        // Ignore
      }
      return {};
    },
    []
  );

  // Batch translator for any dynamic database entries (schemes, state services, crops, edu, jobs, health)
  const translateDynamicBatch = useCallback(
    async (entries: Array<{ key: string; text: string }>) => {
      if (languageCode === "en" || entries.length === 0) return;
      if (!navigator.onLine || offlineLiteMode) return;

      const targetCode = languageCode;
      const existing = readBundleFromCacheOrState(targetCode);

      const missing = entries.filter((e) => {
        if (!e.text || !e.text.trim()) return false;
        if (existing[e.key]) return false;
        const flightId = `${targetCode}:${e.key}`;
        if (inFlightKeysRef.current.has(flightId)) return false;
        return true;
      });

      if (missing.length === 0) return;

      const dedupedMap = new Map<string, { key: string; text: string }>();
      for (const item of missing) {
        if (!dedupedMap.has(item.key)) {
          dedupedMap.set(item.key, item);
          inFlightKeysRef.current.add(`${targetCode}:${item.key}`);
        }
      }
      const uniqueMissing = Array.from(dedupedMap.values());
      const langMeta = ALL_LANGUAGES[targetCode];

      try {
        // Chunk into batches of 75 entries to keep Gemini JSON output fast & accurate
        const chunks: Array<Array<{ key: string; text: string }>> = [];
        for (let i = 0; i < uniqueMissing.length; i += 75) {
          chunks.push(uniqueMissing.slice(i, i + 75));
        }

        const results = await Promise.all(
          chunks.map(async (chunk) => {
            const res = await fetch("/api/translate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                targetLanguageCode: targetCode,
                targetLanguageName: `${langMeta.englishName} (${langMeta.nativeName})`,
                entries: chunk,
              }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
              throw new Error(data?.error || "Translation failed");
            }
            return (data.translations ?? {}) as Record<string, string>;
          })
        );

        const additions = Object.assign({}, ...results);
        setTranslatedBundles((prev) => {
          const merged = {
            ...(prev[targetCode] ?? existing),
            ...additions,
          };
          try {
            localStorage.setItem(
              `${TR_CACHE_PREFIX}${targetCode}`,
              JSON.stringify(merged)
            );
          } catch {
            // Ignore quota
          }
          return {
            ...prev,
            [targetCode]: merged,
          };
        });
      } catch {
        // Keep English fallback gracefully without breaking UI
      } finally {
        for (const item of uniqueMissing) {
          inFlightKeysRef.current.delete(`${targetCode}:${item.key}`);
        }
      }
    },
    [languageCode, offlineLiteMode, readBundleFromCacheOrState]
  );

  const ensureLanguageBundle = useCallback(
    async (targetCode: LanguageCode) => {
      setTranslationError(null);
      if (targetCode === "en") {
        setTranslating(false);
        return;
      }

      // Tamil already has complete static UI, VERIFIED_RESOURCES, and SAMPLE_AI_PROMPTS;
      // dynamic DB items for Tamil are still translated via translateDynamicBatch.
      if (targetCode === "ta") {
        readBundleFromCacheOrState("ta");
        setTranslating(false);
        return;
      }

      const existing = readBundleFromCacheOrState(targetCode);
      const missingStatic = ALL_TRANSLATABLE_ENTRIES.filter(
        (e) => !existing[e.key]
      );

      if (missingStatic.length === 0) {
        setTranslating(false);
        return;
      }

      if (!navigator.onLine || offlineLiteMode) {
        setTranslationError(
          "Offline mode active: showing locally available translations and English fallback."
        );
        return;
      }

      const langMeta = ALL_LANGUAGES[targetCode];
      activeTranslationLangRef.current = targetCode;
      setTranslating(true);

      try {
        const mid = Math.ceil(missingStatic.length / 2);
        const batches = [
          missingStatic.slice(0, mid),
          missingStatic.slice(mid),
        ].filter((b) => b.length > 0);

        const results = await Promise.all(
          batches.map(async (entries) => {
            const res = await fetch("/api/translate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                targetLanguageCode: targetCode,
                targetLanguageName: `${langMeta.englishName} (${langMeta.nativeName})`,
                entries,
              }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
              throw new Error(data?.error || "Translation failed");
            }
            return (data.translations ?? {}) as Record<string, string>;
          })
        );

        const additions = Object.assign({}, ...results);
        setTranslatedBundles((prev) => {
          const merged = {
            ...(prev[targetCode] ?? existing),
            ...additions,
          };
          try {
            localStorage.setItem(
              `${TR_CACHE_PREFIX}${targetCode}`,
              JSON.stringify(merged)
            );
          } catch {
            // Ignore storage quota
          }
          return {
            ...prev,
            [targetCode]: merged,
          };
        });
      } catch (err: any) {
        if (activeTranslationLangRef.current === targetCode) {
          setTranslationError(
            err instanceof Error
              ? err.message
              : "Live translation service temporarily unavailable."
          );
        }
      } finally {
        if (activeTranslationLangRef.current === targetCode) {
          setTranslating(false);
        }
      }
    },
    [offlineLiteMode, readBundleFromCacheOrState]
  );

  useEffect(() => {
    void ensureLanguageBundle(languageCode);
  }, [languageCode, ensureLanguageBundle]);

  const tr = useCallback(
    (key: UiKey): string => {
      if (languageCode === "en") return EN_UI[key];
      const staticDict = STATIC_UI_DICTIONARIES[languageCode];
      if (staticDict && staticDict[key]) {
        return staticDict[key]!;
      }
      const bundle = translatedBundles[languageCode];
      if (bundle && bundle[`ui.${key}`]) {
        return bundle[`ui.${key}`];
      }
      return EN_UI[key];
    },
    [languageCode, translatedBundles]
  );

  const trDynamic = useCallback(
    (key: string, enText: string, taText?: string): string => {
      if (languageCode === "en") return enText;
      if (languageCode === "ta" && taText) return taText;
      const bundle = translatedBundles[languageCode];
      if (bundle && bundle[key]) {
        return bundle[key];
      }
      return enText;
    },
    [languageCode, translatedBundles]
  );

  const setStateAndAutoLanguage = useCallback((newStateCode: string) => {
    const nextState = getStateByCode(newStateCode);
    const langs = getLanguagesForState(nextState.code);
    const primaryLang = langs[0]?.code ?? "en";

    setStateCode(nextState.code);
    setLanguageCode(primaryLang);
    setIsManualLanguage(false);
    setFarmerProfile((prev) => {
      const updated: FarmerProfile = {
        ...prev,
        stateCode: nextState.code,
        cityOrVillage: nextState.capital,
      };
      try {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore
      }
      return updated;
    });

    const langMeta = ALL_LANGUAGES[primaryLang];
    setStatusBanner(
      `${nextState.name} → ${langMeta.nativeName} (${langMeta.englishName})`
    );
  }, []);

  const setLanguageManually = useCallback(
    (newLangCode: LanguageCode, manualOverride = true) => {
      setLanguageCode(newLangCode);
      setIsManualLanguage(manualOverride);
      const langMeta = ALL_LANGUAGES[newLangCode];
      setStatusBanner(`${langMeta.nativeName} (${langMeta.englishName})`);
    },
    []
  );

  const setOfflineLiteMode = useCallback((enabled: boolean) => {
    setOfflineLiteModeState(enabled);
    try {
      localStorage.setItem(OFFLINE_MODE_KEY, String(enabled));
    } catch {
      // Ignore
    }
  }, []);

  const updateFarmerProfile = useCallback((profile: FarmerProfile) => {
    setFarmerProfile(profile);
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore
    }
  }, []);

  const saveOfflineItem = useCallback(
    (item: Omit<SavedOfflineItem, "savedAt">) => {
      setSavedItems((prev) => {
        const filtered = prev.filter((x) => x.id !== item.id);
        const next: SavedOfflineItem[] = [
          { ...item, savedAt: new Date().toISOString() },
          ...filtered,
        ];
        try {
          localStorage.setItem(SAVED_ITEMS_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });
    },
    []
  );

  const removeOfflineItem = useCallback((id: string) => {
    setSavedItems((prev) => {
      const next = prev.filter((x) => x.id !== id);
      try {
        localStorage.setItem(SAVED_ITEMS_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const isSaved = useCallback(
    (id: string) => savedItems.some((x) => x.id === id),
    [savedItems]
  );

  const addCropReport = useCallback((report: CropDiagnosisReport) => {
    setCropReports((prev) => {
      const next = [report, ...prev].slice(0, 10);
      try {
        localStorage.setItem(CROP_REPORTS_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const setCachedWeather = useCallback((w: WeatherForecastData) => {
    setCachedWeatherState(w);
    try {
      localStorage.setItem(CACHED_WEATHER_KEY, JSON.stringify(w));
    } catch {
      // Ignore
    }
  }, []);

  return (
    <GramContext.Provider
      value={{
        stateCode,
        currentState,
        stateLanguages,
        languageCode,
        currentLanguage,
        isManualLanguage,
        translating,
        translationError,
        statusBanner,
        dismissStatusBanner: () => setStatusBanner(null),
        setStateAndAutoLanguage,
        setLanguageManually,
        tr,
        trDynamic,
        translateDynamicBatch,
        isOnline,
        offlineLiteMode,
        setOfflineLiteMode,
        farmerProfile,
        updateFarmerProfile,
        savedItems,
        saveOfflineItem,
        removeOfflineItem,
        isSaved,
        cropReports,
        addCropReport,
        cachedWeather,
        setCachedWeather,
        theme,
        toggleTheme,
      }}
    >
      {children}
    </GramContext.Provider>
  );
}

export function useGram() {
  const ctx = useContext(GramContext);
  if (!ctx) {
    throw new Error("useGram must be used inside GramProvider");
  }
  return ctx;
}
