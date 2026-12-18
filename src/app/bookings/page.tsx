"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calendar,
  CheckCircle2,
  MapPin,
  MessageSquare,
  Repeat,
  RotateCcw,
  Star,
  X,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { DemoRoleGate } from "@/components/DemoRoleGate";
import {
  PAYMENT_METHOD_LABELS,
  RECURRENCE_LABELS,
  formatINR,
} from "@/lib/categories";

interface BookingItem {
  id: string;
  clientId: string;
  freelancerId: string;
  listingId: string;
  agreedPrice: number;
  scheduledDate: string;
  locationNote: string;
  isRecurring: boolean;
  recurrenceRule: string;
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
  paymentMethod: string;
  hasReview: boolean;
  client: { id: string; name: string; neighborhood: string };
  freelancer: { id: string; name: string; neighborhood: string };
  listing: { id: string; title: string; category: string };
  review?: {
    id: string;
    rating: number;
    comment: string;
  } | null;
}

type BookingTab = "UPCOMING" | "RECURRING" | "COMPLETED" | "CANCELLED";

export default function BookingsPage() {
  const router = useRouter();
  const { user, authLoading, refreshAuth, showToast } = useApp();

  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<BookingTab>("UPCOMING");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [reviewBooking, setReviewBooking] = useState<BookingItem | null>(null);
  const [rating, setRating] = useState(5);
  const [punctualityRating, setPunctualityRating] = useState(5);
  const [valueRating, setValueRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadBookings = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch("/api/bookings", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setBookings(data.bookings ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) void loadBookings();
  }, [user, loadBookings]);

  useEffect(() => {
    if (!reviewBooking) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setReviewBooking(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [reviewBooking]);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-5xl px-5 py-10">
        <div className="h-64 animate-pulse rounded-xl border border-[#242429] bg-[#111114]" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="px-5">
        <DemoRoleGate
          title="Manage your neighborhood bookings"
          description="Sign in as Client Demo to see your recurring piano lesson, pending bike tune-up, and M4 post-gig review prompt."
        />
      </div>
    );
  }

  const pendingReviews = bookings.filter(
    (b) => b.status === "COMPLETED" && !b.hasReview && b.clientId === user.id
  );

  const filteredBookings = bookings.filter((b) => {
    if (tab === "UPCOMING") return b.status === "PENDING" || b.status === "CONFIRMED";
    if (tab === "RECURRING") return b.isRecurring && b.status !== "CANCELLED";
    if (tab === "COMPLETED") return b.status === "COMPLETED";
    return b.status === "CANCELLED";
  });

  const handleStatusChange = async (
    booking: BookingItem,
    status: "CONFIRMED" | "COMPLETED" | "CANCELLED"
  ) => {
    setBusyId(booking.id);
    try {
      const res = await fetch(`/api/bookings/${booking.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Status update failed", "error");
        return;
      }
      await loadBookings();
      await refreshAuth();
      showToast(`Booking marked ${status.toLowerCase()}`, "success");
      if (status === "COMPLETED" && booking.clientId === user.id) {
        setReviewBooking({ ...booking, status: "COMPLETED" });
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleRebook = async (bookingId: string) => {
    setBusyId(bookingId);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/rebook`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not rebook", "error");
        return;
      }
      await loadBookings();
      setTab("UPCOMING");
      showToast("Rebooked for next week", "success");
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenChat = async (booking: BookingItem) => {
    const res = await fetch("/api/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientId: booking.clientId,
        freelancerId: booking.freelancerId,
        listingId: booking.listingId,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      router.push(`/messages?conv=${data.conversation.id}`);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBooking) return;
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: reviewBooking.id,
          rating,
          punctualityRating,
          valueRating,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to submit review", "error");
        return;
      }
      setReviewBooking(null);
      setComment("");
      setRating(5);
      setPunctualityRating(5);
      setValueRating(5);
      await loadBookings();
      await refreshAuth();
      showToast("Review published! Freelancer rating updated.", "success");
    } finally {
      setSubmittingReview(false);
    }
  };

  const STAR_LABELS = ["", "Poor", "Fair", "Good", "Great", "Excellent"];

  const renderStarPicker = (
    label: string,
    value: number,
    onChange: (n: number) => void
  ) => (
    <div>
      <div className="flex items-center justify-between">
        <span className="block text-xs font-medium text-[#A1A1AA]">{label}</span>
        <span className="font-mono-num text-[11px] font-medium text-[#E5D3B3]">
          {value}/5 · {STAR_LABELS[value]}
        </span>
      </div>
      <div className="mt-1.5 flex items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((star) => {
          const active = star <= value;
          return (
            <motion.button
              key={star}
              type="button"
              whileHover={{ scale: 1.12 }}
              whileTap={{ scale: 0.9 }}
              transition={{ type: "spring", stiffness: 500, damping: 28 }}
              onClick={() => onChange(star)}
              aria-label={`${label}: ${star} out of 5`}
              className={`rounded-xl border p-2 transition-colors ${
                active
                  ? "border-[#242429] bg-white/[0.06]"
                  : "border-transparent bg-transparent hover:bg-white/[0.04]"
              }`}
            >
              <Star
                className={`h-5 w-5 transition-colors duration-150 ${
                  active ? "fill-[#E5D3B3] text-[#E5D3B3]" : "text-[#3F3F46]"
                }`}
                aria-hidden="true"
              />
            </motion.button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
      <div>
        <h1 className="font-serif-editorial text-4xl tracking-tight text-[#FAFAFA]">
          Bookings & Recurring Series
        </h1>
        <p className="mt-1.5 text-sm text-[#A1A1AA]">
          Track upcoming sessions, weekly series, and post-gig neighborhood reviews.
        </p>
      </div>

      {/* M4 Pending Review Banner */}
      {pendingReviews.length > 0 && (
        <div className="mt-6 flex flex-col justify-between gap-4 rounded-xl border border-[#E5D3B3]/30 bg-[#18181C] p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-[#FAFAFA]">
              How was {pendingReviews[0].listing.title} with{" "}
              {pendingReviews[0].freelancer.name}?
            </p>
            <p className="mt-0.5 text-xs text-[#A1A1AA]">
              Your quick feedback helps local hobbyists build trust (M4).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReviewBooking(pendingReviews[0])}
            className="btn-tactile flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#E5D3B3] px-4 text-xs font-semibold text-[#09090B] hover:bg-[#FAFAFA]"
          >
            <Star className="h-3.5 w-3.5 fill-[#09090B]" aria-hidden="true" />
            Leave a 30-Second Review
          </button>
        </div>
      )}

      {/* Tabs with smooth spring pill */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-[#242429] pb-3.5">
        {(
          [
            { key: "UPCOMING", label: "Upcoming" },
            { key: "RECURRING", label: "Recurring Series" },
            { key: "COMPLETED", label: "Completed" },
            { key: "CANCELLED", label: "Cancelled" },
          ] as const
        ).map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`btn-tactile relative rounded-lg border px-4 py-2 text-xs font-medium ${
                active
                  ? "border-transparent font-semibold text-[#09090B]"
                  : "border-[#242429] bg-[#111114] text-[#A1A1AA] hover:text-[#FAFAFA]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="booking-tab-pill"
                  transition={{ type: "spring", stiffness: 440, damping: 34 }}
                  className="absolute inset-0 rounded-lg bg-[#E5D3B3]"
                />
              )}
              <span className="relative z-10">{t.label}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="mt-6 space-y-4">
          <div className="h-36 animate-pulse rounded-xl border border-[#242429] bg-[#111114]" />
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="mt-6 rounded-xl border border-[#242429] bg-[#111114] p-10 text-center">
          <Calendar className="mx-auto h-6 w-6 text-[#71717A]" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-[#FAFAFA]">
            No bookings in {tab.toLowerCase()} yet
          </p>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            Explore skilled neighbors nearby to request a one-time or recurring session.
          </p>
        </div>
      ) : (
        <motion.div layout className="mt-5 space-y-4">
          <AnimatePresence mode="popLayout">
          {filteredBookings.map((b, idx) => {
            const isFreelancer = b.freelancerId === user.id;
            const isClient = b.clientId === user.id;
            const otherName = isFreelancer ? b.client.name : b.freelancer.name;

            return (
              <motion.article
                key={b.id}
                layout
                initial={{ opacity: 0, y: 12, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                whileHover={{
                  y: -5,
                  transition: { type: "spring", stiffness: 380, damping: 24 },
                }}
                transition={{
                  duration: 0.22,
                  delay: Math.min(idx * 0.04, 0.2),
                  ease: [0.23, 1, 0.32, 1],
                }}
                className="card-editorial rounded-xl border border-[#242429] bg-[#111114] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-lg px-2.5 py-0.5 text-[11px] font-semibold ${
                          b.status === "CONFIRMED"
                            ? "bg-[#E5D3B3]/15 text-[#E5D3B3]"
                            : b.status === "COMPLETED"
                              ? "bg-white/[0.1] text-[#FAFAFA]"
                              : b.status === "CANCELLED"
                                ? "bg-red-500/15 text-red-300"
                                : "bg-[#E5D3B3]/15 text-[#E5D3B3]"
                        }`}
                      >
                        {b.status}
                      </span>

                      {b.isRecurring && (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-[#E5D3B3]/30 bg-[#18181C] px-2.5 py-0.5 text-[11px] font-medium text-[#E5D3B3]">
                          <Repeat className="h-3 w-3" aria-hidden="true" />
                          {RECURRENCE_LABELS[b.recurrenceRule]}
                        </span>
                      )}

                      <span className="rounded-lg border border-[#242429] bg-[#18181C] px-2.5 py-0.5 text-[11px] text-[#A1A1AA]">
                        {PAYMENT_METHOD_LABELS[b.paymentMethod] || b.paymentMethod}
                      </span>
                    </div>

                    <h2 className="mt-3 text-lg font-semibold tracking-tight text-[#FAFAFA]">
                      {b.listing.title}
                    </h2>
                    <p className="text-xs text-[#A1A1AA]">
                      {isFreelancer ? `Client: ${otherName}` : `With ${otherName}`}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-mono-num text-xl font-semibold text-[#FAFAFA]">
                      {formatINR(b.agreedPrice)}
                    </p>
                    <p className="font-mono-num mt-0.5 flex items-center justify-end gap-1 text-xs text-[#A1A1AA]">
                      <Calendar className="h-3.5 w-3.5 text-[#E5D3B3]" aria-hidden="true" />
                      {new Date(b.scheduledDate).toLocaleString([], {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                  </div>
                </div>

                <p className="mt-3 flex items-center gap-1.5 text-xs text-[#71717A]">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#A1A1AA]" aria-hidden="true" />
                  {b.locationNote}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#242429] pt-3.5">
                  {b.status === "PENDING" && isFreelancer && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => void handleStatusChange(b, "CONFIRMED")}
                        className="btn-tactile h-9 rounded-lg bg-[#E5D3B3] px-4 text-xs font-semibold text-[#09090B]"
                      >
                        Confirm Booking
                      </button>
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => void handleStatusChange(b, "CANCELLED")}
                        className="btn-tactile h-9 rounded-lg border border-[#242429] px-4 text-xs font-medium text-red-300"
                      >
                        Decline
                      </button>
                    </>
                  )}

                  {b.status === "CONFIRMED" && (
                    <button
                      type="button"
                      disabled={busyId === b.id}
                      onClick={() => void handleStatusChange(b, "COMPLETED")}
                      className="btn-tactile flex h-9 items-center gap-1.5 rounded-lg bg-[#E5D3B3] px-4 text-xs font-semibold text-[#09090B]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Mark as Completed
                    </button>
                  )}

                  {(b.status === "PENDING" || b.status === "CONFIRMED") && (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleOpenChat(b)}
                        className="btn-tactile flex h-9 items-center gap-1.5 rounded-lg border border-[#242429] bg-[#18181C] px-3.5 text-xs font-medium text-[#FAFAFA]"
                      >
                        <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                        Open Chat
                      </button>
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => void handleStatusChange(b, "CANCELLED")}
                        className="btn-tactile h-9 rounded-lg border border-[#242429] px-3.5 text-xs font-medium text-[#A1A1AA] hover:text-red-300"
                      >
                        Cancel
                      </button>
                    </>
                  )}

                  {b.status === "COMPLETED" && isClient && (
                    <>
                      {!b.hasReview ? (
                        <button
                          type="button"
                          onClick={() => setReviewBooking(b)}
                          className="btn-tactile flex h-9 items-center gap-1.5 rounded-lg bg-[#E5D3B3] px-4 text-xs font-semibold text-[#09090B]"
                        >
                          <Star className="h-3.5 w-3.5 fill-[#09090B]" aria-hidden="true" />
                          Leave Review
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#E5D3B3]">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Reviewed ({b.review?.rating ?? 5}/5)
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => void handleRebook(b.id)}
                        className="btn-tactile flex h-9 items-center gap-1.5 rounded-lg border border-[#242429] bg-[#18181C] px-4 text-xs font-medium text-[#FAFAFA]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        1-Click Rebook
                      </button>
                    </>
                  )}
                </div>
              </motion.article>
            );
          })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* M4 Post-Gig Review Modal */}
      <AnimatePresence>
        {reviewBooking && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-modal-title"
            onClick={() => setReviewBooking(null)}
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
                    id="review-modal-title"
                    className="text-xl font-semibold text-[#FAFAFA]"
                  >
                    30-Second Neighbor Review
                  </h2>
                  <p className="mt-1 text-xs text-[#A1A1AA]">
                    {reviewBooking.listing.title} with {reviewBooking.freelancer.name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReviewBooking(null)}
                  aria-label="Close review modal"
                  className="btn-tactile flex h-9 w-9 items-center justify-center rounded-lg border border-[#242429] bg-[#18181C] text-[#A1A1AA]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleReviewSubmit} className="mt-5 space-y-4">
                {renderStarPicker("Overall Experience", rating, setRating)}
                {renderStarPicker("Punctuality", punctualityRating, setPunctualityRating)}
                {renderStarPicker("Value for Rate", valueRating, setValueRating)}

                <div>
                  <label
                    htmlFor="review-comment"
                    className="block text-xs font-medium text-[#A1A1AA]"
                  >
                    Quick Note for Neighbors
                  </label>
                  <textarea
                    id="review-comment"
                    rows={3}
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="How did the session go? Was the meetup smooth?"
                    className="mt-1.5 w-full rounded-xl border border-[#242429] bg-[#18181C] p-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setReviewBooking(null)}
                    className="btn-tactile h-10 rounded-lg border border-[#242429] px-4 text-xs font-medium text-[#A1A1AA]"
                  >
                    Later
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="btn-tactile h-10 rounded-lg bg-[#E5D3B3] px-5 text-xs font-semibold text-[#09090B] hover:bg-[#FAFAFA] disabled:opacity-60"
                  >
                    {submittingReview ? "Submitting..." : "Publish Review"}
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
