"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  MapPin,
  Star,
  Sparkles,
  Repeat,
  MessageSquare,
  SlidersHorizontal,
  Clock,
  Compass,
  Megaphone,
  ArrowUpRight,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { HeroEditorial } from "@/components/HeroEditorial";
import { RequestModal } from "@/components/RequestModal";
import { AppSelect } from "@/components/AppSelect";
import {
  SERVICE_CATEGORIES,
  PRICING_TYPE_LABELS,
  formatINR,
} from "@/lib/categories";
import { formatDistanceLabel } from "@/lib/geo";
import { getHobbyBackdrop } from "@/lib/hobbyMedia";

interface ListingItem {
  id: string;
  title: string;
  category: string;
  description: string;
  pricingType: string;
  basePrice: number;
  supportsRecurring: boolean;
  tags: string[];
  distanceKm: number;
  isNewTalent: boolean;
  boostedNewTalent: boolean;
  benchmark: {
    unit: string;
    localMinPrice: number;
    localMedianPrice: number;
    localMaxPrice: number;
    proAgencyAvgPrice: number;
  } | null;
  freelancer: {
    id: string;
    userId: string;
    name: string;
    neighborhood: string;
    headline: string;
    isNewSeller: boolean;
    completedGigs: number;
    avgRating: number;
    reviewCount: number;
    responseTimeMins: number;
    meetsInPerson: boolean;
    offersRemote: boolean;
  };
}

const RADIUS_STEPS = [1, 2, 5, 10, 25];

function DiscoveryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const directoryRef = useRef<HTMLElement>(null);
  const { user, location, setLocation, setAuthModalOpen, setLocationModalOpen, showToast } =
    useApp();

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [maxPrice, setMaxPrice] = useState<number>(2500);
  const [meetsInPerson, setMeetsInPerson] = useState(false);
  const [supportsRecurring, setSupportsRecurring] = useState(false);
  const [newTalentOnly, setNewTalentOnly] = useState(false);
  const [sort, setSort] = useState("recommended");

  const [listings, setListings] = useState<ListingItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [newSellerSharePercent, setNewSellerSharePercent] = useState(0);
  const [loading, setLoading] = useState(true);
  const [chatLoadingId, setChatLoadingId] = useState<string | null>(null);
  const [requestModalOpen, setRequestModalOpen] = useState(false);

  useEffect(() => {
    const paramCat = searchParams.get("category");
    const paramMaxPrice = searchParams.get("maxPrice");
    if (paramCat) setCategory(paramCat);
    if (paramMaxPrice && !Number.isNaN(Number(paramMaxPrice))) {
      setMaxPrice(Math.min(2500, Math.max(300, Number(paramMaxPrice))));
    }
  }, [searchParams]);

  const fetchListings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        lat: String(location.latitude),
        lng: String(location.longitude),
        radiusKm: String(location.radiusKm),
        sort,
      });
      if (query.trim()) params.set("q", query.trim());
      if (category !== "All") params.set("category", category);
      if (maxPrice < 2500) params.set("maxPrice", String(maxPrice));
      if (meetsInPerson) params.set("meetsInPerson", "true");
      if (supportsRecurring) params.set("supportsRecurring", "true");
      if (newTalentOnly) params.set("newTalentOnly", "true");

      const res = await fetch(`/api/listings/search?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok) {
        setListings(data.listings ?? []);
        setTotalCount(data.totalCount ?? 0);
        setLatencyMs(data.latencyMs ?? null);
        setNewSellerSharePercent(data.newSellerSharePercent ?? 0);
      }
    } catch {
      showToast("Failed to refresh nearby listings", "error");
    } finally {
      setLoading(false);
    }
  }, [
    location.latitude,
    location.longitude,
    location.radiusKm,
    sort,
    query,
    category,
    maxPrice,
    meetsInPerson,
    supportsRecurring,
    newTalentOnly,
    showToast,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchListings();
    }, 100);
    return () => clearTimeout(timer);
  }, [fetchListings]);

  const handleQuickChat = async (item: ListingItem) => {
    if (!user) {
      setAuthModalOpen(true);
      showToast("Sign in or pick a Demo Role to chat with neighbors", "error");
      return;
    }
    if (user.id === item.freelancer.userId) {
      router.push("/dashboard");
      return;
    }

    setChatLoadingId(item.id);
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          freelancerId: item.freelancer.userId,
          listingId: item.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not open chat", "error");
        return;
      }
      router.push(`/messages?conv=${data.conversation.id}`);
    } catch {
      showToast("Network error opening chat", "error");
    } finally {
      setChatLoadingId(null);
    }
  };

  const scrollToDirectory = () => {
    void fetchListings();
    directoryRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div>
      {/* GSAP-choreographed Hero & Editorial Scroll Sections */}
      <HeroEditorial
        neighborhood={location.neighborhood}
        radiusKm={location.radiusKm}
        query={query}
        onQueryChange={setQuery}
        onRadiusChange={(km) => setLocation({ ...location, radiusKm: km })}
        onSearchSubmit={scrollToDirectory}
        onOpenLocation={() => setLocationModalOpen(true)}
        totalCount={totalCount}
        latencyMs={latencyMs}
        newSellerSharePercent={newSellerSharePercent}
      />

      {/* Live Interactive Marketplace Directory (CSS / Framer Motion UI Scope) */}
      <section
        id="directory"
        ref={directoryRef}
        className="border-t border-[#242429] bg-[#09090B] px-5 py-16 sm:px-8 sm:py-20"
      >
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <h2 className="font-serif-editorial text-3xl tracking-tight text-[#FAFAFA] sm:text-4xl">
              Available near {location.neighborhood}
            </h2>

            <div className="flex flex-wrap items-center gap-2.5">
              <div
                aria-live="polite"
                className="font-mono-num inline-flex items-center gap-2 rounded-lg border border-[#242429] bg-[#111114] px-3.5 py-2 text-xs text-[#A1A1AA]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#E5D3B3]" aria-hidden="true" />
                <span className="font-semibold text-[#FAFAFA]">
                  {totalCount} {totalCount === 1 ? "local" : "locals"}
                </span>
                {latencyMs !== null && (
                  <>
                    <span className="text-[#71717A]" aria-hidden="true">
                      •
                    </span>
                    <span className="text-[#E5D3B3]">{latencyMs} ms</span>
                  </>
                )}
                <span className="text-[#71717A]" aria-hidden="true">
                  •
                </span>
                <span className="text-[#E5D3B3]">{newSellerSharePercent}% New Talent</span>
              </div>

              <Link
                href="/requests"
                className="btn-tactile inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#242429] bg-[#111114] px-3.5 text-xs font-medium text-[#FAFAFA] hover:border-[#E5D3B3]/40"
              >
                <Megaphone className="h-3.5 w-3.5 text-[#E5D3B3]" aria-hidden="true" />
                Local Requests
              </Link>
            </div>
          </div>

          {/* Category Filter Chips with shared sliding indicator */}
          <div
            aria-label="Service categories"
            className="mt-7 flex items-center gap-2 overflow-x-auto pb-2"
          >
            {["All", ...SERVICE_CATEGORIES].map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`btn-tactile relative shrink-0 rounded-lg border px-4 py-2 text-xs font-medium ${
                    active
                      ? "border-transparent text-[#09090B]"
                      : "border-[#242429] bg-[#111114] text-[#A1A1AA] hover:border-[#E5D3B3]/40 hover:text-[#FAFAFA]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="active-category-pill"
                      transition={{ type: "spring", stiffness: 440, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-[#E5D3B3]"
                    />
                  )}
                  <span className="relative z-10">
                    {cat === "All" ? "All Categories" : cat}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Filter & M1 Radius Precision Bar */}
          <div className="mt-4 flex flex-col gap-4 rounded-xl border border-[#242429] bg-[#111114] p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-mono-num uppercase tracking-wider text-[#71717A]">
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                Filters
              </span>

              <button
                type="button"
                aria-pressed={meetsInPerson}
                onClick={() => setMeetsInPerson((v) => !v)}
                className={`btn-tactile min-h-9 rounded-lg border px-3 text-xs font-medium ${
                  meetsInPerson
                    ? "border-[#E5D3B3] bg-[#E5D3B3] text-[#09090B]"
                    : "border-[#242429] bg-[#18181C] text-[#A1A1AA] hover:border-[#E5D3B3]/40 hover:text-[#FAFAFA]"
                }`}
              >
                In-Person
              </button>

              <button
                type="button"
                aria-pressed={supportsRecurring}
                onClick={() => setSupportsRecurring((v) => !v)}
                className={`btn-tactile flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium ${
                  supportsRecurring
                    ? "border-[#E5D3B3] bg-[#E5D3B3] text-[#09090B]"
                    : "border-[#242429] bg-[#18181C] text-[#A1A1AA] hover:border-[#E5D3B3]/40 hover:text-[#FAFAFA]"
                }`}
              >
                <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                Recurring
              </button>

              <button
                type="button"
                aria-pressed={newTalentOnly}
                onClick={() => setNewTalentOnly((v) => !v)}
                className={`btn-tactile flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium ${
                  newTalentOnly
                    ? "border-[#E5D3B3]/60 bg-[#E5D3B3]/15 text-[#E5D3B3]"
                    : "border-[#242429] bg-[#18181C] text-[#A1A1AA] hover:border-[#E5D3B3]/40 hover:text-[#FAFAFA]"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                New Local Talent
              </button>

              {/* M1 Precision Radius Slider + Steps */}
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#242429] bg-[#18181C] px-3 py-1.5">
                <label
                  htmlFor="dir-radius-slider"
                  className="font-mono-num text-[11px] uppercase text-[#71717A]"
                >
                  Radius
                </label>
                <input
                  id="dir-radius-slider"
                  type="range"
                  min={0.5}
                  max={25}
                  step={0.5}
                  value={location.radiusKm}
                  style={
                    {
                      "--range-pct": `${((location.radiusKm - 0.5) / 24.5) * 100}%`,
                    } as React.CSSProperties
                  }
                  onChange={(e) =>
                    setLocation({ ...location, radiusKm: Number(e.target.value) })
                  }
                  className="nearcraft-range w-24"
                />
                <span className="font-mono-num min-w-[44px] text-xs font-semibold text-[#E5D3B3]">
                  {location.radiusKm} km
                </span>
                <div className="hidden items-center gap-1 sm:flex">
                  {RADIUS_STEPS.map((km) => (
                    <button
                      key={km}
                      type="button"
                      onClick={() => setLocation({ ...location, radiusKm: km })}
                      className={`font-mono-num rounded px-2 py-0.5 text-[11px] transition-colors ${
                        location.radiusKm === km
                          ? "bg-[#E5D3B3] font-semibold text-[#09090B]"
                          : "text-[#71717A] hover:text-[#FAFAFA]"
                      }`}
                    >
                      {km}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2.5 rounded-lg border border-[#242429] bg-[#18181C] px-3 py-1.5">
                <label
                  htmlFor="max-price-slider"
                  className="font-mono-num text-[11px] uppercase text-[#71717A]"
                >
                  Max
                </label>
                <input
                  id="max-price-slider"
                  type="range"
                  min={300}
                  max={2500}
                  step={50}
                  value={maxPrice}
                  style={
                    {
                      "--range-pct": `${((maxPrice - 300) / 2200) * 100}%`,
                    } as React.CSSProperties
                  }
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="nearcraft-range w-24 sm:w-28"
                />
                <span className="font-mono-num min-w-[56px] text-xs font-semibold text-[#E5D3B3]">
                  {maxPrice >= 2500 ? "Any" : formatINR(maxPrice)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <AppSelect
                  id="sort-select"
                  ariaLabel="Sort results"
                  value={sort}
                  onChange={setSort}
                  options={[
                    { value: "recommended", label: "Recommended (Fair Boost)" },
                    { value: "nearest", label: "Nearest First" },
                    { value: "price_asc", label: "Lowest Price" },
                    { value: "rating", label: "Highest Rated" },
                  ]}
                  className="h-9 min-w-[205px] text-xs font-medium"
                  align="right"
                />
              </div>
            </div>
          </div>

          {/* Directory Results Grid */}
          {loading ? (
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-[310px] animate-pulse rounded-xl border border-[#242429] bg-[#111114]"
                />
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="mt-8 rounded-xl border border-[#242429] bg-[#111114] p-10 text-center">
              <MapPin
                className="mx-auto h-6 w-6 text-[#E5D3B3]"
                aria-hidden="true"
              />
              <h3 className="mt-4 font-serif-editorial text-3xl text-[#FAFAFA]">
                No hobbyists within {location.radiusKm} km of {location.neighborhood}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#A1A1AA]">
                Widen your search radius or post a request so nearby hobbyists can reach
                out directly.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setLocation({ ...location, radiusKm: 15 })}
                  className="btn-tactile flex h-10 items-center gap-2 rounded-lg bg-[#E5D3B3] px-5 text-xs font-semibold text-[#09090B] hover:bg-[#FAFAFA]"
                >
                  <Compass className="h-4 w-4" aria-hidden="true" />
                  Expand Search to 15 km
                </button>
                <button
                  type="button"
                  onClick={() => setRequestModalOpen(true)}
                  className="btn-tactile flex h-10 items-center gap-2 rounded-lg border border-[#242429] bg-[#18181C] px-5 text-xs font-semibold text-[#FAFAFA] hover:border-[#E5D3B3]/40"
                >
                  <Megaphone className="h-4 w-4 text-[#E5D3B3]" aria-hidden="true" />
                  Post a Local Request
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setCategory("All");
                    setMaxPrice(2500);
                    setMeetsInPerson(false);
                    setSupportsRecurring(false);
                    setNewTalentOnly(false);
                  }}
                  className="btn-tactile flex h-10 items-center gap-2 rounded-lg border border-[#242429] px-5 text-xs font-medium text-[#A1A1AA] hover:border-[#E5D3B3]/40 hover:text-[#FAFAFA]"
                >
                  Reset Filters
                </button>
              </div>
            </div>
          ) : (
            <motion.div
              layout
              className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 items-stretch"
            >
              <AnimatePresence mode="popLayout">
              {listings.map((item, idx) => {
                const unitLabel = PRICING_TYPE_LABELS[item.pricingType] || "session";
                const hobbyPhoto = getHobbyBackdrop(item.category, item.title);

                const median = item.benchmark?.localMedianPrice;
                const agencySavingsPct =
                  item.benchmark && item.benchmark.proAgencyAvgPrice > 0
                    ? Math.round(
                        ((item.benchmark.proAgencyAvgPrice - item.basePrice) /
                          item.benchmark.proAgencyAvgPrice) *
                          100
                      )
                    : null;

                return (
                  <motion.article
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 14, scale: 0.985 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    whileHover={{
                      y: -6,
                      transition: { type: "spring", stiffness: 380, damping: 24 },
                    }}
                    transition={{
                      duration: 0.24,
                      delay: Math.min(idx * 0.03, 0.2),
                      ease: [0.23, 1, 0.32, 1],
                    }}
                    onMouseMove={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      e.currentTarget.style.setProperty(
                        "--mx",
                        `${e.clientX - rect.left}px`
                      );
                      e.currentTarget.style.setProperty(
                        "--my",
                        `${e.clientY - rect.top}px`
                      );
                    }}
                    className="spotlight-card card-editorial group flex h-full flex-col justify-between overflow-hidden rounded-xl border border-[#242429] bg-[#111114]"
                  >
                    {/* Upper half: Compact header, title & description over low-brightness hobby photo */}
                    <div className="relative flex-1 overflow-hidden p-5 pb-4">
                      <Image
                        src={hobbyPhoto}
                        alt={`${item.category} craft backdrop for ${item.title}`}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="portrait-zoom pointer-events-none object-cover opacity-60 brightness-75 saturate-90 transition-[transform,opacity,filter] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 group-hover:opacity-75 group-hover:brightness-95"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#09090B]/40 via-[#09090B]/58 to-[#111114]"
                      />

                      <div className="relative z-10">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#FAFAFA]">
                              {item.freelancer.name}
                            </p>
                            <p className="font-mono-num truncate text-[11px] text-[#E5D3B3]/90">
                              {item.freelancer.neighborhood}
                            </p>
                          </div>

                          <span className="font-mono-num shrink-0 rounded border border-[#242429] bg-[#09090B]/85 px-2.5 py-1 text-[11px] font-medium text-[#E5D3B3] backdrop-blur-sm">
                            {formatDistanceLabel(item.distanceKm)}
                          </span>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          <span className="font-mono-num rounded border border-[#242429] bg-[#09090B]/75 px-2 py-0.5 text-[10px] tracking-wider text-[#D4D4D8] uppercase">
                            {item.category}
                          </span>

                          {(item.boostedNewTalent || item.isNewTalent) && (
                            <span className="font-mono-num inline-flex items-center gap-1 rounded border border-[#E5D3B3]/40 bg-[#09090B]/85 px-2 py-0.5 text-[10px] tracking-wider text-[#E5D3B3] uppercase">
                              <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                              Rising Local Talent
                            </span>
                          )}

                          {item.supportsRecurring && (
                            <span className="inline-flex items-center gap-1 rounded border border-[#242429] bg-[#09090B]/75 px-2 py-0.5 font-mono-num text-[10px] text-[#E5D3B3]">
                              <Repeat className="h-2.5 w-2.5" aria-hidden="true" />
                              Recurring
                            </span>
                          )}
                        </div>

                        <h3 className="mt-3 font-serif-editorial text-2xl leading-snug text-[#FAFAFA] drop-shadow-sm">
                          <Link
                            href={`/listings/${item.id}`}
                            className="transition-colors hover:text-[#E5D3B3]"
                          >
                            {item.title}
                          </Link>
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#D4D4D8]">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {/* Lower price, M7 benchmark & actions */}
                    <div className="relative z-10 border-t border-[#242429] px-5 pt-3.5 pb-5">
                      <div className="flex items-baseline justify-between gap-2">
                        <div>
                          <span className="font-mono-num text-lg font-medium text-[#FAFAFA]">
                            {formatINR(item.basePrice)}
                          </span>
                          <span className="ml-1 text-xs text-[#71717A]">
                            / {unitLabel}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 text-xs font-medium">
                          {item.freelancer.reviewCount > 0 ? (
                            <>
                              <Star
                                className="h-3.5 w-3.5 fill-[#E5D3B3] text-[#E5D3B3]"
                                aria-hidden="true"
                              />
                              <span className="font-mono-num text-[#FAFAFA]">
                                {item.freelancer.avgRating.toFixed(1)}
                              </span>
                              <span className="font-mono-num text-[#71717A]">
                                ({item.freelancer.reviewCount})
                              </span>
                            </>
                          ) : (
                            <span className="font-mono-num text-[11px] text-[#E5D3B3]">
                              New Hobbyist
                            </span>
                          )}
                        </div>
                      </div>

                      {median !== undefined && (
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#242429] bg-[#18181C] px-3 py-1.5 text-[11px] text-[#A1A1AA]">
                          <span>
                            Local median{" "}
                            <strong className="font-mono-num text-[#FAFAFA]">
                              {formatINR(median)}
                            </strong>
                          </span>
                          {agencySavingsPct !== null && agencySavingsPct > 0 && (
                            <span className="font-mono-num text-[#E5D3B3]">
                              {agencySavingsPct}% below agencies
                            </span>
                          )}
                        </div>
                      )}

                      <div className="mt-2.5 flex items-center gap-3 text-[11px] text-[#71717A]">
                        <span className="inline-flex items-center gap-1 font-mono-num">
                          <Clock className="h-3 w-3" aria-hidden="true" />~
                          {item.freelancer.responseTimeMins}m reply
                        </span>
                        <span>
                          {item.freelancer.meetsInPerson ? "In-person" : "Remote"}
                          {item.freelancer.meetsInPerson && item.freelancer.offersRemote
                            ? " or remote"
                            : ""}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2.5">
                        <Link
                          href={`/listings/${item.id}`}
                          className="btn-tactile group/btn flex h-10 items-center justify-center gap-1 rounded-lg border border-[#242429] bg-transparent px-3 text-xs font-medium text-[#FAFAFA] hover:border-[#E5D3B3]/60 hover:bg-[#18181C]"
                        >
                          <span>View Profile</span>
                          <ArrowUpRight
                            className="h-3.5 w-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5"
                            aria-hidden="true"
                          />
                        </Link>
                        <button
                          type="button"
                          disabled={chatLoadingId === item.id}
                          onClick={() => void handleQuickChat(item)}
                          className="btn-tactile group/btn flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#FAFAFA] px-3 text-xs font-semibold text-[#09090B] hover:bg-[#E5D3B3] disabled:opacity-60"
                        >
                          <MessageSquare
                            className="h-3.5 w-3.5 transition-transform duration-200 group-hover/btn:scale-110"
                            aria-hidden="true"
                          />
                          {chatLoadingId === item.id ? "Opening..." : "Quick Chat"}
                        </button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </section>

      <RequestModal
        open={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        defaultCategory={category !== "All" ? category : "Music & Lessons"}
      />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#09090B] text-sm text-[#A1A1AA]">
          Loading NearCraft...
        </div>
      }
    >
      <DiscoveryContent />
    </Suspense>
  );
}
