import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Search,
} from "lucide-react";
import { useGram } from "../context/GramContext";
import { OFFICIAL_MSP_REFERENCE } from "../data/verifiedData";
import { AppSection } from "../types";

interface MandiPricesViewProps {
  onAskAi: (prompt: string, topic: AppSection) => void;
}

interface MandiStatusResponse {
  liveFeedAvailable: boolean;
  integrationStatus?: "pending_integration" | "connected";
  checkedAt: string;
  lastVerifiedDate?: string;
  sourceName: string;
  sourceUrl: string;
  enamUrl: string;
  cacpUrl?: string;
  indiaGovUrl?: string;
  portalStatus?: {
    agmarknetReachable: boolean;
    enamReachable: boolean;
  };
  reason?: string;
  records: Array<Record<string, any>>;
}

export function MandiPricesView({ onAskAi }: MandiPricesViewProps) {
  const { currentState, currentLanguage, tr } = useGram();
  const [status, setStatus] = useState<MandiStatusResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cropSearch, setCropSearch] = useState("");
  const [seasonFilter, setSeasonFilter] = useState<"all" | "Kharif 2024-25" | "Rabi 2025-26">("all");

  const checkLiveMandi = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        state: currentState.name,
        ...(cropSearch.trim() ? { commodity: cropSearch.trim() } : {}),
      });
      const res = await fetch(`/api/mandi?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setError("Unable to reach mandi feed status endpoint.");
        return;
      }
      setStatus(data);
    } catch {
      setError("Network error while checking live Agmarknet feed.");
    } finally {
      setLoading(false);
    }
  }, [currentState.name, cropSearch]);

  useEffect(() => {
    void checkLiveMandi();
  }, [checkLiveMandi]);

  const filteredMsp = useMemo(() => {
    const q = cropSearch.trim().toLowerCase();
    return OFFICIAL_MSP_REFERENCE.filter((row) => {
      if (seasonFilter !== "all" && row.season !== seasonFilter) return false;
      if (!q) return true;
      return row.crop.toLowerCase().includes(q) || row.season.toLowerCase().includes(q);
    });
  }, [cropSearch, seasonFilter]);

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#E2ECE5]">
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#111C15]">
          {tr("mandiTitle")}
        </h2>
        <p className="mt-1.5 text-sm sm:text-base text-[#425B4B] max-w-3xl">
          {tr("mandiSubtitle")}
        </p>
      </div>

      {/* Honest Live Agmarknet Feed Status Card */}
      <section className="rounded-2xl border border-[#DCE8E0] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {status?.liveFeedAvailable ? (
              <span className="text-sm font-bold text-[#15803D]">
                Agmarknet Live Feed Connected ({currentState.name})
              </span>
            ) : (
              <div className="flex items-center gap-2 text-[#92400E]">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="text-sm font-bold">
                  Pending Integration · Official Agmarknet &amp; e-NAM Portals Linked
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => void checkLiveMandi()}
            disabled={loading}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#CBDCD1] hover:bg-[#F2F7F4] text-xs font-semibold text-[#111C15] inline-flex items-center gap-2 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{tr("mandiRefreshButton")}</span>
          </button>
        </div>

        {error && (
          <p className="text-xs sm:text-sm text-[#991B1B]">{error}</p>
        )}

        {status && !status.liveFeedAvailable && (
          <div className="p-4 rounded-xl bg-[#FEF9E7] border border-[#F5E0A3] space-y-2 text-xs sm:text-sm text-[#78530A]">
            <p>{status.reason}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] tabular-nums">
              <span>Checked: {new Date(status.checkedAt).toLocaleString()}</span>
              {status.lastVerifiedDate && (
                <span>{tr("lastVerifiedLabel")}: {status.lastVerifiedDate}</span>
              )}
              {status.portalStatus && (
                <span>
                  AGMARKNET Web: {status.portalStatus.agmarknetReachable ? "Reachable" : "Verify in browser"} · e-NAM Web: {status.portalStatus.enamReachable ? "Reachable" : "Verify in browser"}
                </span>
              )}
            </div>
          </div>
        )}

        {status && status.liveFeedAvailable && status.records.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E6EFE9] text-xs text-[#4A6353]">
                  <th className="py-2.5 px-3">Commodity</th>
                  <th className="py-2.5 px-3">Market</th>
                  <th className="py-2.5 px-3 text-right">Min (INR/q)</th>
                  <th className="py-2.5 px-3 text-right">Max (INR/q)</th>
                  <th className="py-2.5 px-3 text-right">Modal (INR/q)</th>
                  <th className="py-2.5 px-3 text-right">Arrival Date</th>
                </tr>
              </thead>
              <tbody>
                {status.records.map((rec, i) => (
                  <tr key={i} className="border-b border-[#F0F5F2]">
                    <td className="py-2.5 px-3 font-medium">{rec.commodity}</td>
                    <td className="py-2.5 px-3 text-[#425B4B]">{rec.market}, {rec.district}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{rec.min_price}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{rec.max_price}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-[#15803D]">{rec.modal_price}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">{rec.arrival_date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <a
            href={status?.sourceUrl || "https://agmarknet.gov.in/"}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <span>{tr("mandiCheckPortal")}</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </a>
          <a
            href={status?.enamUrl || "https://www.enam.gov.in/web/"}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#F2F7F4] hover:bg-[#E4EFE8] border border-[#CBDCD1] text-[#111C15] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <span>{tr("mandiCheckEnam")}</span>
            <ArrowUpRight className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
          </a>
          <a
            href={status?.indiaGovUrl || "https://www.india.gov.in/"}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#F2F7F4] hover:bg-[#E4EFE8] border border-[#CBDCD1] text-[#111C15] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <span>India.gov.in</span>
            <ArrowUpRight className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={() =>
              onAskAi(
                `Explain how farmers in ${currentState.name} can sell crops on e-NAM and regulated APMC mandis and verify daily mandi rates in ${currentLanguage.englishName}.`,
                "mandi"
              )
            }
            className="min-h-[42px] px-4 py-2 rounded-xl border border-[#CBDCD1] hover:bg-[#F2F7F4] text-[#15803D] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <MessageSquareText className="w-4 h-4" aria-hidden="true" />
            <span>{tr("askAiAbout")}</span>
          </button>
        </div>
      </section>

      {/* Official CACP Government MSP Reference Table */}
      <section className="rounded-2xl border border-[#DCE8E0] bg-white overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[#E6EFE9] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-bold text-[#111C15]">
              {tr("mandiMspHeading")}
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-[#4A6353]">
              {tr("mandiMspSubtitle")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#526B5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                type="search"
                value={cropSearch}
                onChange={(e) => setCropSearch(e.target.value)}
                placeholder="Filter crop..."
                className="min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-xs sm:text-sm text-[#111C15]"
              />
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EEF4F0] border border-[#DCE8E0]">
              {(["all", "Kharif 2024-25", "Rabi 2025-26"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSeasonFilter(s)}
                  className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    seasonFilter === s
                      ? "bg-white text-[#15803D] shadow-xs"
                      : "text-[#425B4B]"
                  }`}
                >
                  {s === "all" ? tr("allFilter") : s}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E6EFE9] bg-[#FAFDFB] text-xs text-[#4A6353]">
                <th className="py-3 px-5 font-semibold">Crop / Commodity</th>
                <th className="py-3 px-5 font-semibold">Marketing Season</th>
                <th className="py-3 px-5 font-semibold text-right">Official MSP (INR / Quintal)</th>
                <th className="py-3 px-5 font-semibold text-right">Verified Source</th>
              </tr>
            </thead>
            <tbody>
              {filteredMsp.map((row) => (
                <tr
                  key={`${row.crop}-${row.season}`}
                  className="border-b border-[#F0F5F2] last:border-b-0 hover:bg-[#FAFDFB]"
                >
                  <td className="py-3 px-5 font-medium text-[#111C15]">{row.crop}</td>
                  <td className="py-3 px-5 text-xs sm:text-sm text-[#425B4B]">{row.season}</td>
                  <td className="py-3 px-5 text-right font-mono font-semibold text-[#15803D] tabular-nums">
                    ₹{row.mspInrPerQuintal.toLocaleString("en-IN")}
                  </td>
                  <td className="py-3 px-5 text-right">
                    <a
                      href={row.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-[#15803D] hover:underline inline-flex items-center gap-1"
                    >
                      <span>cacp.dacnet.nic.in</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
