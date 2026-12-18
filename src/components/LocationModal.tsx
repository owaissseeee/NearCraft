"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MapPin, Navigation, Search, X } from "lucide-react";
import { useApp } from "./AppProvider";
import { NEIGHBORHOOD_PRESETS } from "@/lib/neighborhoods";

const RADIUS_PRESETS = [1, 2, 5, 10, 25];

interface SearchLocationResult {
  name: string;
  subtitle: string;
  latitude: number;
  longitude: number;
  source: string;
}

export function LocationModal() {
  const {
    location,
    setLocation,
    detectCurrentLocation,
    detectingLocation,
    locationModalOpen,
    setLocationModalOpen,
    showToast,
  } = useApp();

  const [selectedName, setSelectedName] = useState(location.neighborhood);
  const [coords, setCoords] = useState({
    latitude: location.latitude,
    longitude: location.longitude,
  });
  const [radiusKm, setRadiusKm] = useState(location.radiusKm);
  const [areaQuery, setAreaQuery] = useState("");
  const [areaResults, setAreaResults] = useState<SearchLocationResult[]>([]);
  const [searchingArea, setSearchingArea] = useState(false);

  useEffect(() => {
    if (locationModalOpen) {
      setSelectedName(location.neighborhood);
      setCoords({ latitude: location.latitude, longitude: location.longitude });
      setRadiusKm(location.radiusKm);
      setAreaQuery("");
    }
  }, [locationModalOpen, location]);

  useEffect(() => {
    if (!locationModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLocationModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [locationModalOpen, setLocationModalOpen]);

  useEffect(() => {
    if (!locationModalOpen) return;
    const q = areaQuery.trim();
    if (!q) {
      setAreaResults(
        NEIGHBORHOOD_PRESETS.map((p) => ({
          name: p.name,
          subtitle: p.city,
          latitude: p.latitude,
          longitude: p.longitude,
          source: "preset",
        }))
      );
      return;
    }

    const timer = setTimeout(async () => {
      setSearchingArea(true);
      try {
        const res = await fetch(`/api/geo/search?q=${encodeURIComponent(q)}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          setAreaResults(data.results ?? []);
        }
      } finally {
        setSearchingArea(false);
      }
    }, 260);

    return () => clearTimeout(timer);
  }, [areaQuery, locationModalOpen]);

  const handleUseCurrentLocation = async () => {
    const resolved = await detectCurrentLocation(false);
    if (resolved) {
      setSelectedName(resolved.neighborhood);
      setCoords({ latitude: resolved.latitude, longitude: resolved.longitude });
      setLocation({
        ...resolved,
        radiusKm,
      });
      setLocationModalOpen(false);
    }
  };

  const handleSave = () => {
    setLocation({
      neighborhood: selectedName,
      latitude: coords.latitude,
      longitude: coords.longitude,
      radiusKm,
    });
    setLocationModalOpen(false);
    showToast(`Location updated to ${selectedName} (${radiusKm} km)`, "success");
  };

  return (
    <AnimatePresence>
      {locationModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="location-modal-title"
          onClick={() => setLocationModalOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.2, ease: [0.23, 1, 0.32, 1] } }}
            exit={{ opacity: 0, scale: 0.97, y: 4, transition: { duration: 0.14, ease: [0.23, 1, 0.32, 1] } }}
            className="w-full max-w-xl rounded-xl border border-[#242429] bg-[#111114] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="location-modal-title"
                  className="font-serif-editorial text-2xl tracking-tight text-[#FAFAFA]"
                >
                  Neighborhood & Radius
                </h2>
                <p className="mt-1 text-sm text-[#A1A1AA]">
                  Detect your real location or search any area around Jamia Nagar, Okhla,
                  and Delhi.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLocationModalOpen(false)}
                aria-label="Close location modal"
                className="btn-tactile flex h-9 w-9 items-center justify-center rounded-lg border border-[#242429] bg-[#18181C] text-[#A1A1AA] hover:border-[#E5D3B3]/40 hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => void handleUseCurrentLocation()}
                disabled={detectingLocation}
                className="btn-tactile flex h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-[#E5D3B3]/40 bg-[#18181C] px-4 text-xs font-semibold text-[#E5D3B3] hover:border-[#E5D3B3]/70 disabled:opacity-60"
              >
                <Navigation className="h-4 w-4" aria-hidden="true" />
                {detectingLocation
                  ? "Detecting real location..."
                  : "Use My Current Location"}
              </button>

              <div className="flex items-center justify-center rounded-lg border border-[#242429] bg-[#18181C] px-3 py-2 text-xs text-[#A1A1AA]">
                <MapPin className="mr-1.5 h-3.5 w-3.5 text-[#E5D3B3]" aria-hidden="true" />
                <span className="max-w-[160px] truncate font-medium text-[#FAFAFA]">
                  {selectedName}
                </span>
              </div>
            </div>

            {/* Search any neighborhood / colony / city */}
            <div className="mt-4">
              <label
                htmlFor="location-search-input"
                className="block text-xs font-medium text-[#71717A]"
              >
                Search Any Area or Pick Near Jamia Nagar / Okhla Vihar
              </label>
              <div className="relative mt-1.5">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#71717A]"
                  aria-hidden="true"
                />
                <input
                  id="location-search-input"
                  type="search"
                  value={areaQuery}
                  onChange={(e) => setAreaQuery(e.target.value)}
                  placeholder="Type Jamia Nagar, Okhla Vihar, Batla House, Connaught Place..."
                  className="h-11 w-full rounded-lg border border-[#242429] bg-[#18181C] pr-3 pl-10 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#E5D3B3] focus:outline-none"
                />
              </div>

              <div className="mt-2.5 grid max-h-48 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
                {searchingArea ? (
                  <p className="col-span-full py-4 text-center text-xs text-[#A1A1AA]">
                    Searching neighborhoods...
                  </p>
                ) : areaResults.length === 0 ? (
                  <p className="col-span-full py-4 text-center text-xs text-[#A1A1AA]">
                    No matching areas found—try a broader locality or metro name.
                  </p>
                ) : (
                  areaResults.map((place, idx) => {
                    const active =
                      selectedName === place.name &&
                      Math.abs(coords.latitude - place.latitude) < 0.005;
                    return (
                      <button
                        key={`${place.name}-${idx}`}
                        type="button"
                        onClick={() => {
                          setSelectedName(place.name);
                          setCoords({
                            latitude: place.latitude,
                            longitude: place.longitude,
                          });
                        }}
                        className={`btn-tactile flex flex-col items-start rounded-lg border px-3 py-2 text-left ${
                          active
                            ? "border-[#E5D3B3] bg-[#E5D3B3] text-[#09090B]"
                            : "border-[#242429] bg-[#18181C] text-[#FAFAFA] hover:border-[#E5D3B3]/40"
                        }`}
                      >
                        <span className="flex w-full items-center gap-1.5 text-xs font-medium">
                          <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span className="truncate">{place.name}</span>
                        </span>
                        <span
                          className={`mt-0.5 w-full truncate text-[10px] ${
                            active ? "text-[#09090B]/70" : "text-[#71717A]"
                          }`}
                        >
                          {place.subtitle}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-[#242429] bg-[#18181C] p-4">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="modal-radius-slider"
                  className="text-xs font-medium text-[#FAFAFA]"
                >
                  Search Radius (0.5 km steps)
                </label>
                <span className="font-mono-num rounded border border-[#242429] bg-[#111114] px-2.5 py-0.5 text-xs font-semibold text-[#E5D3B3]">
                  {radiusKm.toFixed(1)} km
                </span>
              </div>
              <input
                id="modal-radius-slider"
                type="range"
                min={0.5}
                max={25}
                step={0.5}
                value={radiusKm}
                style={
                  {
                    "--range-pct": `${((radiusKm - 0.5) / 24.5) * 100}%`,
                  } as React.CSSProperties
                }
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="nearcraft-range mt-3 w-full"
              />
              <div className="mt-3 flex flex-wrap gap-1.5">
                {RADIUS_PRESETS.map((step) => (
                  <button
                    key={step}
                    type="button"
                    onClick={() => setRadiusKm(step)}
                    className={`btn-tactile font-mono-num rounded border px-2.5 py-1 text-xs font-medium ${
                      radiusKm === step
                        ? "border-[#E5D3B3] bg-[#E5D3B3] text-[#09090B]"
                        : "border-[#242429] bg-[#111114] text-[#A1A1AA] hover:border-[#E5D3B3]/40 hover:text-[#FAFAFA]"
                    }`}
                  >
                    {step} km
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setLocationModalOpen(false)}
                className="btn-tactile h-10 rounded-lg border border-[#242429] px-4 text-xs font-medium text-[#A1A1AA] hover:border-[#E5D3B3]/40 hover:text-[#FAFAFA]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="btn-tactile h-10 rounded-lg bg-[#E5D3B3] px-5 text-xs font-semibold text-[#09090B] hover:bg-[#FAFAFA]"
              >
                Apply Location
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
