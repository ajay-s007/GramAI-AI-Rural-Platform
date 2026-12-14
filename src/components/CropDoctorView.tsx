import { ChangeEvent, FormEvent, useRef, useState } from "react";
import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  Camera,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  Sprout,
  Upload,
} from "lucide-react";
import { useGram } from "../context/GramContext";
import { CropDiagnosisReport } from "../types";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function CropDoctorView() {
  const {
    currentState,
    currentLanguage,
    languageCode,
    tr,
    offlineLiteMode,
    isOnline,
    cropReports,
    addCropReport,
    saveOfflineItem,
    isSaved,
  } = useGram();

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>("image/jpeg");
  const [cropName, setCropName] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<CropDiagnosisReport | null>(
    cropReports[0] ?? null
  );

  const inFlightRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (JPG, PNG, or WebP).");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Image size exceeds 5 MB. Please select a smaller or compressed photo.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const parts = dataUrl.split(",");
      if (parts.length === 2) {
        setImagePreview(dataUrl);
        setImageBase64(parts[1]);
        setImageMimeType(file.type || "image/jpeg");
      }
    };
    reader.onerror = () => {
      setError("Unable to read the selected image file.");
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async (e: FormEvent) => {
    e.preventDefault();
    if (!imageBase64 || inFlightRef.current || loading) return;

    if (!isOnline || offlineLiteMode) {
      setError(tr("offlineBrowserNotice"));
      return;
    }

    inFlightRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/crop-doctor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64,
          mimeType: imageMimeType,
          cropName: cropName.trim(),
          symptoms: symptoms.trim(),
          stateName: currentState.name,
          languageCode,
          languageName: `${currentLanguage.englishName} (${currentLanguage.nativeName})`,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.diagnosis) {
        setError(
          typeof data?.error === "string"
            ? data.error
            : "Unable to analyze the crop image right now. Please try again."
        );
        return;
      }

      const report: CropDiagnosisReport = {
        id: `crop-${Date.now()}`,
        ...data.diagnosis,
        languageName: currentLanguage.nativeName,
        createdAt: new Date().toISOString(),
        imagePreview: imagePreview ?? undefined,
      };
      setActiveReport(report);
      addCropReport(report);
    } catch {
      setError("Network error while contacting AI Crop Doctor. Please retry.");
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  };

  const handleSaveReport = (report: CropDiagnosisReport) => {
    saveOfflineItem({
      id: report.id,
      type: "crop-doctor",
      title: `${report.cropName} — ${report.conditionTitle}`,
      subtitle: `${report.languageName} · ${new Date(report.createdAt).toLocaleString()}`,
      body: [
        report.observations,
        "",
        ...report.immediateActions.map((a) => `• ${a}`),
        ...report.organicAndIpm.map((a) => `• ${a}`),
      ].join("\n"),
      url: "https://agritech.tnau.ac.in/",
    });
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#E2ECE5]">
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#111C15]">
          {tr("cropDoctorTitle")}
        </h2>
        <p className="mt-1.5 text-sm sm:text-base text-[#425B4B] max-w-3xl">
          {tr("cropDoctorSubtitle")}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload & Symptom Form */}
        <form
          onSubmit={handleAnalyze}
          className="lg:col-span-5 rounded-2xl border border-[#DCE8E0] bg-white p-5 sm:p-6 space-y-4"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="sr-only"
            id="crop-photo-input"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[168px] rounded-xl border border-dashed border-[#A6C8B2] bg-[#F5F9F6] hover:bg-[#ECF5EF] transition-colors flex flex-col items-center justify-center p-4 text-center cursor-pointer overflow-hidden"
          >
            {imagePreview ? (
              <img
                src={imagePreview}
                alt="Selected crop sample"
                className="max-h-56 w-auto rounded-lg object-contain"
              />
            ) : (
              <>
                <div className="w-12 h-12 rounded-xl bg-white border border-[#CBE0D2] flex items-center justify-center mb-3">
                  <Camera className="w-6 h-6 text-[#15803D]" aria-hidden="true" />
                </div>
                <p className="text-sm font-semibold text-[#111C15]">
                  {tr("cropUploadLabel")}
                </p>
                <p className="mt-1 text-xs text-[#4A6353]">
                  {tr("cropUploadHint")}
                </p>
              </>
            )}
          </button>

          {imagePreview && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#CBDCD1] text-xs font-semibold text-[#2E4637] hover:bg-[#F2F7F4] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{tr("cropUploadLabel")}</span>
            </button>
          )}

          <div>
            <label
              htmlFor="crop-name-input"
              className="block text-xs font-semibold text-[#2E4637] mb-1.5"
            >
              {tr("cropNameInputLabel")}
            </label>
            <input
              id="crop-name-input"
              type="text"
              value={cropName}
              onChange={(e) => setCropName(e.target.value)}
              placeholder={tr("cropNamePlaceholder")}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] focus:border-[#15803D] focus:outline-none text-sm text-[#111C15]"
            />
          </div>

          <div>
            <label
              htmlFor="crop-symptoms-input"
              className="block text-xs font-semibold text-[#2E4637] mb-1.5"
            >
              {tr("cropSymptomsLabel")}
            </label>
            <textarea
              id="crop-symptoms-input"
              rows={2}
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder={tr("cropSymptomsPlaceholder")}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAFDFB] border border-[#CBDCD1] focus:border-[#15803D] focus:outline-none text-sm text-[#111C15] resize-none"
            />
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs sm:text-sm text-[#991B1B] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={!imageBase64 || loading}
            className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:bg-[#9CC3AA] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>{tr("analyzingCrop")}</span>
              </>
            ) : (
              <>
                <Sprout className="w-4 h-4" aria-hidden="true" />
                <span>{tr("analyzeCropButton")}</span>
              </>
            )}
          </button>
        </form>

        {/* Diagnosis Result Panel */}
        <div className="lg:col-span-7 space-y-5">
          {!activeReport ? (
            <div className="rounded-2xl border border-[#DCE8E0] bg-white p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#ECF7F0] border border-[#CBE0D2] flex items-center justify-center mx-auto">
                <Sprout className="w-6 h-6 text-[#15803D]" aria-hidden="true" />
              </div>
              <p className="text-sm sm:text-base text-[#425B4B] max-w-md mx-auto">
                {tr("cropEmptyState")}
              </p>
            </div>
          ) : (
            <article className="rounded-2xl border border-[#DCE8E0] bg-white p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E6EFE9]">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#4A6353]">
                    <span className="font-semibold text-[#15803D]">
                      {activeReport.cropName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">
                      Severity: {activeReport.severity}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {new Date(activeReport.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-lg sm:text-xl font-bold text-[#111C15]">
                    {activeReport.conditionTitle}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => handleSaveReport(activeReport)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#CBDCD1] bg-[#FAFDFB] hover:bg-[#EEF6F0] text-xs font-semibold text-[#15803D] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {isSaved(activeReport.id) ? (
                    <>
                      <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                      <span>{tr("savedOffline")}</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-4 h-4" aria-hidden="true" />
                      <span>{tr("cropSaveReport")}</span>
                    </>
                  )}
                </button>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-[#14532D] mb-1.5">
                  {tr("cropObservations")}
                </h4>
                <p className="text-sm text-[#24382B] leading-relaxed">
                  {activeReport.observations}
                </p>
              </div>

              {activeReport.immediateActions.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-[#14532D] mb-2">
                    {tr("cropImmediateActions")}
                  </h4>
                  <ul className="space-y-1.5">
                    {activeReport.immediateActions.map((step, i) => (
                      <li
                        key={i}
                        className="text-sm text-[#24382B] flex items-start gap-2"
                      >
                        <CheckCircle2
                          className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activeReport.organicAndIpm.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-[#14532D] mb-2">
                    {tr("cropOrganicIpm")}
                  </h4>
                  <ul className="space-y-1.5 list-disc pl-5 text-sm text-[#24382B]">
                    {activeReport.organicAndIpm.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                </div>
              )}

              {activeReport.preventiveSteps.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-[#14532D] mb-2">
                    {tr("cropPreventiveSteps")}
                  </h4>
                  <ul className="space-y-1.5 list-disc pl-5 text-sm text-[#24382B]">
                    {activeReport.preventiveSteps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-[#FEF9E7] border border-[#F5E0A3] text-xs sm:text-sm text-[#78530A] flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{activeReport.cautionNote}</span>
              </div>
            </article>
          )}

          {cropReports.length > 1 && (
            <div className="rounded-2xl border border-[#DCE8E0] bg-white p-4 sm:p-5 space-y-3">
              <p className="text-xs font-semibold text-[#4A6353]">
                {tr("recentCropChecksLabel")}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {cropReports.slice(0, 4).map((rep) => (
                  <button
                    key={rep.id}
                    type="button"
                    onClick={() => setActiveReport(rep)}
                    className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      activeReport?.id === rep.id
                        ? "border-[#15803D] bg-[#F2F9F4]"
                        : "border-[#E2ECE5] hover:bg-[#FAFDFB]"
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#111C15] truncate">
                      {rep.cropName} — {rep.conditionTitle}
                    </p>
                    <p className="text-[11px] text-[#4A6353] tabular-nums mt-0.5">
                      {new Date(rep.createdAt).toLocaleDateString()}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
