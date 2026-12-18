"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  MessageSquare,
  Repeat,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { AppSelect } from "@/components/AppSelect";
import {
  PRICING_TYPE_LABELS,
  RECURRENCE_LABELS,
  formatINR,
} from "@/lib/categories";
import { formatDistanceLabel } from "@/lib/geo";

interface ListingDetail {
  id: string;
  title: string;
  category: string;
  description: string;
  pricingType: string;
  basePrice: number;
  supportsRecurring: boolean;
  tags: string[];
  portfolioUrls: string[];
  availability: string[];
  distanceKm: number;
  freelancer: {
    id: string;
    userId: string;
    headline: string;
    bio: string;
    isNewSeller: boolean;
    completedGigs: number;
    avgRating: number;
    reviewCount: number;
    responseTimeMins: number;
    serviceRadiusKm: number;
    meetsInPerson: boolean;
    offersRemote: boolean;
    user: {
      id: string;
      name: string;
      neighborhood: string;
    };
    reviews: Array<{
      id: string;
      rating: number;
      punctualityRating: number;
      valueRating: number;
      comment: string;
      createdAt: string;
      reviewer: { name: string; neighborhood: string };
    }>;
  };
}

interface BenchmarkInfo {
  category: string;
  unit: string;
  localMinPrice: number;
  localMedianPrice: number;
  localMaxPrice: number;
  proAgencyAvgPrice: number;
  sampleSize: number;
}

export default function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user, location, setAuthModalOpen, showToast } = useApp();

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [benchmark, setBenchmark] = useState<BenchmarkInfo | null>(null);
  const [savingsPct, setSavingsPct] = useState(0);
  const [loading, setLoading] = useState(true);

  const [quantity, setQuantity] = useState(1);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceRule, setRecurrenceRule] = useState<"WEEKLY" | "BIWEEKLY" | "MONTHLY">(
    "WEEKLY"
  );

  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [scheduledDate, setScheduledDate] = useState("");
  const [locationNote, setLocationNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "PAY_ON_MEET" | "UPI_DIRECT" | "PLATFORM_ESCROW_MOCK"
  >("PAY_ON_MEET");
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [openingChat, setOpeningChat] = useState(false);

  const loadListing = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/listings/${id}?lat=${location.latitude}&lng=${location.longitude}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (res.ok) {
        setListing(data.listing);
        setBenchmark(data.benchmark);
        setSavingsPct(data.savingsVsAgencyPercent ?? 0);
        setLocationNote(
          `Near ${data.listing.freelancer.user.neighborhood} (local meetup)`
        );
      }
    } catch {
      showToast("Failed to load service details", "error");
    } finally {
      setLoading(false);
    }
  }, [id, location.latitude, location.longitude, showToast]);

  useEffect(() => {
    void loadListing();
    const tomorrow = new Date(Date.now() + 2 * 86400000);
    tomorrow.setHours(10, 0, 0, 0);
    const localIso = new Date(tomorrow.getTime() - tomorrow.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    setScheduledDate(localIso);
  }, [loadListing]);

  useEffect(() => {
    if (!bookingModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBookingModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [bookingModalOpen]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
        <div className="h-72 animate-pulse rounded-xl border border-[#242429] bg-[#111114]" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-20 text-center">
        <h1 className="text-2xl font-semibold text-[#FAFAFA]">Listing not found</h1>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[#E5D3B3] underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Explore
        </Link>
      </div>
    );
  }

  const unitLabel = PRICING_TYPE_LABELS[listing.pricingType] || "session";
  const calculatedTotal = Math.round(
    listing.basePrice * quantity * (isRecurring ? 0.9 : 1)
  );

  const handleOpenChat = async () => {
    if (!user) {
      setAuthModalOpen(true);
      showToast("Sign in or pick a Demo Role to message this neighbor", "error");
      return;
    }
    setOpeningChat(true);
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          freelancerId: listing.freelancer.userId,
          listingId: listing.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to open chat", "error");
        return;
      }
      router.push(`/messages?conv=${data.conversation.id}`);
    } finally {
      setOpeningChat(false);
    }
  };

  const handleRequestBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setBookingModalOpen(false);
      setAuthModalOpen(true);
      return;
    }
    setSubmittingBooking(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: listing.id,
          agreedPrice: calculatedTotal,
          scheduledDate,
          locationNote,
          isRecurring: listing.supportsRecurring && isRecurring,
          recurrenceRule:
            listing.supportsRecurring && isRecurring ? recurrenceRule : "NONE",
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not create booking", "error");
        return;
      }
      setBookingModalOpen(false);
      showToast("Booking request sent! Track it in Bookings.", "success");
      router.push("/bookings");
    } catch {
      showToast("Network error creating booking", "error");
    } finally {
      setSubmittingBooking(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-9 sm:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to neighborhood results
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-7 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <section className="rounded-xl border border-[#242429] bg-[#111114] p-6 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-[#242429] bg-[#18181C] text-base font-semibold text-[#FAFAFA]">
                  {listing.freelancer.user.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-[#FAFAFA]">
                      {listing.freelancer.user.name}
                    </h2>
                    {listing.freelancer.isNewSeller && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-[#E5D3B3]/30 bg-[#E5D3B3]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#E5D3B3]">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        New Local Talent
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#A1A1AA]">{listing.freelancer.headline}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono-num inline-flex items-center gap-1 rounded-lg border border-[#242429] bg-[#18181C] px-3 py-1 text-[#FAFAFA]">
                  <MapPin className="h-3.5 w-3.5 text-[#E5D3B3]" aria-hidden="true" />
                  {listing.freelancer.user.neighborhood} •{" "}
                  {formatDistanceLabel(listing.distanceKm)}
                </span>
                <span className="font-mono-num inline-flex items-center gap-1 rounded-lg border border-[#242429] bg-[#18181C] px-3 py-1 text-[#A1A1AA]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />~
                  {listing.freelancer.responseTimeMins}m reply
                </span>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <span className="rounded-lg border border-[#242429] bg-[#18181C] px-3 py-1 text-xs font-medium text-[#FAFAFA]">
                {listing.category}
              </span>
              {listing.freelancer.meetsInPerson && (
                <span className="rounded-lg border border-[#242429] bg-[#18181C] px-3 py-1 text-xs text-[#A1A1AA]">
                  Meets In-Person ({listing.freelancer.serviceRadiusKm} km radius)
                </span>
              )}
              {listing.freelancer.offersRemote && (
                <span className="rounded-lg border border-[#242429] bg-[#18181C] px-3 py-1 text-xs text-[#A1A1AA]">
                  Remote Supported
                </span>
              )}
              {listing.supportsRecurring && (
                <span className="inline-flex items-center gap-1 rounded-lg border border-[#E5D3B3]/30 bg-[#E5D3B3]/10 px-3 py-1 text-xs font-medium text-[#E5D3B3]">
                  <Repeat className="h-3 w-3" aria-hidden="true" />
                  Recurring Available
                </span>
              )}
            </div>

            <h1 className="mt-6 text-2xl font-semibold tracking-tight text-[#FAFAFA] sm:text-3xl">
              {listing.title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
              {listing.description}
            </p>

            <div className="mt-6 border-t border-[#242429] pt-5">
              <h3 className="text-xs font-semibold tracking-wider text-[#71717A] uppercase">
                About the Neighbor
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
                {listing.freelancer.bio}
              </p>
            </div>

            {listing.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {listing.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg border border-[#242429] bg-[#18181C] px-2.5 py-1 text-xs text-[#71717A]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {listing.availability.length > 0 && (
              <div className="mt-6 border-t border-[#242429] pt-5">
                <h3 className="text-xs font-semibold tracking-wider text-[#71717A] uppercase">
                  Usual Availability Windows
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {listing.availability.map((slot) => (
                    <span
                      key={slot}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#242429] bg-[#18181C] px-3 py-1.5 text-xs font-medium text-[#FAFAFA]"
                    >
                      <Calendar className="h-3.5 w-3.5 text-[#A1A1AA]" aria-hidden="true" />
                      {slot}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {listing.portfolioUrls.length > 0 && (
              <div className="mt-6 border-t border-[#242429] pt-5">
                <h3 className="text-xs font-semibold tracking-wider text-[#71717A] uppercase">
                  Craft Preview
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {listing.portfolioUrls.map((url, idx) => (
                    <div
                      key={idx}
                      className="overflow-hidden rounded-xl border border-[#242429] bg-[#18181C]"
                    >
                      <Image
                        src={url}
                        alt={`${listing.title} preview ${idx + 1}`}
                        width={640}
                        height={400}
                        unoptimized
                        className="aspect-[16/10] w-full object-cover opacity-90"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* M7 Inline Local Price Comparison */}
          {benchmark && (
            <section className="rounded-xl border border-[#242429] bg-[#111114] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight text-[#FAFAFA]">
                    Neighborhood Rate Benchmark (M7)
                  </h2>
                  <p className="text-xs text-[#A1A1AA]">
                    Compared against {benchmark.sampleSize} local hobbyists in{" "}
                    {benchmark.category}
                  </p>
                </div>
                {savingsPct > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5D3B3]/30 bg-[#E5D3B3]/10 px-3 py-1 text-xs font-medium text-[#E5D3B3]">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {savingsPct}% below agency average
                  </span>
                )}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[#E5D3B3]/35 bg-[#18181C] p-4">
                  <p className="text-xs font-medium text-[#E5D3B3]">
                    {listing.freelancer.user.name.split(" ")[0]}&apos;s Rate
                  </p>
                  <p className="font-mono-num mt-1 text-2xl font-semibold text-[#FAFAFA]">
                    {formatINR(listing.basePrice)}
                  </p>
                  <p className="text-[11px] text-[#71717A]">{benchmark.unit}</p>
                </div>

                <div className="rounded-xl border border-[#242429] bg-[#18181C] p-4">
                  <p className="text-xs font-medium text-[#A1A1AA]">
                    Neighborhood Median
                  </p>
                  <p className="font-mono-num mt-1 text-2xl font-semibold text-[#FAFAFA]">
                    {formatINR(benchmark.localMedianPrice)}
                  </p>
                  <p className="text-[11px] text-[#71717A]">
                    Range {formatINR(benchmark.localMinPrice)}–
                    {formatINR(benchmark.localMaxPrice)}
                  </p>
                </div>

                <div className="rounded-xl border border-[#242429] bg-[#18181C] p-4">
                  <p className="text-xs font-medium text-[#A1A1AA]">Agency Avg</p>
                  <p className="font-mono-num mt-1 text-2xl font-semibold text-[#71717A] line-through">
                    {formatINR(benchmark.proAgencyAvgPrice)}
                  </p>
                  <p className="text-[11px] text-[#71717A]">Commercial studio quote</p>
                </div>
              </div>
            </section>
          )}

          {/* Verified Reviews (M4) */}
          <section className="rounded-xl border border-[#242429] bg-[#111114] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold tracking-tight text-[#FAFAFA]">
                Neighborhood Reviews ({listing.freelancer.reviewCount})
              </h2>
              {listing.freelancer.reviewCount > 0 && (
                <div className="flex items-center gap-1.5 text-sm font-semibold text-[#FAFAFA]">
                  <Star
                    className="h-4 w-4 fill-[#E5D3B3] text-[#E5D3B3]"
                    aria-hidden="true"
                  />
                  <span className="font-mono-num">
                    {listing.freelancer.avgRating.toFixed(1)}
                  </span>
                </div>
              )}
            </div>

            {listing.freelancer.reviews.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-[#242429] bg-[#18181C] p-5 text-sm text-[#A1A1AA]">
                No reviews yet—be the first neighbor to book and leave a 30-second review.
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {listing.freelancer.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-[#242429] bg-[#18181C] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#FAFAFA]">
                          {rev.reviewer.name}
                        </p>
                        <p className="text-xs text-[#71717A]">
                          {rev.reviewer.neighborhood} •{" "}
                          {new Date(rev.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="font-mono-num flex items-center gap-3 text-xs text-[#A1A1AA]">
                        <span className="inline-flex items-center gap-1 text-[#FAFAFA]">
                          <Star
                            className="h-3.5 w-3.5 fill-[#E5D3B3] text-[#E5D3B3]"
                            aria-hidden="true"
                          />
                          {rev.rating}/5
                        </span>
                        <span>Punctuality {rev.punctualityRating}/5</span>
                        <span>Value {rev.valueRating}/5</span>
                      </div>
                    </div>
                    <p className="mt-2.5 text-sm text-[#A1A1AA]">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Sticky Booking & Contact Panel */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-xl border border-[#242429] bg-[#111114] p-6">
            <div className="flex items-baseline justify-between">
              <div>
                <span className="font-mono-num text-2xl font-semibold text-[#FAFAFA]">
                  {formatINR(listing.basePrice)}
                </span>
                <span className="ml-1 text-xs text-[#71717A]">/ {unitLabel}</span>
              </div>
              <span className="font-mono-num text-xs text-[#E5D3B3]">
                {listing.freelancer.completedGigs} gigs done
              </span>
            </div>

            <div className="mt-5 space-y-4 rounded-xl border border-[#242429] bg-[#18181C] p-4">
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-[#FAFAFA]">
                  <label htmlFor="calc-qty">Sessions / Hours</label>
                  <span className="font-mono-num">{quantity}</span>
                </div>
                <input
                  id="calc-qty"
                  type="range"
                  min={1}
                  max={8}
                  step={1}
                  value={quantity}
                  style={
                    {
                      "--range-pct": `${((quantity - 1) / 7) * 100}%`,
                    } as React.CSSProperties
                  }
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="nearcraft-range mt-2.5 w-full"
                />
              </div>

              {listing.supportsRecurring && (
                <div className="space-y-2.5 border-t border-[#242429] pt-3">
                  <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-medium text-[#FAFAFA]">
                    <span>Recurring Series (10% off)</span>
                    <input
                      type="checkbox"
                      checked={isRecurring}
                      onChange={(e) => setIsRecurring(e.target.checked)}
                      className="h-4 w-4 accent-[#E5D3B3]"
                    />
                  </label>

                  {isRecurring && (
                    <AppSelect
                      ariaLabel="Recurring frequency"
                      value={recurrenceRule}
                      onChange={(val) =>
                        setRecurrenceRule(val as "WEEKLY" | "BIWEEKLY" | "MONTHLY")
                      }
                      options={[
                        { value: "WEEKLY", label: "Weekly" },
                        { value: "BIWEEKLY", label: "Bi-Weekly" },
                        { value: "MONTHLY", label: "Monthly" },
                      ]}
                      className="h-10 text-xs font-medium"
                    />
                  )}
                </div>
              )}

              <div className="flex items-center justify-between border-t border-[#242429] pt-3">
                <span className="text-xs font-medium text-[#A1A1AA]">
                  Estimated Total
                </span>
                <span className="font-mono-num text-xl font-semibold text-[#FAFAFA]">
                  {formatINR(calculatedTotal)}
                </span>
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={() => void handleOpenChat()}
                disabled={openingChat}
                className="btn-tactile flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#242429] bg-[#18181C] text-xs font-semibold text-[#FAFAFA] hover:border-[#E5D3B3]/40 disabled:opacity-60"
              >
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
                {openingChat ? "Opening Thread..." : "Message & Negotiate"}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    setAuthModalOpen(true);
                    return;
                  }
                  setBookingModalOpen(true);
                }}
                className="btn-tactile flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#E5D3B3] text-xs font-semibold text-[#09090B] hover:bg-[#FAFAFA]"
              >
                <Calendar className="h-4 w-4" aria-hidden="true" />
                Request Booking
              </button>
            </div>

            <p className="mt-4 flex items-center gap-2 text-xs text-[#71717A]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#E5D3B3]" aria-hidden="true" />
              Pay on meet or direct UPI—zero platform markups.
            </p>
          </div>
        </aside>
      </div>

      {/* Booking Confirmation Modal */}
      <AnimatePresence>
        {bookingModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-modal-title"
            onClick={() => setBookingModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.2, ease: [0.23, 1, 0.32, 1] } }}
              exit={{ opacity: 0, scale: 0.97, y: 4, transition: { duration: 0.14, ease: [0.23, 1, 0.32, 1] } }}
              className="w-full max-w-md rounded-xl border border-[#242429] bg-[#111114] p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2
                    id="booking-modal-title"
                    className="text-xl font-semibold text-[#FAFAFA]"
                  >
                    Confirm Booking Request
                  </h2>
                  <p className="mt-1 text-xs text-[#A1A1AA]">
                    {listing.title} with {listing.freelancer.user.name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBookingModalOpen(false)}
                  aria-label="Close booking dialog"
                  className="btn-tactile flex h-9 w-9 items-center justify-center rounded-lg border border-[#242429] bg-[#18181C] text-[#A1A1AA]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleRequestBooking} className="mt-4 space-y-3.5">
                <div>
                  <label
                    htmlFor="booking-date"
                    className="block text-xs font-medium text-[#A1A1AA]"
                  >
                    Preferred Date & Time
                  </label>
                  <input
                    id="booking-date"
                    type="datetime-local"
                    required
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="mt-1 h-11 w-full rounded-xl border border-[#242429] bg-[#18181C] px-3 text-sm text-[#FAFAFA]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="booking-location"
                    className="block text-xs font-medium text-[#A1A1AA]"
                  >
                    Meetup Location / Note
                  </label>
                  <input
                    id="booking-location"
                    type="text"
                    required
                    value={locationNote}
                    onChange={(e) => setLocationNote(e.target.value)}
                    placeholder="e.g. Client's home, Jamia Millia café, or Online"
                    className="mt-1 h-11 w-full rounded-xl border border-[#242429] bg-[#18181C] px-3 text-sm text-[#FAFAFA]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="booking-payment"
                    className="block text-xs font-medium text-[#A1A1AA]"
                  >
                    Payment Preference
                  </label>
                  <div className="mt-1">
                    <AppSelect
                      id="booking-payment"
                      ariaLabel="Payment Preference"
                      value={paymentMethod}
                      onChange={(val) =>
                        setPaymentMethod(
                          val as "PAY_ON_MEET" | "UPI_DIRECT" | "PLATFORM_ESCROW_MOCK"
                        )
                      }
                      options={[
                        { value: "PAY_ON_MEET", label: "Pay on Meet" },
                        { value: "UPI_DIRECT", label: "Direct UPI" },
                        { value: "PLATFORM_ESCROW_MOCK", label: "Escrow Hold" },
                      ]}
                      className="h-11"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-[#242429] bg-[#18181C] px-3.5 py-2.5 text-xs">
                  <span className="font-medium text-[#A1A1AA]">
                    Agreed Total (
                    {isRecurring ? RECURRENCE_LABELS[recurrenceRule] : "One-Time"})
                  </span>
                  <span className="font-mono-num text-base font-semibold text-[#E5D3B3]">
                    {formatINR(calculatedTotal)}
                  </span>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setBookingModalOpen(false)}
                    className="btn-tactile h-10 rounded-lg border border-[#242429] px-4 text-xs font-medium text-[#A1A1AA]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingBooking}
                    className="btn-tactile h-10 rounded-lg bg-[#E5D3B3] px-5 text-xs font-semibold text-[#09090B] hover:bg-[#FAFAFA] disabled:opacity-60"
                  >
                    {submittingBooking ? "Sending..." : "Send Booking Request"}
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
