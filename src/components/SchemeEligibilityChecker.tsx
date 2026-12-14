import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  MessageSquareText,
} from "lucide-react";
import { useGram } from "../context/GramContext";
import { ELIGIBLE_SCHEME_CATALOG } from "../data/verifiedData";
import { AppSection } from "../types";

interface SchemeEligibilityCheckerProps {
  onAskAi: (prompt: string, topic: AppSection) => void;
}

type OccupationType = "farmer" | "labourer" | "student" | "woman" | "enterprise";
type IncomeTier = "bpl_low" | "middle" | "above";
type LandType = "landowner" | "tenant" | "landless";

export function SchemeEligibilityChecker({
  onAskAi,
}: SchemeEligibilityCheckerProps) {
  const {
    currentState,
    currentLanguage,
    languageCode,
    tr,
    trDynamic,
    translateDynamicBatch,
    saveOfflineItem,
    isSaved,
  } = useGram();

  const [occupation, setOccupation] = useState<OccupationType>("farmer");
  const [incomeTier, setIncomeTier] = useState<IncomeTier>("bpl_low");
  const [landType, setLandType] = useState<LandType>("landowner");
  const [ageGroup, setAgeGroup] = useState<"youth" | "adult" | "senior">("adult");
  const [checked, setChecked] = useState(true);

  const matched = useMemo(() => {
    return ELIGIBLE_SCHEME_CATALOG.filter((scheme) => {
      if (!scheme.occupations.includes(occupation)) return false;
      if (scheme.requiresLand && landType !== "landowner") return false;
      if (scheme.maxIncomeTier === "bpl_low" && incomeTier !== "bpl_low") {
        return false;
      }
      if (scheme.maxIncomeTier === "middle" && incomeTier === "above") {
        return false;
      }
      return true;
    });
  }, [occupation, incomeTier, landType]);

  useEffect(() => {
    if (languageCode === "en" || matched.length === 0) return;
    const entries: Array<{ key: string; text: string }> = [];
    matched.forEach((sc) => {
      entries.push({ key: `elig.${sc.id}.name`, text: sc.name });
      entries.push({ key: `elig.${sc.id}.ministry`, text: sc.ministry });
      entries.push({ key: `elig.${sc.id}.benefit`, text: sc.benefit });
      sc.documents.forEach((doc, idx) => {
        entries.push({ key: `elig.${sc.id}.doc.${idx}`, text: doc });
      });
    });
    void translateDynamicBatch(entries);
  }, [languageCode, matched, translateDynamicBatch]);

  return (
    <section className="rounded-2xl border border-[#CBE0D2] bg-white p-5 sm:p-6 space-y-5">
      <div>
        <h3 className="font-display text-lg sm:text-xl font-bold text-[#111C15]">
          {tr("eligibilityHeading")}
        </h3>
        <p className="mt-1 text-xs sm:text-sm text-[#425B4B]">
          {tr("eligibilitySubtitle")} ({currentState.name})
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div>
          <label
            htmlFor="elig-occupation"
            className="block text-xs font-semibold text-[#2E4637] mb-1.5"
          >
            {tr("occupationLabel")}
          </label>
          <select
            id="elig-occupation"
            value={occupation}
            onChange={(e) => {
              setOccupation(e.target.value as OccupationType);
              setChecked(true);
            }}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-sm text-[#111C15]"
          >
            <option value="farmer">{tr("occFarmer")}</option>
            <option value="labourer">{tr("occLabourer")}</option>
            <option value="student">{tr("occStudent")}</option>
            <option value="woman">{tr("occWoman")}</option>
            <option value="enterprise">{tr("occEnterprise")}</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="elig-income"
            className="block text-xs font-semibold text-[#2E4637] mb-1.5"
          >
            {tr("incomeLabel")}
          </label>
          <select
            id="elig-income"
            value={incomeTier}
            onChange={(e) => {
              setIncomeTier(e.target.value as IncomeTier);
              setChecked(true);
            }}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-sm text-[#111C15]"
          >
            <option value="bpl_low">{tr("incLow")}</option>
            <option value="middle">{tr("incMid")}</option>
            <option value="above">{tr("incAbove")}</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="elig-land"
            className="block text-xs font-semibold text-[#2E4637] mb-1.5"
          >
            {tr("landholdingLabel")}
          </label>
          <select
            id="elig-land"
            value={landType}
            onChange={(e) => {
              setLandType(e.target.value as LandType);
              setChecked(true);
            }}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-sm text-[#111C15]"
          >
            <option value="landowner">{tr("landOwner")}</option>
            <option value="tenant">{tr("landTenant")}</option>
            <option value="landless">{tr("landless")}</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="elig-age"
            className="block text-xs font-semibold text-[#2E4637] mb-1.5"
          >
            {tr("ageGroupLabel")}
          </label>
          <select
            id="elig-age"
            value={ageGroup}
            onChange={(e) => {
              setAgeGroup(e.target.value as "youth" | "adult" | "senior");
              setChecked(true);
            }}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-sm text-[#111C15]"
          >
            <option value="youth">{tr("ageYouth")}</option>
            <option value="adult">{tr("ageAdult")}</option>
            <option value="senior">{tr("ageSenior")}</option>
          </select>
        </div>
      </div>

      {checked && (
        <div className="pt-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm font-semibold text-[#15803D] tabular-nums">
              {tr("matchedSchemesCount")}: {matched.length}
            </p>
            <button
              type="button"
              onClick={() =>
                onAskAi(
                  `Check central and ${currentState.name} state government scheme eligibility for a ${occupation} (${landType}, income tier: ${incomeTier}, age group: ${ageGroup}) and explain application steps and required documents in ${currentLanguage.englishName}.`,
                  "schemes"
                )
              }
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <MessageSquareText className="w-4 h-4" aria-hidden="true" />
              <span>{tr("runAiEligibilityBtn")}</span>
            </button>
          </div>

          {matched.length === 0 ? (
            <div className="p-4 rounded-xl bg-[#FAFDFB] border border-[#DCE8E0] text-sm text-[#425B4B]">
              No direct rule match in this quick filter. Use the AI eligibility button above to search {currentState.name} state-specific welfare programs on myscheme.gov.in.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {matched.map((sc) => {
                const nameTr = trDynamic(`elig.${sc.id}.name`, sc.name);
                const ministryTr = trDynamic(`elig.${sc.id}.ministry`, sc.ministry);
                const benefitTr = trDynamic(`elig.${sc.id}.benefit`, sc.benefit);
                const docsTr = sc.documents.map((doc, idx) =>
                  trDynamic(`elig.${sc.id}.doc.${idx}`, doc)
                );
                return (
                <div
                  key={sc.id}
                  className="p-4 rounded-xl bg-[#FAFDFB] border border-[#DCE8E0] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-[#111C15] flex items-start gap-2">
                        <CheckCircle2
                          className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{nameTr}</span>
                      </p>
                    </div>
                    <p className="text-xs text-[#4A6353]">{ministryTr}</p>
                    <p className="text-xs sm:text-sm text-[#24382B] leading-relaxed">
                      {benefitTr}
                    </p>
                    <p className="text-[11px] text-[#4A6353] pt-1">
                      {tr("documentsLabel")}: {docsTr.join(" · ")}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E6EFE9]">
                    <a
                      href={sc.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white border border-[#CBDCD1] text-xs font-semibold text-[#15803D] inline-flex items-center gap-1"
                    >
                      <span>{tr("applyVerifyBtn")}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        saveOfflineItem({
                          id: `elig-${sc.id}`,
                          type: "scheme",
                          title: nameTr,
                          subtitle: ministryTr,
                          body: `${benefitTr}\nDocuments: ${docsTr.join(", ")}${
                            sc.helpline ? `\nHelpline: ${sc.helpline}` : ""
                          }`,
                          url: sc.officialUrl,
                        })
                      }
                      className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#CBDCD1] bg-white text-xs font-semibold text-[#2E4637] inline-flex items-center gap-1 cursor-pointer"
                    >
                      {isSaved(`elig-${sc.id}`) ? (
                        <>
                          <BookmarkCheck className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                          <span>{tr("savedOffline")}</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                          <span>{tr("saveOffline")}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
