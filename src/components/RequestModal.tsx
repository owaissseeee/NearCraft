"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Navigation, X } from "lucide-react";
import { useApp } from "./AppProvider";
import { AppSelect } from "./AppSelect";
import { SERVICE_CATEGORIES } from "@/lib/categories";
import { NEIGHBORHOOD_PRESETS } from "@/lib/neighborhoods";

export function RequestModal({
  open,
  onClose,
  onCreated,
  defaultCategory = "Music & Lessons",
}: {
  open: boolean;
  onClose: () => void;
  onCreated?: () => void;
  defaultCategory?: string;
}) {
  const {
    user,
    location,
    detectCurrentLocation,
    detectingLocation,
    setAuthModalOpen,
    showToast,
  } = useApp();

  const [category, setCategory] = useState(
    SERVICE_CATEGORIES.includes(defaultCategory as (typeof SERVICE_CATEGORIES)[number])
      ? defaultCategory
      : SERVICE_CATEGORIES[0]
  );
  const [customCategory, setCustomCategory] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [budgetMax, setBudgetMax] = useState(600);
  const [neighborhood, setNeighborhood] = useState(location.neighborhood);
  const [customNeighborhood, setCustomNeighborhood] = useState("");
  const [coords, setCoords] = useState({
    latitude: location.latitude,
    longitude: location.longitude,
  });
  const [radiusKm, setRadiusKm] = useState(location.radiusKm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setError("");
      const inPreset = NEIGHBORHOOD_PRESETS.some(
        (n) => n.name === location.neighborhood
      );
      setNeighborhood(inPreset ? location.neighborhood : "__OTHER__");
      setCustomNeighborhood(inPreset ? "" : location.neighborhood);
      setCoords({ latitude: location.latitude, longitude: location.longitude });
      setRadiusKm(location.radiusKm);
      if (
        SERVICE_CATEGORIES.includes(defaultCategory as (typeof SERVICE_CATEGORIES)[number])
      ) {
        setCategory(defaultCategory);
        setCustomCategory("");
      } else if (defaultCategory && defaultCategory !== "All") {
        setCategory("Other");
        setCustomCategory(defaultCategory);
      }
    }
  }, [open, location, defaultCategory]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const handleUseDetectedLocation = async () => {
    const resolved = await detectCurrentLocation(false);
    if (resolved) {
      const inPreset = NEIGHBORHOOD_PRESETS.some(
        (n) => n.name === resolved.neighborhood
      );
      setNeighborhood(inPreset ? resolved.neighborhood : "__OTHER__");
      setCustomNeighborhood(inPreset ? "" : resolved.neighborhood);
      setCoords({ latitude: resolved.latitude, longitude: resolved.longitude });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onClose();
      setAuthModalOpen(true);
      return;
    }

    const finalCategory =
      category === "Other" ? customCategory.trim() || "Other" : category;
    const finalNeighborhood =
      neighborhood === "__OTHER__"
        ? customNeighborhood.trim() || location.neighborhood
        : neighborhood;

    setError("");
    setSubmitting(true);
    try {
      const preset = NEIGHBORHOOD_PRESETS.find((n) => n.name === finalNeighborhood);
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: finalCategory,
          title,
          description,
          budgetMax: Number(budgetMax),
          neighborhood: finalNeighborhood,
          latitude: preset?.latitude ?? coords.latitude,
          longitude: preset?.longitude ?? coords.longitude,
          radiusKm: Number(radiusKm),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not post request");
        setSubmitting(false);
        return;
      }
      setTitle("");
      setDescription("");
      setCustomCategory("");
      showToast("Local request posted to nearby hobbyists", "success");
      onCreated?.();
      onClose();
    } catch {
      setError("Network error while posting request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="request-modal-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 4 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="w-full max-w-lg rounded-xl border border-[#242429] bg-[#111114] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="request-modal-title"
                  className="font-serif-editorial text-2xl tracking-tight text-[#FAFAFA]"
                >
                  Post a Neighborhood Request
                </h2>
                <p className="mt-1 text-sm text-[#A1A1AA]">
                  Nearby hobbyists can respond directly in chat.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close request modal"
                className="btn-tactile flex h-9 w-9 items-center justify-center rounded-lg border border-[#242429] bg-[#18181C] text-[#A1A1AA] hover:border-[#E5D3B3]/40 hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="req-category"
                    className="block text-xs font-medium text-[#A1A1AA]"
                  >
                    Category
                  </label>
                  <div className="mt-1">
                    <AppSelect
                      id="req-category"
                      ariaLabel="Category"
                      value={category}
                      onChange={setCategory}
                      options={SERVICE_CATEGORIES.map((c) => ({ value: c, label: c }))}
                      className="h-11"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="req-budget"
                    className="block text-xs font-medium text-[#A1A1AA]"
                  >
                    Max Budget (₹)
                  </label>
                  <input
                    id="req-budget"
                    type="number"
                    min={50}
                    max={50000}
                    required
                    value={budgetMax}
                    onChange={(e) => setBudgetMax(Number(e.target.value))}
                    className="font-mono-num mt-1 h-11 w-full rounded-lg border border-[#242429] bg-[#18181C] px-3 text-sm text-[#FAFAFA] focus:border-[#E5D3B3] focus:outline-none"
                  />
                </div>
              </div>

              {category === "Other" && (
                <div>
                  <label
                    htmlFor="req-custom-cat"
                    className="block text-xs font-medium text-[#E5D3B3]"
                  >
                    Custom Category Name
                  </label>
                  <input
                    id="req-custom-cat"
                    type="text"
                    required
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="e.g. Arabic Calligraphy, AC Servicing, Bike Detailing..."
                    className="mt-1 h-11 w-full rounded-lg border border-[#E5D3B3]/35 bg-[#18181C] px-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#E5D3B3] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="req-title"
                  className="block text-xs font-medium text-[#A1A1AA]"
                >
                  What do you need help with?
                </label>
                <input
                  id="req-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Looking for a beginner violin coach on Sunday mornings"
                  className="mt-1 h-11 w-full rounded-lg border border-[#242429] bg-[#18181C] px-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#E5D3B3] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="req-desc"
                  className="block text-xs font-medium text-[#A1A1AA]"
                >
                  Details & Preferred Timing
                </label>
                <textarea
                  id="req-desc"
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Share where you can meet, your experience level, or schedule preferences..."
                  className="mt-1 w-full rounded-lg border border-[#242429] bg-[#18181C] p-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#E5D3B3] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="req-hood"
                      className="block text-xs font-medium text-[#A1A1AA]"
                    >
                      Neighborhood
                    </label>
                    <button
                      type="button"
                      disabled={detectingLocation}
                      onClick={() => void handleUseDetectedLocation()}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#E5D3B3] hover:underline"
                    >
                      <Navigation className="h-3 w-3" aria-hidden="true" />
                      {detectingLocation ? "Detecting..." : "Use My Location"}
                    </button>
                  </div>
                  <div className="mt-1">
                    <AppSelect
                      id="req-hood"
                      ariaLabel="Neighborhood"
                      value={neighborhood}
                      onChange={(val) => {
                        setNeighborhood(val);
                        const preset = NEIGHBORHOOD_PRESETS.find((n) => n.name === val);
                        if (preset) {
                          setCoords({
                            latitude: preset.latitude,
                            longitude: preset.longitude,
                          });
                        }
                      }}
                      options={[
                        ...NEIGHBORHOOD_PRESETS.map((n) => ({
                          value: n.name,
                          label: n.name,
                        })),
                        { value: "__OTHER__", label: "Other / Custom Area" },
                      ]}
                      className="h-11"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="req-radius"
                    className="block text-xs font-medium text-[#A1A1AA]"
                  >
                    Search Radius ({radiusKm} km)
                  </label>
                  <input
                    id="req-radius"
                    type="range"
                    min={1}
                    max={25}
                    step={0.5}
                    value={radiusKm}
                    style={
                      {
                        "--range-pct": `${((radiusKm - 1) / 24) * 100}%`,
                      } as React.CSSProperties
                    }
                    onChange={(e) => setRadiusKm(Number(e.target.value))}
                    className="nearcraft-range mt-4 w-full"
                  />
                </div>
              </div>

              {neighborhood === "__OTHER__" && (
                <div>
                  <label
                    htmlFor="req-custom-hood"
                    className="block text-xs font-medium text-[#E5D3B3]"
                  >
                    Enter Custom Locality / Landmark
                  </label>
                  <input
                    id="req-custom-hood"
                    type="text"
                    required
                    value={customNeighborhood}
                    onChange={(e) => setCustomNeighborhood(e.target.value)}
                    placeholder="e.g. Jamia Millia Gate 7, Kalindi Kunj, Jasola..."
                    className="mt-1 h-11 w-full rounded-lg border border-[#E5D3B3]/35 bg-[#18181C] px-3 text-sm text-[#FAFAFA] focus:border-[#E5D3B3] focus:outline-none"
                  />
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-500/30 bg-red-950/40 px-3 py-2 text-xs font-medium text-red-200"
                >
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-tactile h-10 rounded-lg border border-[#242429] px-4 text-xs font-medium text-[#A1A1AA] hover:border-[#E5D3B3]/40 hover:text-[#FAFAFA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-tactile h-10 rounded-lg bg-[#E5D3B3] px-5 text-xs font-semibold text-[#09090B] hover:bg-[#FAFAFA] disabled:opacity-60"
                >
                  {submitting ? "Posting..." : "Publish Request"}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
