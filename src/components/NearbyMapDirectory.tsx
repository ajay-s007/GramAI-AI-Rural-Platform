import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  AlertCircle,
  ArrowUpRight,
  Compass,
  Loader2,
  MapPin,
} from "lucide-react";
import { useGram } from "../context/GramContext";
import { NearbyServicePlace } from "../types";

export function NearbyMapDirectory({
  initialCategory = "all",
}: {
  initialCategory?: string;
} = {}) {
  const { currentState, farmerProfile, tr, isOnline, offlineLiteMode } =
    useGram();

  const [placeQuery, setPlaceQuery] = useState(
    farmerProfile.cityOrVillage || currentState.capital
  );
  const [category, setCategory] = useState<string>(initialCategory);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [places, setPlaces] = useState<NearbyServicePlace[]>([]);
  const [center, setCenter] = useState<{ lat: number; lon: number }>({
    lat: currentState.coords.lat,
    lon: currentState.coords.lng,
  });
  const [placeLabel, setPlaceLabel] = useState<string>(
    `${currentState.capital}, ${currentState.name}`
  );
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [center.lat, center.lon],
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 18,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update map center & markers when places change
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    map.setView([center.lat, center.lon], 13);

    // Center marker
    L.circleMarker([center.lat, center.lon], {
      radius: 8,
      color: "#14532D",
      fillColor: "#15803D",
      fillOpacity: 0.9,
      weight: 2,
    })
      .bindPopup(`<strong>${placeLabel}</strong>`)
      .addTo(layer);

    places.forEach((p) => {
      const isSelected = p.id === selectedId;
      const marker = L.circleMarker([p.lat, p.lon], {
        radius: isSelected ? 9 : 7,
        color: isSelected ? "#111C15" : "#15803D",
        fillColor: isSelected ? "#D97706" : "#22C55E",
        fillOpacity: 0.9,
        weight: 2,
      });
      marker.bindPopup(
        `<div style="min-width:160px"><strong>${p.name}</strong><br/><span style="font-size:11px;color:#475569">${p.category} · ${p.distanceKm} km</span></div>`
      );
      marker.on("click", () => setSelectedId(p.id));
      marker.addTo(layer);
    });
  }, [center, places, placeLabel, selectedId]);

  const fetchNearby = useCallback(
    async (opts: { place?: string; lat?: number; lon?: number; cat: string }) => {
      if (!navigator.onLine || offlineLiteMode) {
        setError(tr("offlineBrowserNotice"));
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams({ category: opts.cat });
        if (typeof opts.lat === "number" && typeof opts.lon === "number") {
          qs.set("lat", String(opts.lat));
          qs.set("lon", String(opts.lon));
        }
        if (opts.place) {
          qs.set("place", opts.place);
        }

        const res = await fetch(`/api/nearby-services?${qs.toString()}`);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(
            typeof data?.error === "string"
              ? data.error
              : "Could not load nearby map services."
          );
          return;
        }
        setCenter(data.center);
        setPlaceLabel(data.placeLabel);
        setPlaces(Array.isArray(data.places) ? data.places : []);
        setFetchedAt(data.fetchedAt || new Date().toISOString());
      } catch {
        setError("Network error while fetching OpenStreetMap rural services.");
      } finally {
        setLoading(false);
      }
    },
    [offlineLiteMode, tr]
  );

  useEffect(() => {
    const defaultTown = farmerProfile.cityOrVillage || currentState.capital;
    setPlaceQuery(defaultTown);
    if (isOnline && !offlineLiteMode) {
      void fetchNearby({
        lat:
          farmerProfile.stateCode === currentState.code &&
          defaultTown === currentState.capital
            ? currentState.coords.lat
            : undefined,
        lon:
          farmerProfile.stateCode === currentState.code &&
          defaultTown === currentState.capital
            ? currentState.coords.lng
            : undefined,
        place: `${defaultTown}, ${currentState.name}`,
        cat: category,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentState.code]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!placeQuery.trim()) return;
    void fetchNearby({
      place: `${placeQuery.trim()}, ${currentState.name}`,
      cat: category,
    });
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setError("GPS geolocation is not supported in this browser.");
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void fetchNearby({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          place: "My Current Location",
          cat: category,
        });
      },
      () => {
        setLoading(false);
        setError("Location permission denied. Search by city, town, or village instead.");
      }
    );
  };

  const categories = [
    { id: "all", label: tr("nearbyCategoryAll") },
    { id: "hospital", label: tr("nearbyHospital") },
    { id: "bank", label: tr("nearbyBank") },
    { id: "post", label: tr("nearbyPost") },
    { id: "market", label: tr("nearbyMarket") },
    { id: "school", label: tr("nearbySchool") },
  ];

  return (
    <section className="rounded-2xl border border-[#CBE0D2] dark:border-[#243749] bg-white dark:bg-[#0E1824] p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg sm:text-xl font-bold text-[#111C15] dark:text-white">
            {tr("nearbyTitle")}
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-[#425B4B] dark:text-[#94A3B8]">
            {tr("nearbySubtitle")}
          </p>
        </div>
        {fetchedAt && (
          <a
            href="https://www.openstreetmap.org/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-[#15803D] dark:text-[#34D399] hover:underline inline-flex items-center gap-1 tabular-nums"
          >
            <span>OpenStreetMap · {new Date(fetchedAt).toLocaleTimeString()}</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
      >
        <input
          type="text"
          value={placeQuery}
          onChange={(e) => setPlaceQuery(e.target.value)}
          placeholder={tr("nearbySearchPlaceholder")}
          className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FAFDFB] dark:bg-[#13202E] border border-[#CBDCD1] dark:border-[#243749] focus:border-[#15803D] focus:outline-none text-sm text-[#111C15] dark:text-white"
        />
        <button
          type="submit"
          disabled={loading || !placeQuery.trim()}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:bg-[#9CC3AA] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? (
            <span className="inline-flex items-center gap-1.5">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>{tr("nearbyFindBtn")}</span>
            </span>
          ) : (
            tr("nearbyFindBtn")
          )}
        </button>
        <button
          type="button"
          onClick={handleUseGps}
          disabled={loading}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-[#CBDCD1] dark:border-[#243749] bg-white dark:bg-[#13202E] hover:bg-[#F2F7F4] dark:hover:bg-[#192D3E] text-sm font-semibold text-[#15803D] dark:text-[#34D399] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <MapPin className="w-4 h-4" aria-hidden="true" />
          <span>{tr("weatherUseLocation")}</span>
        </button>
      </form>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              setCategory(c.id);
              void fetchNearby({
                lat: center.lat,
                lon: center.lon,
                place: placeLabel,
                cat: c.id,
              });
            }}
            className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              category === c.id
                ? "bg-[#15803D] border-[#15803D] text-white"
                : "bg-[#FAFDFB] dark:bg-[#13202E] border-[#DCE8E0] dark:border-[#243749] text-[#3F5647] dark:text-[#CBD5E1] hover:bg-[#EFF6F1] dark:hover:bg-[#192D3E]"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-[#FEF2F2] dark:bg-[#2F1519] border border-[#FECACA] dark:border-[#7F1D1D] text-xs sm:text-sm text-[#991B1B] dark:text-[#FCA5A5] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Interactive Leaflet Map Container with explicit height */}
        <div className="lg:col-span-7">
          <div
            ref={mapContainerRef}
            className="w-full h-[300px] sm:h-[360px] rounded-xl border border-[#DCE8E0] dark:border-[#243749] overflow-hidden z-10"
          />
        </div>

        {/* Verified Places List */}
        <div className="lg:col-span-5 max-h-[360px] overflow-y-auto space-y-2.5 pr-1">
          {places.length === 0 ? (
            <div className="p-6 rounded-xl border border-[#E2ECE5] dark:border-[#243749] bg-[#FAFDFB] dark:bg-[#13202E] text-center text-xs sm:text-sm text-[#4A6353] dark:text-[#94A3B8]">
              {loading ? "Loading OpenStreetMap locations..." : tr("nearbyEmpty")}
            </div>
          ) : (
            places.map((p) => (
              <div
                key={p.id}
                onClick={() => {
                  setSelectedId(p.id);
                  mapInstanceRef.current?.setView([p.lat, p.lon], 15);
                }}
                className={`p-3.5 rounded-xl border transition-colors cursor-pointer ${
                  selectedId === p.id
                    ? "border-[#15803D] bg-[#F2F9F4] dark:bg-[#102B1D]"
                    : "border-[#E2ECE5] dark:border-[#243749] bg-[#FAFDFB] dark:bg-[#13202E] hover:bg-white dark:hover:bg-[#18293A]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-[#111C15] dark:text-white leading-snug">
                    {p.name}
                  </p>
                  <span className="font-mono text-xs font-semibold text-[#15803D] dark:text-[#34D399] tabular-nums shrink-0">
                    {p.distanceKm} km
                  </span>
                </div>
                <p className="text-[11px] font-medium text-[#4A6353] dark:text-[#94A3B8] capitalize mt-0.5">
                  {p.category}
                </p>
                <p className="text-xs text-[#3F5647] dark:text-[#CBD5E1] line-clamp-2 mt-1">
                  {p.displayAddress}
                </p>
                <a
                  href={p.osmUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] dark:text-[#34D399] hover:underline"
                >
                  <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{tr("nearbyDirections")}</span>
                </a>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
