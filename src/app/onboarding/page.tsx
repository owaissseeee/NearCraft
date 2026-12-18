"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  Sparkles,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { DemoRoleGate } from "@/components/DemoRoleGate";
import { AppSelect } from "@/components/AppSelect";
import { SERVICE_CATEGORIES, formatINR } from "@/lib/categories";
import { NEIGHBORHOOD_PRESETS } from "@/lib/neighborhoods";

interface BenchmarkPreview {
  unit: string;
  localMinPrice: number;
  localMedianPrice: number;
  localMaxPrice: number;
  proAgencyAvgPrice: number;
}

export default function OnboardingPage() {
  const { user, authLoading, refreshAuth, detectCurrentLocation, detectingLocation, showToast } =
    useApp();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [elapsedSec, setElapsedSec] = useState(0);

  const [category, setCategory] = useState<string>(SERVICE_CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");
  const [supportsRecurring, setSupportsRecurring] = useState(true);

  const [neighborhood, setNeighborhood] = useState("Jamia Nagar");
  const [customNeighborhood, setCustomNeighborhood] = useState("");
  const [coords, setCoords] = useState({ latitude: 28.5621, longitude: 77.2801 });
  const [serviceRadiusKm, setServiceRadiusKm] = useState(5);
  const [meetsInPerson, setMeetsInPerson] = useState(true);
  const [offersRemote, setOffersRemote] = useState(false);

  const [pricingType, setPricingType] = useState<"HOURLY" | "PER_SESSION" | "FIXED">(
    "PER_SESSION"
  );
  const [basePrice, setBasePrice] = useState(500);
  const [benchmark, setBenchmark] = useState<BenchmarkPreview | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [publishedResult, setPublishedResult] = useState<{
    liveUrl: string;
    onboardingDurationSec: number;
    m6BoostActive: boolean;
    title: string;
  } | null>(null);

  useEffect(() => {
    if (user) {
      const inPreset = NEIGHBORHOOD_PRESETS.some((n) => n.name === user.neighborhood);
      setNeighborhood(inPreset ? user.neighborhood : "__OTHER__");
      setCustomNeighborhood(inPreset ? "" : user.neighborhood);
      setCoords({ latitude: user.latitude, longitude: user.longitude });
      if (user.freelancerProfile?.headline && !headline) {
        setHeadline(user.freelancerProfile.headline);
      }
    }
  }, [user, headline]);

  useEffect(() => {
    if (publishedResult || !user) return;
    const interval = setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [publishedResult, user]);

  const effectiveCategory =
    category === "Other" ? customCategory.trim() || "Other" : category;

  useEffect(() => {
    const loadBenchmark = async () => {
      const res = await fetch(
        `/api/pricing/estimate?category=${encodeURIComponent(effectiveCategory)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        if (data.estimate) {
          setBenchmark(data.estimate);
        }
      }
    };
    void loadBenchmark();
  }, [effectiveCategory]);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-12">
        <div className="h-64 animate-pulse rounded-xl border border-[#242429] bg-[#111114]" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="px-5">
        <DemoRoleGate
          title="Publish a skill in under 3 minutes"
          description="Pick a demo account (or sign up) to experience the M5 3-step onboarding flow."
        />
      </div>
    );
  }

  const effectiveNeighborhood =
    neighborhood === "__OTHER__"
      ? customNeighborhood.trim() || "Jamia Nagar"
      : neighborhood;

  const handleUseGps = async () => {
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

  const handleNextStep = () => {
    setError("");
    if (step === 1) {
      if (category === "Other" && customCategory.trim().length < 2) {
        setError("Enter your custom category name.");
        return;
      }
      if (title.trim().length < 5) {
        setError("Enter a clear service title (at least 5 characters).");
        return;
      }
      if (description.trim().length < 15) {
        setError("Add a short service description (at least 15 characters).");
        return;
      }
      if (headline.trim().length < 5) {
        setHeadline(`Local ${effectiveCategory} Hobbyist in ${effectiveNeighborhood}`);
      }
      if (bio.trim().length < 10) {
        setBio(
          `Neighbor in ${effectiveNeighborhood} offering friendly, practical ${effectiveCategory.toLowerCase()} help.`
        );
      }
      setStep(2);
    } else if (step === 2) {
      if (neighborhood === "__OTHER__" && customNeighborhood.trim().length < 2) {
        setError("Enter your locality or use Current Location.");
        return;
      }
      setStep(3);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/onboarding/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headline: headline.trim() || `Local ${effectiveCategory} Hobbyist`,
          bio:
            bio.trim() ||
            `Neighborhood hobbyist based in ${effectiveNeighborhood} offering ${title.trim()}.`,
          category: effectiveCategory,
          title: title.trim(),
          description: description.trim(),
          pricingType,
          basePrice: Number(basePrice),
          neighborhood: effectiveNeighborhood,
          latitude: coords.latitude,
          longitude: coords.longitude,
          serviceRadiusKm: Number(serviceRadiusKm),
          meetsInPerson,
          offersRemote,
          supportsRecurring,
          onboardingDurationSec: Math.max(1, elapsedSec),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not publish listing");
        setSubmitting(false);
        return;
      }

      await refreshAuth();
      setPublishedResult({
        liveUrl: data.liveUrl,
        onboardingDurationSec: data.onboardingDurationSec,
        m6BoostActive: data.m6BoostActive,
        title: title.trim(),
      });
      showToast("Your local service is live", "success");
    } catch {
      setError("Network error while publishing.");
    } finally {
      setSubmitting(false);
    }
  };

  if (publishedResult) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-12 sm:px-8">
        <div className="rounded-xl border border-[#E5D3B3]/30 bg-[#111114] p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border border-[#E5D3B3]/30 bg-[#E5D3B3]/10 text-[#E5D3B3]">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[#FAFAFA] sm:text-3xl">
            Published live to {effectiveNeighborhood}
          </h1>
          <p className="mt-2 text-sm text-[#A1A1AA]">
            &ldquo;{publishedResult.title}&rdquo; is now searchable within{" "}
            {serviceRadiusKm} km.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <span className="font-mono-num inline-flex items-center gap-1.5 rounded-lg border border-[#242429] bg-[#18181C] px-3.5 py-1.5 text-xs font-medium text-[#FAFAFA]">
              <Clock className="h-3.5 w-3.5 text-[#E5D3B3]" aria-hidden="true" />
              M5 Publish Time: {publishedResult.onboardingDurationSec}s
            </span>
            {publishedResult.m6BoostActive && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5D3B3]/30 bg-[#E5D3B3]/10 px-3.5 py-1.5 text-xs font-medium text-[#E5D3B3]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Rising Local Talent Boost (M6) ACTIVE
              </span>
            )}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={publishedResult.liveUrl}
              className="btn-tactile flex h-11 items-center gap-2 rounded-lg bg-[#E5D3B3] px-6 text-xs font-semibold text-[#09090B] hover:bg-[#FAFAFA]"
            >
              View Live Listing
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/dashboard"
              className="btn-tactile flex h-11 items-center gap-2 rounded-lg border border-[#242429] bg-[#18181C] px-6 text-xs font-semibold text-[#FAFAFA]"
            >
              Go to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  };

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#FAFAFA] sm:text-3xl">
            List a skill in{" "}
            <span className="font-serif-editorial italic text-[#A1A1AA]">
              three quiet steps
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Publish directly to neighbors within walking or cycling distance.
          </p>
        </div>

        <div className="font-mono-num inline-flex items-center gap-1.5 rounded-lg border border-[#242429] bg-[#111114] px-3.5 py-1.5 text-xs font-medium text-[#E5D3B3]">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          Step {step}/3 • {formatTimer(elapsedSec)}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-2">
        {[
          { num: 1, label: "What you offer" },
          { num: 2, label: "Where & how" },
          { num: 3, label: "Simple pricing" },
        ].map((item) => (
          <div
            key={item.num}
            className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
              step === item.num
                ? "border-[#E5D3B3] bg-[#E5D3B3] text-[#09090B]"
                : step > item.num
                  ? "border-[#E5D3B3]/30 bg-[#111114] text-[#E5D3B3]"
                  : "border-[#242429] bg-[#111114] text-[#71717A]"
            }`}
          >
            <span className="font-mono-num mr-1.5">{item.num}.</span>
            {item.label}
          </div>
        ))}
      </div>

      <form
        onSubmit={handlePublish}
        className="mt-6 rounded-xl border border-[#242429] bg-[#111114] p-6 sm:p-7"
      >
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
              className="space-y-4"
            >
            <div>
              <label
                htmlFor="ob-category"
                className="block text-xs font-medium text-[#A1A1AA]"
              >
                Skill Category
              </label>
              <div className="mt-1.5">
                <AppSelect
                  id="ob-category"
                  ariaLabel="Skill Category"
                  value={category}
                  onChange={setCategory}
                  options={SERVICE_CATEGORIES.map((c) => ({ value: c, label: c }))}
                  className="h-11"
                />
              </div>
            </div>

            {category === "Other" && (
              <div>
                <label
                  htmlFor="ob-custom-category"
                  className="block text-xs font-medium text-[#E5D3B3]"
                >
                  Custom Skill Category
                </label>
                <input
                  id="ob-custom-category"
                  type="text"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="e.g. Calligraphy, Bike Detailing, Mehndi Art..."
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#E5D3B3]/30 bg-[#18181C] px-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="ob-title"
                className="block text-xs font-medium text-[#A1A1AA]"
              >
                Service Title
              </label>
              <input
                id="ob-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Weekend Violin Fundamentals & Ear Training"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#242429] bg-[#18181C] px-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A]"
              />
            </div>

            <div>
              <label
                htmlFor="ob-desc"
                className="block text-xs font-medium text-[#A1A1AA]"
              >
                Short Description
              </label>
              <textarea
                id="ob-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what a neighbor gets in a session and who it's great for..."
                className="mt-1.5 w-full rounded-xl border border-[#242429] bg-[#18181C] p-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ob-headline"
                  className="block text-xs font-medium text-[#A1A1AA]"
                >
                  Neighbor Headline (optional)
                </label>
                <input
                  id="ob-headline"
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g. Weekend Acoustic Musician"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#242429] bg-[#18181C] px-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A]"
                />
              </div>
              <div>
                <label
                  htmlFor="ob-bio"
                  className="block text-xs font-medium text-[#A1A1AA]"
                >
                  Quick Intro (optional)
                </label>
                <input
                  id="ob-bio"
                  type="text"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="5 yrs playing in college ensembles..."
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#242429] bg-[#18181C] px-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A]"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#242429] bg-[#18181C] p-3.5">
              <span className="text-xs font-medium text-[#FAFAFA]">
                Supports Recurring Weekly / Monthly Bookings
              </span>
              <input
                type="checkbox"
                checked={supportsRecurring}
                onChange={(e) => setSupportsRecurring(e.target.checked)}
                className="h-4 w-4 accent-[#E5D3B3]"
              />
            </label>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
              className="space-y-5"
            >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label
                  htmlFor="ob-hood"
                  className="block text-xs font-medium text-[#A1A1AA]"
                >
                  Home Neighborhood
                </label>
                <div className="mt-1.5">
                  <AppSelect
                    id="ob-hood"
                    ariaLabel="Home Neighborhood"
                    value={neighborhood}
                    onChange={(next) => {
                      setNeighborhood(next);
                      const preset = NEIGHBORHOOD_PRESETS.find((n) => n.name === next);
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
                      { value: "__OTHER__", label: "Other / Custom Locality" },
                    ]}
                    className="h-11"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleUseGps()}
                disabled={detectingLocation}
                className="btn-tactile flex h-11 items-center justify-center gap-2 rounded-xl border border-[#E5D3B3]/35 bg-[#18181C] px-4 text-xs font-medium text-[#E5D3B3]"
              >
                <Navigation className="h-4 w-4" aria-hidden="true" />
                {detectingLocation ? "Detecting..." : "Use My Location"}
              </button>
            </div>

            {neighborhood === "__OTHER__" && (
              <div>
                <label
                  htmlFor="ob-custom-hood"
                  className="block text-xs font-medium text-[#E5D3B3]"
                >
                  Custom Neighborhood / Landmark
                </label>
                <input
                  id="ob-custom-hood"
                  type="text"
                  value={customNeighborhood}
                  onChange={(e) => setCustomNeighborhood(e.target.value)}
                  placeholder="e.g. Jamia Millia Gate 7, Shaheen Bagh 40ft Road..."
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#E5D3B3]/30 bg-[#18181C] px-3 text-sm text-[#FAFAFA]"
                />
              </div>
            )}

            <div className="rounded-xl border border-[#242429] bg-[#18181C] p-4">
              <div className="flex items-center justify-between text-xs font-medium text-[#FAFAFA]">
                <label htmlFor="ob-radius" className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#E5D3B3]" aria-hidden="true" />
                  How far will you travel or host?
                </label>
                <span className="font-mono-num rounded-lg bg-white/[0.08] px-2.5 py-0.5 text-[#E5D3B3]">
                  {serviceRadiusKm} km
                </span>
              </div>
              <input
                id="ob-radius"
                type="range"
                min={1}
                max={25}
                step={0.5}
                value={serviceRadiusKm}
                style={
                  {
                    "--range-pct": `${((serviceRadiusKm - 1) / 24) * 100}%`,
                  } as React.CSSProperties
                }
                onChange={(e) => setServiceRadiusKm(Number(e.target.value))}
                className="nearcraft-range mt-3 w-full"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#242429] bg-[#18181C] p-3.5">
                <span className="text-xs font-medium text-[#FAFAFA]">
                  Meets In-Person
                </span>
                <input
                  type="checkbox"
                  checked={meetsInPerson}
                  onChange={(e) => setMeetsInPerson(e.target.checked)}
                  className="h-4 w-4 accent-[#E5D3B3]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#242429] bg-[#18181C] p-3.5">
                <span className="text-xs font-medium text-[#FAFAFA]">
                  Also Offers Remote
                </span>
                <input
                  type="checkbox"
                  checked={offersRemote}
                  onChange={(e) => setOffersRemote(e.target.checked)}
                  className="h-4 w-4 accent-[#E5D3B3]"
                />
              </label>
            </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
              className="space-y-5"
            >
            {benchmark && (
              <div className="rounded-xl border border-[#E5D3B3]/30 bg-[#18181C] p-4">
                <p className="text-xs font-semibold text-[#E5D3B3]">
                  Local Pricing Benchmark for {category} (M7)
                </p>
                <p className="mt-1 text-sm text-[#A1A1AA]">
                  Neighbors charge{" "}
                  <strong className="font-mono-num text-[#FAFAFA]">
                    {formatINR(benchmark.localMinPrice)}–
                    {formatINR(benchmark.localMaxPrice)}
                  </strong>{" "}
                  ({benchmark.unit}), median{" "}
                  <strong className="font-mono-num text-[#FAFAFA]">
                    {formatINR(benchmark.localMedianPrice)}
                  </strong>{" "}
                  vs. agency average{" "}
                  <span className="font-mono-num line-through">
                    {formatINR(benchmark.proAgencyAvgPrice)}
                  </span>
                  .
                </p>
                <button
                  type="button"
                  onClick={() => setBasePrice(benchmark.localMedianPrice)}
                  className="mt-2 text-xs font-semibold text-[#E5D3B3] underline underline-offset-4"
                >
                  Use local median ({formatINR(benchmark.localMedianPrice)})
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ob-pricing-type"
                  className="block text-xs font-medium text-[#A1A1AA]"
                >
                  Pricing Model
                </label>
                <div className="mt-1.5">
                  <AppSelect
                    id="ob-pricing-type"
                    ariaLabel="Pricing Model"
                    value={pricingType}
                    onChange={(val) =>
                      setPricingType(val as "HOURLY" | "PER_SESSION" | "FIXED")
                    }
                    options={[
                      { value: "PER_SESSION", label: "Per Session" },
                      { value: "HOURLY", label: "Hourly" },
                      { value: "FIXED", label: "Fixed Project" },
                    ]}
                    className="h-11"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="ob-price"
                  className="block text-xs font-medium text-[#A1A1AA]"
                >
                  Your Rate (₹)
                </label>
                <input
                  id="ob-price"
                  type="number"
                  min={50}
                  max={50000}
                  required
                  value={basePrice}
                  onChange={(e) => setBasePrice(Number(e.target.value))}
                  className="font-mono-num mt-1.5 h-11 w-full rounded-xl border border-[#242429] bg-[#18181C] px-3 text-sm font-semibold text-[#FAFAFA]"
                />
              </div>
            </div>
          </motion.div>
          )}
        </AnimatePresence>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-500/30 bg-red-950/40 px-3.5 py-2.5 text-xs font-medium text-red-200"
          >
            {error}
          </p>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-[#242429] pt-5">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="btn-tactile flex h-10 items-center gap-1.5 rounded-lg border border-[#242429] px-4 text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="btn-tactile flex h-10 items-center gap-1.5 rounded-lg bg-[#E5D3B3] px-5 text-xs font-semibold text-[#09090B] hover:bg-[#FAFAFA]"
            >
              Continue
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="btn-tactile flex h-10 items-center gap-2 rounded-lg bg-[#E5D3B3] px-6 text-xs font-semibold text-[#09090B] hover:bg-[#FAFAFA] disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {submitting ? "Publishing..." : "Publish Live Listing"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
