"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calendar,
  CheckCircle2,
  MessageSquare,
  Plus,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { DemoRoleGate } from "@/components/DemoRoleGate";
import { AppSelect } from "@/components/AppSelect";
import {
  SERVICE_CATEGORIES,
  PRICING_TYPE_LABELS,
  formatINR,
} from "@/lib/categories";

interface DashboardListing {
  id: string;
  title: string;
  category: string;
  pricingType: string;
  basePrice: number;
  supportsRecurring: boolean;
  isActive: boolean;
}

interface DashboardBooking {
  id: string;
  status: string;
  agreedPrice: number;
  scheduledDate: string;
  listing: { title: string };
  client: { name: string };
  freelancer: { name: string };
}

interface DashboardData {
  stats: {
    activeBookings: number;
    unreadMessages: number;
    pendingReviews: number;
    avgRating: number;
    reviewCount: number;
    completedGigs: number;
    isNewSeller: boolean;
    boostRemainingGigs: number;
  };
  profile: {
    id: string;
    headline: string;
    serviceRadiusKm: number;
  } | null;
  listings: DashboardListing[];
  recentBookings: DashboardBooking[];
}

export default function DashboardPage() {
  const { user, authLoading, refreshAuth, showToast } = useApp();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState<number>(500);

  const [addOpen, setAddOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<string>(SERVICE_CATEGORIES[0]);
  const [newCustomCategory, setNewCustomCategory] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newPricingType, setNewPricingType] = useState<
    "HOURLY" | "PER_SESSION" | "FIXED"
  >("PER_SESSION");
  const [newPrice, setNewPrice] = useState(500);
  const [creating, setCreating] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) void loadDashboard();
  }, [user, loadDashboard]);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-10">
        <div className="h-64 animate-pulse rounded-xl border border-[#242429] bg-[#111114]" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="px-5">
        <DemoRoleGate
          title="Your Neighbor Dashboard"
          description="Switch to Top Freelancer Demo or New Hobbyist Demo to manage listings, prices, and M6 New-Seller Boost status."
        />
      </div>
    );
  }

  const toggleListingActive = async (item: DashboardListing) => {
    const res = await fetch(`/api/listings/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    if (res.ok) {
      await loadDashboard();
      showToast(!item.isActive ? "Listing Active" : "Listing Paused", "success");
    }
  };

  const saveListingPrice = async (id: string) => {
    const res = await fetch(`/api/listings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ basePrice: Number(priceDraft) }),
    });
    if (res.ok) {
      setEditingId(null);
      await loadDashboard();
      showToast("Base price updated", "success");
    } else {
      showToast("Failed to update price", "error");
    }
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    const resolvedCategory =
      newCategory === "Other" ? newCustomCategory.trim() || "Other" : newCategory;
    try {
      const res = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle,
          category: resolvedCategory,
          description: newDesc,
          pricingType: newPricingType,
          basePrice: Number(newPrice),
          supportsRecurring: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Could not create service", "error");
        return;
      }
      setAddOpen(false);
      setNewTitle("");
      setNewCustomCategory("");
      setNewDesc("");
      await loadDashboard();
      await refreshAuth();
      showToast("New service added and live", "success");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-editorial text-4xl tracking-tight text-[#FAFAFA]">
            {user.name}&apos;s Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            {user.neighborhood} •{" "}
            {data?.profile ? data.profile.headline : "Neighborhood Client Account"}
          </p>
        </div>

        {data?.profile ? (
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="btn-tactile flex h-10 items-center gap-2 rounded-lg bg-[#E5D3B3] px-5 text-xs font-semibold text-[#09090B] hover:bg-[#FAFAFA]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Another Service
          </button>
        ) : (
          <Link
            href="/onboarding"
            className="btn-tactile flex h-10 items-center gap-2 rounded-lg bg-[#E5D3B3] px-5 text-xs font-semibold text-[#09090B] hover:bg-[#FAFAFA]"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            List a Skill
          </Link>
        )}
      </div>

      {loading || !data ? (
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-[#242429] bg-[#111114]"
            />
          ))}
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
            <Link
              href="/bookings"
              className="card-editorial rounded-xl border border-[#242429] bg-[#111114] p-4"
            >
              <p className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                <Calendar className="h-3.5 w-3.5 text-[#E5D3B3]" aria-hidden="true" />
                Active Bookings
              </p>
              <p className="font-mono-num mt-2 text-2xl font-semibold text-[#FAFAFA]">
                {data.stats.activeBookings}
              </p>
            </Link>

            <Link
              href="/messages"
              className="card-editorial rounded-xl border border-[#242429] bg-[#111114] p-4"
            >
              <p className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                <MessageSquare className="h-3.5 w-3.5 text-[#E5D3B3]" aria-hidden="true" />
                Unread Messages
              </p>
              <p className="font-mono-num mt-2 text-2xl font-semibold text-[#FAFAFA]">
                {data.stats.unreadMessages}
              </p>
            </Link>

            <div className="rounded-xl border border-[#242429] bg-[#111114] p-4">
              <p className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                <Star className="h-3.5 w-3.5 text-[#E5D3B3]" aria-hidden="true" />
                Avg Rating
              </p>
              <p className="font-mono-num mt-2 text-2xl font-semibold text-[#FAFAFA]">
                {data.stats.reviewCount > 0 ? data.stats.avgRating.toFixed(1) : "—"}
              </p>
              <p className="text-[11px] text-[#71717A]">
                {data.stats.reviewCount} reviews
              </p>
            </div>

            <div className="rounded-xl border border-[#242429] bg-[#111114] p-4">
              <p className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#E5D3B3]" aria-hidden="true" />
                Completed Gigs
              </p>
              <p className="font-mono-num mt-2 text-2xl font-semibold text-[#FAFAFA]">
                {data.stats.completedGigs}
              </p>
            </div>

            <div
              className={`col-span-2 rounded-xl border p-4 lg:col-span-1 ${
                data.stats.isNewSeller
                  ? "border-[#E5D3B3]/30 bg-[#18181C]"
                  : "border-[#242429] bg-[#111114]"
              }`}
            >
              <p className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                <Sparkles className="h-3.5 w-3.5 text-[#E5D3B3]" aria-hidden="true" />
                M6 New-Seller Boost
              </p>
              {data.profile ? (
                data.stats.isNewSeller ? (
                  <>
                    <p className="mt-2 text-sm font-semibold text-[#E5D3B3]">
                      ACTIVE (Top-10 Boost)
                    </p>
                    <p className="text-[11px] text-[#A1A1AA]">
                      {data.stats.boostRemainingGigs} gigs until graduation
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-2 text-sm font-semibold text-[#FAFAFA]">
                      Graduated
                    </p>
                    <p className="text-[11px] text-[#71717A]">Established ranking</p>
                  </>
                )
              ) : (
                <p className="mt-2 text-xs text-[#71717A]">Not a seller yet</p>
              )}
            </div>
          </div>

          {data.profile && (
            <section className="mt-8 rounded-xl border border-[#242429] bg-[#111114] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-[#FAFAFA]">
                  My Service Listings ({data.listings.length})
                </h2>
                <Link
                  href="/onboarding"
                  className="text-xs font-medium text-[#E5D3B3] hover:underline"
                >
                  Use 3-Step Wizard
                </Link>
              </div>

              {data.listings.length === 0 ? (
                <p className="mt-4 text-sm text-[#A1A1AA]">
                  No listings yet. Click &ldquo;Add Another Service&rdquo; to publish.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {data.listings.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-4 rounded-xl border border-[#242429] bg-[#18181C] p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-lg px-2.5 py-0.5 text-[11px] font-semibold ${
                              item.isActive
                                ? "bg-[#E5D3B3]/15 text-[#E5D3B3]"
                                : "bg-white/[0.08] text-[#71717A]"
                            }`}
                          >
                            {item.isActive ? "Active" : "Paused"}
                          </span>
                          <span className="text-xs text-[#A1A1AA]">{item.category}</span>
                        </div>
                        <Link
                          href={`/listings/${item.id}`}
                          className="mt-1.5 block text-base font-semibold text-[#FAFAFA] hover:underline"
                        >
                          {item.title}
                        </Link>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {editingId === item.id ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={50}
                              max={50000}
                              aria-label="New base price"
                              value={priceDraft}
                              onChange={(e) => setPriceDraft(Number(e.target.value))}
                              className="font-mono-num h-9 w-24 rounded-lg border border-white/[0.2] bg-[#111114] px-2 text-xs font-semibold text-[#FAFAFA]"
                            />
                            <button
                              type="button"
                              onClick={() => void saveListingPrice(item.id)}
                              className="h-9 rounded-lg bg-[#E5D3B3] px-3.5 text-xs font-semibold text-[#09090B]"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="h-9 rounded-lg border border-[#242429] px-3 text-xs font-medium text-[#A1A1AA]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <span className="font-mono-num mr-1 text-sm font-semibold text-[#FAFAFA]">
                              {formatINR(item.basePrice)} /{" "}
                              {PRICING_TYPE_LABELS[item.pricingType] || "session"}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(item.id);
                                setPriceDraft(item.basePrice);
                              }}
                              className="btn-tactile h-9 rounded-lg border border-[#242429] bg-[#111114] px-3.5 text-xs font-medium text-[#FAFAFA]"
                            >
                              Edit Price
                            </button>
                            <button
                              type="button"
                              onClick={() => void toggleListingActive(item)}
                              className="btn-tactile h-9 rounded-lg border border-[#242429] bg-[#111114] px-3.5 text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA]"
                            >
                              {item.isActive ? "Pause" : "Activate"}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          <section className="mt-6 rounded-xl border border-[#242429] bg-[#111114] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#FAFAFA]">
                Recent Activity
              </h2>
              <Link
                href="/bookings"
                className="text-xs font-medium text-[#E5D3B3] hover:underline"
              >
                Manage All Bookings
              </Link>
            </div>
            {data.recentBookings.length === 0 ? (
              <p className="mt-3 text-sm text-[#A1A1AA]">No bookings yet.</p>
            ) : (
              <div className="mt-4 divide-y divide-white/[0.06]">
                {data.recentBookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-[#FAFAFA]">{b.listing.title}</p>
                      <p className="text-xs text-[#71717A]">
                        {b.client.name} • {b.freelancer.name}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono-num text-xs font-semibold text-[#FAFAFA]">
                        {formatINR(b.agreedPrice)}
                      </span>
                      <span className="rounded-lg border border-[#242429] bg-[#18181C] px-2.5 py-0.5 text-[11px] font-medium text-[#A1A1AA]">
                        {b.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <AnimatePresence>
        {addOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-service-title"
            onClick={() => setAddOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 4 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              className="w-full max-w-md rounded-xl border border-[#242429] bg-[#111114] p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between">
                <h2
                  id="add-service-title"
                  className="text-xl font-semibold text-[#FAFAFA]"
                >
                  Add Another Service
                </h2>
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  aria-label="Close modal"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#242429] bg-[#18181C] text-[#A1A1AA]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleAddService} className="mt-4 space-y-3.5">
                <div>
                  <label
                    htmlFor="add-cat"
                    className="block text-xs font-medium text-[#A1A1AA]"
                  >
                    Category
                  </label>
                  <div className="mt-1">
                    <AppSelect
                      id="add-cat"
                      ariaLabel="Category"
                      value={newCategory}
                      onChange={setNewCategory}
                      options={SERVICE_CATEGORIES.map((c) => ({ value: c, label: c }))}
                      className="h-11"
                    />
                  </div>
                </div>
                {newCategory === "Other" && (
                  <div>
                    <label
                      htmlFor="add-custom-cat"
                      className="block text-xs font-medium text-[#E5D3B3]"
                    >
                      Custom Category
                    </label>
                    <input
                      id="add-custom-cat"
                      type="text"
                      required
                      value={newCustomCategory}
                      onChange={(e) => setNewCustomCategory(e.target.value)}
                      placeholder="e.g. Calligraphy, Bike Detailing..."
                      className="mt-1 h-11 w-full rounded-xl border border-[#E5D3B3]/30 bg-[#18181C] px-3 text-sm text-[#FAFAFA]"
                    />
                  </div>
                )}
                <div>
                  <label
                    htmlFor="add-title"
                    className="block text-xs font-medium text-[#A1A1AA]"
                  >
                    Service Title
                  </label>
                  <input
                    id="add-title"
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Beginner Ukulele Chords"
                    className="mt-1 h-11 w-full rounded-xl border border-[#242429] bg-[#18181C] px-3 text-sm text-[#FAFAFA]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="add-desc"
                    className="block text-xs font-medium text-[#A1A1AA]"
                  >
                    Description
                  </label>
                  <textarea
                    id="add-desc"
                    rows={3}
                    required
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#242429] bg-[#18181C] p-3 text-sm text-[#FAFAFA]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="add-ptype"
                      className="block text-xs font-medium text-[#A1A1AA]"
                    >
                      Pricing Type
                    </label>
                    <div className="mt-1">
                      <AppSelect
                        id="add-ptype"
                        ariaLabel="Pricing Type"
                        value={newPricingType}
                        onChange={(val) =>
                          setNewPricingType(val as "HOURLY" | "PER_SESSION" | "FIXED")
                        }
                        options={[
                          { value: "PER_SESSION", label: "Per Session" },
                          { value: "HOURLY", label: "Hourly" },
                          { value: "FIXED", label: "Fixed" },
                        ]}
                        className="h-11"
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="add-price"
                      className="block text-xs font-medium text-[#A1A1AA]"
                    >
                      Base Price (₹)
                    </label>
                    <input
                      id="add-price"
                      type="number"
                      min={50}
                      max={50000}
                      required
                      value={newPrice}
                      onChange={(e) => setNewPrice(Number(e.target.value))}
                      className="font-mono-num mt-1 h-11 w-full rounded-xl border border-[#242429] bg-[#18181C] px-3 text-sm text-[#FAFAFA]"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setAddOpen(false)}
                    className="h-10 rounded-lg border border-[#242429] px-4 text-xs font-medium text-[#A1A1AA]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="btn-tactile h-10 rounded-lg bg-[#E5D3B3] px-5 text-xs font-semibold text-[#09090B]"
                  >
                    {creating ? "Publishing..." : "Publish Service"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
