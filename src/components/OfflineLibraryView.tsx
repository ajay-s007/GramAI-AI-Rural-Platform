import { ArrowUpRight, Trash2, Wifi, WifiOff } from "lucide-react";
import { useGram } from "../context/GramContext";

export function OfflineLibraryView() {
  const {
    isOnline,
    offlineLiteMode,
    setOfflineLiteMode,
    savedItems,
    removeOfflineItem,
    cachedWeather,
    cropReports,
    tr,
  } = useGram();

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#E2ECE5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#111C15]">
            {tr("offlineTitle")}
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-[#425B4B] max-w-2xl">
            {tr("offlineSubtitle")}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOfflineLiteMode(!offlineLiteMode)}
          className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            offlineLiteMode
              ? "bg-[#132A1E] border-[#132A1E] text-white"
              : "bg-white border-[#CBDCD1] text-[#111C15] hover:bg-[#F2F7F4]"
          }`}
          aria-pressed={offlineLiteMode}
        >
          {offlineLiteMode || !isOnline ? (
            <WifiOff className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Wifi className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
          )}
          <span>
            {offlineLiteMode ? tr("offlineModeOn") : tr("offlineModeLabel")}
          </span>
        </button>
      </div>

      {/* Connection Status Summary */}
      <div className="p-4 rounded-xl bg-white border border-[#DCE8E0] flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
        <span className="font-medium text-[#24382B]">
          {isOnline
            ? "Browser Connection: Online"
            : tr("offlineBrowserNotice")}
        </span>
        <span className="font-mono text-xs text-[#4A6353] tabular-nums">
          {tr("savedCountLabel")}: {savedItems.length} ·{" "}
          {tr("recentCropChecksLabel")}: {cropReports.length}
        </span>
      </div>

      {/* Cached Weather Snapshot */}
      {cachedWeather && (
        <div className="rounded-2xl border border-[#DCE8E0] bg-white p-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#111C15]">
              Cached Weather: {cachedWeather.placeName}
            </h3>
            <span className="text-xs font-mono text-[#4A6353] tabular-nums">
              {new Date(cachedWeather.fetchedAt).toLocaleString()}
            </span>
          </div>
          <p className="text-sm text-[#3F5647] font-mono tabular-nums">
            {cachedWeather.current.temperatureC}°C · Humidity{" "}
            {cachedWeather.current.humidityPct}% · Wind{" "}
            {cachedWeather.current.windKmh} km/h
          </p>
        </div>
      )}

      {/* Saved Items List */}
      {savedItems.length === 0 ? (
        <div className="rounded-2xl border border-[#DCE8E0] bg-white p-8 text-center text-sm sm:text-base text-[#425B4B]">
          {tr("offlineEmpty")}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {savedItems.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-[#DCE8E0] bg-white p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs text-[#4A6353]">
                  <span className="font-semibold text-[#15803D] capitalize">
                    {item.type.replace("-", " ")}
                  </span>
                  <span className="font-mono tabular-nums">
                    {new Date(item.savedAt).toLocaleDateString()}
                  </span>
                </div>
                <h3 className="font-display text-base font-bold text-[#111C15]">
                  {item.title}
                </h3>
                {item.subtitle && (
                  <p className="text-xs text-[#4A6353]">{item.subtitle}</p>
                )}
                <p className="text-xs sm:text-sm text-[#24382B] whitespace-pre-line leading-relaxed">
                  {item.body}
                </p>
              </div>

              <div className="pt-3 border-t border-[#E6EFE9] flex items-center justify-between gap-3">
                {item.url ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1"
                  >
                    <span>Official Source</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                ) : (
                  <span />
                )}

                <button
                  type="button"
                  onClick={() => removeOfflineItem(item.id)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#FCA5A5] text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{tr("removeSaved")}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
