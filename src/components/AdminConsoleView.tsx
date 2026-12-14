import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Globe,
  KeyRound,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
} from "lucide-react";
import { INDIAN_STATES_AND_UTS } from "../data/indianStatesAndLanguages";
import { DbSchemeRecord, OfficialSourceItem } from "../types";

interface AdminOverviewData {
  stats: Record<string, number>;
  schemes: DbSchemeRecord[];
  official_sources: OfficialSourceItem[];
  data_update_logs: Array<{
    id: string;
    timestamp: string;
    target: string;
    action: string;
    status: string;
    message: string;
  }>;
  unverified_submissions: Array<{
    id: string;
    createdAt: string;
    kind: string;
    payload: Record<string, any>;
    submittedBy: string;
    note: string;
  }>;
}

export function AdminConsoleView() {
  // Auth token kept strictly in JS memory (never localStorage or sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<{
    configured: boolean;
    needsBootstrap: boolean;
    mode: string;
  } | null>(null);
  const [passcode, setPasscode] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [probing, setProbing] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Add Scheme Form
  const [schemeName, setSchemeName] = useState("");
  const [schemeScope, setSchemeScope] = useState<"central" | "state" | "ut">("state");
  const [schemeStateCode, setSchemeStateCode] = useState("TN");
  const [schemeCategory, setSchemeCategory] = useState<DbSchemeRecord["category"]>("agriculture");
  const [schemeDesc, setSchemeDesc] = useState("");
  const [schemeBenefits, setSchemeBenefits] = useState("");
  const [schemeEligibility, setSchemeEligibility] = useState("");
  const [schemeDocs, setSchemeDocs] = useState("Aadhaar Card, Bank Passbook");
  const [schemeProcedure, setSchemeProcedure] = useState("");
  const [schemeUrl, setSchemeUrl] = useState("https://");
  const [schemeSourceName, setSchemeSourceName] = useState("");

  // Add Source Form
  const [srcName, setSrcName] = useState("");
  const [srcUrl, setSrcUrl] = useState("https://");
  const [srcCategory, setSrcCategory] = useState("agriculture");
  const [srcAccess, setSrcAccess] = useState("web_portal_only");

  useEffect(() => {
    fetch("/api/admin/auth-status")
      .then((r) => r.json())
      .then((d) => setAuthStatus(d))
      .catch(() => setAuthError("Unable to reach admin auth service."));
  }, []);

  const loadOverview = useCallback(async (authToken: string) => {
    setLoadingOverview(true);
    try {
      const res = await fetch("/api/admin/overview", {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        setToken(null);
        setAuthError("Session expired. Sign in again.");
        return;
      }
      const d = await res.json();
      setOverview(d);
    } catch {
      setAuthError("Failed to load admin overview.");
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!passcode.trim() || authLoading) return;
    setAuthLoading(true);
    setAuthError(null);
    const endpoint = authStatus?.needsBootstrap
      ? "/api/admin/bootstrap"
      : "/api/admin/login";
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.token) {
        setAuthError(d?.error || "Authentication failed.");
        return;
      }
      setToken(d.token);
      setPasscode("");
      setAuthStatus({ configured: true, needsBootstrap: false, mode: "claimed" });
      await loadOverview(d.token);
    } catch {
      setAuthError("Network error authenticating admin.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleProbeSources = async () => {
    if (!token || probing) return;
    setProbing(true);
    setActionMessage(null);
    try {
      const res = await fetch("/api/admin/probe-sources", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const d = await res.json();
      if (res.ok) {
        setActionMessage(
          `Probed ${d.results?.length ?? 0} official government portals at ${new Date(
            d.probedAt
          ).toLocaleTimeString()}.`
        );
        await loadOverview(token);
      }
    } finally {
      setProbing(false);
    }
  };

  const handleAddScheme = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setActionMessage(null);
    const res = await fetch("/api/admin/schemes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: schemeName,
        scope: schemeScope,
        stateCode: schemeScope === "central" ? "ALL" : schemeStateCode,
        category: schemeCategory,
        description: schemeDesc,
        benefits: schemeBenefits,
        eligibility: schemeEligibility,
        requiredDocuments: schemeDocs,
        applicationProcedure: schemeProcedure,
        officialWebsite: schemeUrl,
        sourceName: schemeSourceName,
      }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setActionMessage(d?.error || "Could not create scheme.");
      return;
    }
    setActionMessage(`Added verified scheme "${d.scheme.name}".`);
    setSchemeName("");
    setSchemeDesc("");
    setSchemeBenefits("");
    setSchemeEligibility("");
    setSchemeProcedure("");
    await loadOverview(token);
  };

  const handleToggleOutdated = async (sch: DbSchemeRecord) => {
    if (!token) return;
    await fetch(`/api/admin/schemes/${encodeURIComponent(sch.id)}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ outdated: !sch.outdated }),
    });
    await loadOverview(token);
  };

  const handleDeleteScheme = async (id: string) => {
    if (!token) return;
    await fetch(`/api/admin/schemes/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    setConfirmDeleteId(null);
    await loadOverview(token);
  };

  const handleAddSource = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await fetch("/api/admin/sources", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: srcName,
        url: srcUrl,
        category: srcCategory,
        apiAccessType: srcAccess,
      }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setActionMessage(d?.error || "Could not add official source.");
      return;
    }
    setSrcName("");
    setSrcUrl("https://");
    setActionMessage(`Added official source "${d.source.name}".`);
    await loadOverview(token);
  };

  const handleDismissUnverified = async (id: string) => {
    if (!token) return;
    await fetch(`/api/admin/unverified/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    await loadOverview(token);
  };

  // Unauthenticated View (Inline Bootstrap or Passcode Login)
  if (!token) {
    return (
      <div className="max-w-lg mx-auto my-6 rounded-2xl border border-[#DCE8E0] bg-white p-6 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#ECF7F0] border border-[#CBE0D2] flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#111C15]">
              {authStatus?.needsBootstrap
                ? "Initialize Admin Console Passcode"
                : "Admin & Knowledge Data Console"}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#425B4B]">
              {authStatus?.needsBootstrap
                ? "First-run setup: set a server-side salted admin passcode (min 6 characters) to unlock scheme verification, state service curation, and source checks."
                : "Enter your administrator passcode. Session tokens remain strictly in active memory and never touch localStorage."}
            </p>
          </div>
        </div>

        <form onSubmit={handleAuthSubmit} className="space-y-3">
          <input
            type="password"
            required
            minLength={authStatus?.needsBootstrap ? 6 : 1}
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder={
              authStatus?.needsBootstrap
                ? "Create admin passcode (min 6 chars)"
                : "Enter admin passcode"
            }
            className="w-full min-h-[44px] px-4 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] focus:border-[#15803D] focus:outline-none text-sm"
          />

          {authError && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={authLoading}
            className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold cursor-pointer"
          >
            {authLoading
              ? "Verifying..."
              : authStatus?.needsBootstrap
                ? "Save Passcode & Unlock"
                : "Unlock Admin Console"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#E2ECE5] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Shield className="w-6 h-6 text-[#15803D]" aria-hidden="true" />
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#111C15]">
              Knowledge Database & Admin Console
            </h2>
            <p className="text-xs sm:text-sm text-[#425B4B]">
              Manage verified Central/State/UT schemes, official .gov.in
              sources, API failure logs, and quarantined submissions.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleProbeSources}
            disabled={probing}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {probing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>Probe Official Sources</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setToken(null);
              setOverview(null);
            }}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#CBDCD1] hover:bg-[#F2F7F4] text-xs font-semibold text-[#2E4637] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Lock</span>
          </button>
        </div>
      </div>

      {actionMessage && (
        <div className="p-3.5 rounded-xl bg-[#ECF7F0] border border-[#BBDEC7] text-xs sm:text-sm text-[#14532D] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{actionMessage}</span>
        </div>
      )}

      {loadingOverview || !overview ? (
        <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#425B4B]">
          <Loader2 className="w-4 h-4 animate-spin text-[#15803D]" aria-hidden="true" />
          <span>Loading state-level registry overview...</span>
        </div>
      ) : (
        <>
          {/* State-Level Collection Counts Grid */}
          <section className="rounded-2xl border border-[#DCE8E0] bg-white p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-[#111C15] flex items-center gap-2">
              <Database className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
              <span>
                {Object.keys(overview.stats).length}-Collection State-Level
                Knowledge Schema
              </span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {Object.entries(overview.stats).map(([table, count]) => (
                <div
                  key={table}
                  className="p-3 rounded-xl bg-[#FAFDFB] border border-[#DCE8E0]"
                >
                  <p className="text-[11px] font-mono text-[#4A6353] truncate">
                    {table}
                  </p>
                  <p className="font-mono text-lg font-bold text-[#111C15] tabular-nums mt-0.5">
                    {count}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Add Verified Scheme Form */}
          <section className="rounded-2xl border border-[#DCE8E0] bg-white p-5 space-y-4">
            <h3 className="font-display text-base font-bold text-[#111C15] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
              <span>Add Verified Government Scheme</span>
            </h3>

            <form
              onSubmit={handleAddScheme}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
            >
              <input
                type="text"
                required
                value={schemeName}
                onChange={(e) => setSchemeName(e.target.value)}
                placeholder="Official Scheme Name"
                className="min-h-[40px] px-3 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-xs sm:text-sm"
              />
              <select
                value={schemeScope}
                onChange={(e) => setSchemeScope(e.target.value as any)}
                className="min-h-[40px] px-3 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-xs sm:text-sm"
              >
                <option value="central">Central Government</option>
                <option value="state">State Government</option>
                <option value="ut">Union Territory</option>
              </select>
              <select
                value={schemeStateCode}
                disabled={schemeScope === "central"}
                onChange={(e) => setSchemeStateCode(e.target.value)}
                className="min-h-[40px] px-3 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-xs sm:text-sm"
              >
                {INDIAN_STATES_AND_UTS.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
              <select
                value={schemeCategory}
                onChange={(e) => setSchemeCategory(e.target.value as any)}
                className="min-h-[40px] px-3 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-xs sm:text-sm"
              >
                <option value="agriculture">Agriculture</option>
                <option value="education">Education Scholarships</option>
                <option value="employment">Employment</option>
                <option value="women_child">Women & Child Welfare</option>
                <option value="healthcare">Healthcare</option>
                <option value="housing_finance">Housing & Financial Assistance</option>
                <option value="student_welfare">Student Welfare</option>
              </select>
              <input
                type="url"
                required
                value={schemeUrl}
                onChange={(e) => setSchemeUrl(e.target.value)}
                placeholder="https://official.gov.in"
                className="min-h-[40px] px-3 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-xs sm:text-sm"
              />
              <input
                type="text"
                required
                value={schemeSourceName}
                onChange={(e) => setSchemeSourceName(e.target.value)}
                placeholder="Source Department / Portal"
                className="min-h-[40px] px-3 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-xs sm:text-sm"
              />
              <input
                type="text"
                required
                value={schemeDesc}
                onChange={(e) => setSchemeDesc(e.target.value)}
                placeholder="Verified summary description"
                className="sm:col-span-2 lg:col-span-3 min-h-[40px] px-3 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-xs sm:text-sm"
              />
              <input
                type="text"
                required
                value={schemeBenefits}
                onChange={(e) => setSchemeBenefits(e.target.value)}
                placeholder="Verified benefits & assistance (do not invent amounts)"
                className="min-h-[40px] px-3 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-xs sm:text-sm"
              />
              <input
                type="text"
                required
                value={schemeEligibility}
                onChange={(e) => setSchemeEligibility(e.target.value)}
                placeholder="Eligibility criteria"
                className="min-h-[40px] px-3 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-xs sm:text-sm"
              />
              <input
                type="text"
                required
                value={schemeDocs}
                onChange={(e) => setSchemeDocs(e.target.value)}
                placeholder="Required documents (comma-separated)"
                className="min-h-[40px] px-3 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-xs sm:text-sm"
              />
              <input
                type="text"
                required
                value={schemeProcedure}
                onChange={(e) => setSchemeProcedure(e.target.value)}
                placeholder="Official application procedure"
                className="sm:col-span-2 min-h-[40px] px-3 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-xs sm:text-sm"
              />
              <button
                type="submit"
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold cursor-pointer"
              >
                Save Verified Scheme
              </button>
            </form>
          </section>

          {/* Add Official Source */}
          <section className="rounded-2xl border border-[#DCE8E0] bg-white p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-[#111C15] flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
              <span>Add Official Government Source</span>
            </h3>
            <form onSubmit={handleAddSource} className="space-y-2.5">
              <input
                type="text"
                required
                value={srcName}
                onChange={(e) => setSrcName(e.target.value)}
                placeholder="Portal Name (e.g. National Portal of India)"
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-xs sm:text-sm"
              />
              <input
                type="url"
                required
                value={srcUrl}
                onChange={(e) => setSrcUrl(e.target.value)}
                placeholder="https://india.gov.in/"
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-xs sm:text-sm"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={srcCategory}
                  onChange={(e) => setSrcCategory(e.target.value)}
                  className="min-h-[40px] px-3 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-xs"
                >
                  <option value="schemes">Schemes</option>
                  <option value="agriculture">Agriculture</option>
                  <option value="weather">Weather</option>
                  <option value="markets">Mandi / Markets</option>
                  <option value="directory">Directory</option>
                </select>
                <select
                  value={srcAccess}
                  onChange={(e) => setSrcAccess(e.target.value)}
                  className="min-h-[40px] px-3 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] text-xs"
                >
                  <option value="web_portal_only">Web Portal Reference</option>
                  <option value="public_api">Public Live API</option>
                  <option value="key_required_api">Authenticated API (Pending Integration)</option>
                </select>
              </div>
              <button
                type="submit"
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
              >
                Add Source
              </button>
            </form>
          </section>

          {/* Unverified Submissions Review Queue */}
          <section className="rounded-2xl border border-[#DCE8E0] bg-white p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-[#111C15]">
              Unverified Public Submissions Queue (
              {overview.unverified_submissions.length})
            </h3>
            {overview.unverified_submissions.length === 0 ? (
              <p className="text-xs text-[#4A6353]">
                No pending unverified suggestions. Citizen inputs never modify official tables directly.
              </p>
            ) : (
              <div className="space-y-2.5">
                {overview.unverified_submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-3.5 rounded-xl bg-[#FAFDFB] border border-[#DCE8E0] flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 text-xs">
                      <p className="font-bold text-[#111C15]">
                        [{sub.kind.toUpperCase()}] {sub.payload?.title}
                      </p>
                      <p className="text-[#425B4B]">{sub.note}</p>
                      {sub.payload?.officialUrl && (
                        <p className="font-mono text-[#15803D]">
                          {sub.payload.officialUrl}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDismissUnverified(sub.id)}
                      className="min-h-[34px] px-3 py-1 rounded-lg border border-[#FECACA] text-xs font-semibold text-[#991B1B] cursor-pointer shrink-0"
                    >
                      Discard
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Scheme Management List */}
          <section className="rounded-2xl border border-[#DCE8E0] bg-white p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-[#111C15]">
              Manage Verified Schemes ({overview.schemes.length})
            </h3>
            <div className="max-h-96 overflow-y-auto divide-y divide-[#EEF4F0]">
              {overview.schemes.slice(0, 40).map((sch) => (
                <div
                  key={sch.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[#111C15] truncate">
                      {sch.name}
                      {sch.outdated ? " (Marked Outdated)" : ""}
                    </p>
                    <p className="text-[#4A6353] tabular-nums">
                      {sch.scope.toUpperCase()} · {sch.stateCode} · Verified{" "}
                      {sch.lastVerifiedDate}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleOutdated(sch)}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[#CBDCD1] hover:bg-[#F2F7F4] font-semibold text-[#2E4637] cursor-pointer"
                    >
                      {sch.outdated ? "Restore Active" : "Mark Outdated"}
                    </button>

                    {confirmDeleteId === sch.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDeleteScheme(sch.id)}
                          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#DC2626] text-white font-semibold cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[32px] px-2 py-1 rounded-lg border border-[#CBDCD1] text-[#2E4637] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(sch.id)}
                        aria-label={`Delete ${sch.name}`}
                        className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[#FECACA] text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Data Update & Failed API Logs */}
          <section className="rounded-2xl border border-[#DCE8E0] bg-white p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-[#111C15]">
              System Update & Failed API Logs ({overview.data_update_logs.length})
            </h3>
            <div className="max-h-64 overflow-y-auto divide-y divide-[#EEF4F0] text-xs">
              {overview.data_update_logs.map((log) => (
                <div
                  key={log.id}
                  className="py-2 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span
                      className={`font-semibold mr-2 ${
                        log.status === "ok"
                          ? "text-[#15803D]"
                          : "text-[#B45309]"
                      }`}
                    >
                      [{log.action} · {log.status}]
                    </span>
                    <span className="font-mono text-[#111C15] mr-2">
                      {log.target}
                    </span>
                    <span className="text-[#425B4B]">{log.message}</span>
                  </div>
                  <span className="font-mono text-[#4A6353] tabular-nums shrink-0">
                    {new Date(log.timestamp).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
