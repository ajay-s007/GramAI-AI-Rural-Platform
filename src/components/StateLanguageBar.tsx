import { Globe, Loader2, MapPin } from "lucide-react";
import { useGram } from "../context/GramContext";
import {
  INDIAN_STATES_AND_UTS,
  LANGUAGE_LIST,
} from "../data/indianStatesAndLanguages";
import { LanguageCode } from "../types";

interface StateLanguageBarProps {
  compact?: boolean;
  showLabels?: boolean;
  languageOnly?: boolean;
}

export function StateLanguageBar({
  compact = false,
  showLabels = false,
  languageOnly = false,
}: StateLanguageBarProps) {
  const {
    stateCode,
    stateLanguages,
    languageCode,
    translating,
    setStateAndAutoLanguage,
    setLanguageManually,
    tr,
  } = useGram();

  const stateLangCodes = new Set(stateLanguages.map((l) => l.code));
  const otherLanguages = LANGUAGE_LIST.filter((l) => !stateLangCodes.has(l.code));

  return (
    <div
      className={`flex flex-wrap items-center ${
        showLabels ? "gap-3 sm:gap-4" : "gap-2 sm:gap-2.5"
      }`}
    >
      {/* State / UT Selector (All 28 States + 8 UTs — Zero Districts) */}
      {!languageOnly && (
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`shrink-0 flex items-center justify-center rounded-xl ${
              showLabels
                ? "w-9 h-9 bg-[#EAF5EE] dark:bg-[#113121] text-[#15803D] dark:text-[#34D399]"
                : "hidden sm:flex text-[#15803D] dark:text-[#34D399]"
            }`}
          >
            <MapPin className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <label
              htmlFor={
                showLabels
                  ? "state-select-labeled"
                  : compact
                  ? "state-select-compact"
                  : "state-select"
              }
              className={
                showLabels
                  ? "block text-[11px] font-semibold text-[#3B5243] dark:text-[#94A3B8] mb-0.5 leading-none"
                  : "sr-only"
              }
            >
              {showLabels ? tr("selectStateRequired") : tr("stateLabel")}
            </label>
            <select
              id={
                showLabels
                  ? "state-select-labeled"
                  : compact
                  ? "state-select-compact"
                  : "state-select"
              }
              value={stateCode}
              onChange={(e) => setStateAndAutoLanguage(e.target.value)}
              className={`min-h-[38px] sm:min-h-[40px] rounded-xl bg-white dark:bg-[#0F1B26] border border-[#CBDCD1] dark:border-[#243B4E] focus:border-[#15803D] dark:focus:border-[#34D399] focus:outline-none text-xs sm:text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] px-2.5 sm:px-3 cursor-pointer transition-colors ${
                showLabels
                  ? "w-full min-w-[170px] sm:min-w-[205px]"
                  : compact
                  ? "max-w-[140px] sm:max-w-[185px]"
                  : "max-w-[220px]"
              }`}
              title={tr("stateLabel")}
            >
              <optgroup label="States (28)">
                {INDIAN_STATES_AND_UTS.filter((s) => s.type === "state").map(
                  (st) => (
                    <option key={st.code} value={st.code}>
                      {st.name}
                    </option>
                  )
                )}
              </optgroup>
              <optgroup label="Union Territories (8)">
                {INDIAN_STATES_AND_UTS.filter((s) => s.type === "ut").map(
                  (st) => (
                    <option key={st.code} value={st.code}>
                      {st.name}
                    </option>
                  )
                )}
              </optgroup>
            </select>
          </div>
        </div>
      )}

      {/* State-Matched + Manual Language Selector (All 22 Scheduled Languages + English) */}
      <div className="flex items-center gap-2 min-w-0">
        <div
          className={`shrink-0 flex items-center justify-center rounded-xl ${
            showLabels
              ? "w-9 h-9 bg-[#EAF5EE] dark:bg-[#113121] text-[#15803D] dark:text-[#34D399]"
              : "flex text-[#15803D] dark:text-[#34D399]"
          }`}
        >
          {translating ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <Globe className="w-4 h-4" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0">
          <label
            htmlFor={
              languageOnly
                ? "lang-select-header"
                : showLabels
                ? "lang-select-labeled"
                : compact
                ? "lang-select-compact"
                : "lang-select"
            }
            className={
              showLabels
                ? "block text-[11px] font-semibold text-[#3B5243] dark:text-[#94A3B8] mb-0.5 leading-none"
                : "sr-only"
            }
          >
            {showLabels ? tr("selectLanguageRequired") : tr("languageLabel")}
          </label>
          <select
            id={
              languageOnly
                ? "lang-select-header"
                : showLabels
                ? "lang-select-labeled"
                : compact
                ? "lang-select-compact"
                : "lang-select"
            }
            value={languageCode}
            onChange={(e) =>
              setLanguageManually(
                e.target.value as LanguageCode,
                !stateLangCodes.has(e.target.value as LanguageCode)
              )
            }
            className={`min-h-[38px] sm:min-h-[40px] rounded-xl bg-white dark:bg-[#0F1B26] border border-[#CBDCD1] dark:border-[#243B4E] focus:border-[#15803D] dark:focus:border-[#34D399] focus:outline-none text-xs sm:text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] px-2.5 sm:px-3 cursor-pointer transition-colors ${
              showLabels
                ? "w-full min-w-[175px] sm:min-w-[215px]"
                : languageOnly
                ? "max-w-[125px] sm:max-w-[170px]"
                : compact
                ? "max-w-[140px] sm:max-w-[185px]"
                : "max-w-[230px]"
            }`}
            title={tr("languageLabel")}
          >
            <optgroup label={tr("stateLanguagesGroup")}>
              {stateLanguages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName} ({lang.englishName})
                </option>
              ))}
            </optgroup>
            <optgroup label={tr("manualAllLanguagesGroup")}>
              {otherLanguages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName} ({lang.englishName})
                </option>
              ))}
            </optgroup>
          </select>
        </div>
      </div>
    </div>
  );
}
