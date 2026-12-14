import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Bookmark,
  CloudRain,
  Droplets,
  Loader2,
  MapPin,
  Sun,
  Thermometer,
  Wind,
} from "lucide-react";
import { useGram } from "../context/GramContext";
import { WeatherForecastData } from "../types";

function describeWmoWeatherCode(code: number): string {
  if (code === 0) return "Clear sky";
  if (code <= 3) return "Partly cloudy";
  if (code === 45 || code === 48) return "Fog / Mist";
  if (code >= 51 && code <= 57) return "Light drizzle";
  if (code >= 61 && code <= 67) return "Rain";
  if (code >= 71 && code <= 77) return "Snow / Frost";
  if (code >= 80 && code <= 82) return "Rain showers";
  if (code >= 95) return "Thunderstorm";
  return "Variable sky";
}

function buildAgriAdvisories(w: WeatherForecastData): Array<{
  level: "warn" | "info";
  title: string;
  detail: string;
}> {
  const alerts: Array<{ level: "warn" | "info"; title: string; detail: string }> = [];
  const nextRainMm = w.daily.slice(0, 2).reduce((acc, d) => acc + d.precipSumMm, 0);
  const maxTemp = Math.max(...w.daily.slice(0, 3).map((d) => d.tempMaxC), w.current.temperatureC);

  if (nextRainMm >= 20 || (w.daily[0]?.precipProbPct ?? 0) >= 65) {
    alerts.push({
      level: "warn",
      title: "Rainfall & Spraying Advisory",
      detail: `Forecast shows ${nextRainMm.toFixed(1)} mm rainfall over the next 48 hours. Postpone foliar pesticide/fertilizer spraying and clear field drainage channels.`,
    });
  }
  if (maxTemp >= 36) {
    alerts.push({
      level: "warn",
      title: "High Heat Stress Window",
      detail: `Daytime highs reach ${maxTemp.toFixed(1)}°C. Schedule irrigation early morning or late evening to minimize evaporation loss.`,
    });
  }
  if (w.current.humidityPct >= 80) {
    alerts.push({
      level: "info",
      title: "High Humidity Fungal Watch",
      detail: `Relative humidity is ${w.current.humidityPct}%. Inspect paddy, vegetables, and pulses closely for leaf blast, blight, or mildew.`,
    });
  }
  if (w.current.windKmh >= 22) {
    alerts.push({
      level: "warn",
      title: "High Wind Caution",
      detail: `Wind speed is ${w.current.windKmh} km/h. Avoid spray drift and inspect tall banana/sugarcane staking.`,
    });
  }
  if (alerts.length === 0) {
    alerts.push({
      level: "info",
      title: "Favorable Field Conditions",
      detail: "Current Open-Meteo metrics show moderate wind, temperature, and precipitation suitable for routine weeding, scouting, and scheduled irrigation.",
    });
  }
  return alerts;
}

export function WeatherAlertsView() {
  const {
    currentState,
    farmerProfile,
    tr,
    isOnline,
    offlineLiteMode,
    cachedWeather,
    setCachedWeather,
    saveOfflineItem,
    isSaved,
  } = useGram();

  const [placeInput, setPlaceInput] = useState(
    farmerProfile.cityOrVillage || currentState.capital
  );
  const [weather, setWeather] = useState<WeatherForecastData | null>(cachedWeather);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchWeather = useCallback(
    async (params: { lat?: number; lon?: number; place?: string }) => {
      if (!navigator.onLine || offlineLiteMode) {
        setError(tr("offlineBrowserNotice"));
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams();
        if (typeof params.lat === "number" && typeof params.lon === "number") {
          qs.set("lat", String(params.lat));
          qs.set("lon", String(params.lon));
        }
        if (params.place) {
          qs.set("place", params.place);
        }

        const res = await fetch(`/api/weather?${qs.toString()}`);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(
            typeof data?.error === "string"
              ? data.error
              : "Live weather service unavailable."
          );
          return;
        }
        setWeather(data);
        setCachedWeather(data);
      } catch {
        setError("Network error while fetching live Open-Meteo forecast.");
      } finally {
        setLoading(false);
      }
    },
    [offlineLiteMode, setCachedWeather, tr]
  );

  useEffect(() => {
    const city = farmerProfile.cityOrVillage || currentState.capital;
    const initialPlace = `${city}, ${currentState.name}`;
    setPlaceInput(city);
    if (isOnline && !offlineLiteMode) {
      void fetchWeather({
        lat:
          farmerProfile.stateCode === currentState.code &&
          city === currentState.capital
            ? currentState.coords.lat
            : undefined,
        lon:
          farmerProfile.stateCode === currentState.code &&
          city === currentState.capital
            ? currentState.coords.lng
            : undefined,
        place: initialPlace,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentState.code]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!placeInput.trim()) return;
    void fetchWeather({ place: `${placeInput.trim()}, ${currentState.name}` });
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setError("GPS geolocation is not supported in this browser.");
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void fetchWeather({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          place: "My GPS Location",
        });
      },
      () => {
        setLoading(false);
        setError("Location permission denied. Enter your city, town, or village manually.");
      }
    );
  };

  const advisories = weather ? buildAgriAdvisories(weather) : [];
  const snapshotId = weather ? `weather-${weather.placeName}` : "weather-snap";

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#E2ECE5]">
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#111C15]">
          {tr("weatherTitle")}
        </h2>
        <p className="mt-1.5 text-sm sm:text-base text-[#425B4B] max-w-3xl">
          {tr("weatherSubtitle")}
        </p>
      </div>

      {/* Location Search & GPS */}
      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
      >
        <label htmlFor="weather-place-input" className="sr-only">
          {tr("weatherSearchPlaceholder")}
        </label>
        <input
          id="weather-place-input"
          type="text"
          value={placeInput}
          onChange={(e) => setPlaceInput(e.target.value)}
          placeholder={tr("weatherSearchPlaceholder")}
          className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-white border border-[#CBDCD1] focus:border-[#15803D] focus:outline-none text-sm text-[#111C15]"
        />
        <button
          type="submit"
          disabled={loading || !placeInput.trim()}
          className="min-h-[44px] px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:bg-[#9CC3AA] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>{tr("weatherCheckButton")}</span>
            </span>
          ) : (
            tr("weatherCheckButton")
          )}
        </button>
        <button
          type="button"
          onClick={handleUseGps}
          disabled={loading}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-[#F2F7F4] border border-[#CBDCD1] text-sm font-semibold text-[#15803D] inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <MapPin className="w-4 h-4" aria-hidden="true" />
          <span>{tr("weatherUseLocation")}</span>
        </button>
      </form>

      {error && (
        <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B] flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {weather && (
        <div className="space-y-6">
          {/* Current Weather Overview */}
          <div className="rounded-2xl border border-[#DCE8E0] bg-white p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E6EFE9]">
              <div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#111C15]">
                  {weather.placeName}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#4A6353] tabular-nums">
                  <span>{describeWmoWeatherCode(weather.current.weatherCode)}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {tr("weatherUpdatedLabel")}:{" "}
                    {new Date(weather.fetchedAt).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={weather.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#F2F7F4] border border-[#D4E2D8] text-xs font-semibold text-[#15803D] inline-flex items-center gap-1"
                >
                  <span>{weather.sourceName}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <a
                  href="https://mausam.imd.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#F2F7F4] border border-[#D4E2D8] text-xs font-semibold text-[#15803D] inline-flex items-center gap-1"
                >
                  <span>IMD Mausam</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() =>
                    saveOfflineItem({
                      id: snapshotId,
                      type: "weather",
                      title: `Weather: ${weather.placeName}`,
                      subtitle: `Updated ${new Date(weather.fetchedAt).toLocaleString()}`,
                      body: `Temp: ${weather.current.temperatureC}°C | Humidity: ${weather.current.humidityPct}% | Wind: ${weather.current.windKmh} km/h\n${advisories
                        .map((a) => `• ${a.title}: ${a.detail}`)
                        .join("\n")}`,
                      url: weather.sourceUrl,
                    })
                  }
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#CBDCD1] text-xs font-semibold text-[#111C15] hover:bg-[#F2F7F4] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Bookmark className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                  <span>
                    {isSaved(snapshotId) ? tr("savedOffline") : tr("weatherSaveSnapshot")}
                  </span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-[#F5F9F6] border border-[#E2ECE5]">
                <div className="flex items-center gap-2 text-xs text-[#4A6353]">
                  <Thermometer className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                  <span>Temperature</span>
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-[#111C15] tabular-nums">
                  {weather.current.temperatureC}°C
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#F5F9F6] border border-[#E2ECE5]">
                <div className="flex items-center gap-2 text-xs text-[#4A6353]">
                  <Droplets className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                  <span>Humidity</span>
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-[#111C15] tabular-nums">
                  {weather.current.humidityPct}%
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#F5F9F6] border border-[#E2ECE5]">
                <div className="flex items-center gap-2 text-xs text-[#4A6353]">
                  <CloudRain className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                  <span>Precipitation</span>
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-[#111C15] tabular-nums">
                  {weather.current.precipitationMm} mm
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#F5F9F6] border border-[#E2ECE5]">
                <div className="flex items-center gap-2 text-xs text-[#4A6353]">
                  <Wind className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                  <span>Wind Speed</span>
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-[#111C15] tabular-nums">
                  {weather.current.windKmh} km/h
                </p>
              </div>
            </div>
          </div>

          {/* Agricultural Field Advisories */}
          <div className="rounded-2xl border border-[#DCE8E0] bg-white p-5 sm:p-6 space-y-3">
            <h3 className="font-display text-base sm:text-lg font-bold text-[#111C15]">
              {tr("weatherAlertsHeading")}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {advisories.map((alert, i) => (
                <div
                  key={i}
                  className={`p-4 rounded-xl border ${
                    alert.level === "warn"
                      ? "bg-[#FEF9E7] border-[#F5E0A3] text-[#78530A]"
                      : "bg-[#F5F9F6] border-[#DCE8E0] text-[#111C15]"
                  }`}
                >
                  <p className="text-sm font-bold flex items-center gap-2">
                    <Sun className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{alert.title}</span>
                  </p>
                  <p className="mt-1 text-xs sm:text-sm leading-relaxed">
                    {alert.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 7-Day Forecast Table */}
          <div className="rounded-2xl border border-[#DCE8E0] bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E6EFE9]">
              <h3 className="font-display text-base sm:text-lg font-bold text-[#111C15]">
                {tr("weatherForecastHeading")}
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E6EFE9] bg-[#FAFDFB] text-xs text-[#4A6353]">
                    <th className="py-3 px-4 font-semibold">Date</th>
                    <th className="py-3 px-4 font-semibold">Condition</th>
                    <th className="py-3 px-4 font-semibold text-right">Min / Max</th>
                    <th className="py-3 px-4 font-semibold text-right">Rain Prob</th>
                    <th className="py-3 px-4 font-semibold text-right">Rain Sum</th>
                  </tr>
                </thead>
                <tbody>
                  {weather.daily.map((day) => (
                    <tr
                      key={day.date}
                      className="border-b border-[#F0F5F2] last:border-b-0 hover:bg-[#FAFDFB]"
                    >
                      <td className="py-3 px-4 font-mono text-xs sm:text-sm tabular-nums text-[#111C15]">
                        {day.date}
                      </td>
                      <td className="py-3 px-4 text-xs sm:text-sm text-[#3F5647]">
                        {describeWmoWeatherCode(day.weatherCode)}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs sm:text-sm text-right tabular-nums text-[#111C15]">
                        {day.tempMinC}° / {day.tempMaxC}°C
                      </td>
                      <td className="py-3 px-4 font-mono text-xs sm:text-sm text-right tabular-nums text-[#15803D]">
                        {day.precipProbPct}%
                      </td>
                      <td className="py-3 px-4 font-mono text-xs sm:text-sm text-right tabular-nums text-[#3F5647]">
                        {day.precipSumMm} mm
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
