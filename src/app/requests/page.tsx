"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { MapPin, Megaphone, MessageSquare, Plus } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { RequestModal } from "@/components/RequestModal";
import { SERVICE_CATEGORIES, formatINR } from "@/lib/categories";
import { formatDistanceLabel } from "@/lib/geo";

interface LocalRequestItem {
  id: string;
  clientId: string;
  category: string;
  title: string;
  description: string;
  budgetMax: number;
  neighborhood: string;
  radiusKm: number;
  distanceKm: number;
  createdAt: string;
  client: {
    id: string;
    name: string;
    neighborhood: string;
  };
}

export default function RequestsPage() {
  const router = useRouter();
  const { user, location, setAuthModalOpen, showToast } = useApp();

  const [requests, setRequests] = useState<LocalRequestItem[]>([]);
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [offeringId, setOfferingId] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        lat: String(location.latitude),
        lng: String(location.longitude),
      });
      if (category !== "All") params.set("category", category);

      const res = await fetch(`/api/requests?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setRequests(data.requests ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [location.latitude, location.longitude, category]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const handleOfferHelp = async (req: LocalRequestItem) => {
    if (!user) {
      setAuthModalOpen(true);
      showToast("Sign in or pick a Demo Role to respond to requests", "error");
      return;
    }
    if (user.id === req.clientId) {
      showToast("This is your own request", "error");
      return;
    }

    setOfferingId(req.id);
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: req.clientId,
          freelancerId: user.id,
          initialMessage: `Hi ${req.client.name.split(" ")[0]}! I saw your local request "${req.title}" in ${req.neighborhood} and would love to help within your ${formatINR(req.budgetMax)} budget.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not open chat", "error");
        return;
      }
      router.push(`/messages?conv=${data.conversation.id}`);
    } finally {
      setOfferingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-serif-editorial text-4xl tracking-tight text-[#FAFAFA]">
            Local Requests Board
          </h1>
          <p className="mt-1.5 text-sm text-[#A1A1AA]">
            Neighbors looking for a specific skill nearby—offer to help directly in chat.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!user) {
              setAuthModalOpen(true);
              return;
            }
            setModalOpen(true);
          }}
          className="btn-tactile flex h-10 items-center justify-center gap-2 rounded-lg bg-[#E5D3B3] px-5 text-xs font-semibold text-[#09090B] hover:bg-[#FAFAFA]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Post a Request
        </button>
      </div>

      <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-1">
        {["All", ...SERVICE_CATEGORIES].map((c) => {
          const active = category === c;
          return (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`btn-tactile relative shrink-0 rounded-lg border px-4 py-2 text-xs font-medium ${
                active
                  ? "border-transparent text-[#09090B]"
                  : "border-[#242429] bg-[#111114] text-[#A1A1AA] hover:border-[#E5D3B3]/40 hover:text-[#FAFAFA]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="requests-cat-pill"
                  transition={{ type: "spring", stiffness: 440, damping: 34 }}
                  className="absolute inset-0 rounded-lg bg-[#E5D3B3]"
                />
              )}
              <span className="relative z-10">{c === "All" ? "All Requests" : c}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="h-44 animate-pulse rounded-xl border border-[#242429] bg-[#111114]" />
          <div className="h-44 animate-pulse rounded-xl border border-[#242429] bg-[#111114]" />
        </div>
      ) : requests.length === 0 ? (
        <div className="mt-8 rounded-xl border border-[#242429] bg-[#111114] p-10 text-center">
          <Megaphone className="mx-auto h-7 w-7 text-[#71717A]" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-[#FAFAFA]">
            No open requests in this category yet.
          </p>
        </div>
      ) : (
        <motion.div layout className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <AnimatePresence mode="popLayout">
          {requests.map((req, idx) => (
            <motion.article
              key={req.id}
              layout
              initial={{ opacity: 0, y: 12, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              whileHover={{
                y: -5,
                transition: { type: "spring", stiffness: 380, damping: 24 },
              }}
              transition={{
                duration: 0.22,
                delay: Math.min(idx * 0.035, 0.18),
                ease: [0.23, 1, 0.32, 1],
              }}
              className="card-editorial flex flex-col justify-between rounded-xl border border-[#242429] bg-[#111114] p-5"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-lg border border-[#242429] bg-[#18181C] px-2.5 py-0.5 text-[11px] font-medium text-[#A1A1AA]">
                    {req.category}
                  </span>
                  <span className="font-mono-num inline-flex items-center gap-1 rounded-lg border border-[#242429] bg-[#18181C] px-2.5 py-0.5 text-[11px] text-[#FAFAFA]">
                    <MapPin className="h-3 w-3 text-[#E5D3B3]" aria-hidden="true" />
                    {req.neighborhood} • {formatDistanceLabel(req.distanceKm)}
                  </span>
                </div>

                <h2 className="mt-3.5 text-lg font-semibold tracking-tight text-[#FAFAFA]">
                  {req.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#A1A1AA]">
                  {req.description}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#242429] pt-4">
                <div>
                  <p className="text-xs text-[#71717A]">
                    Posted by <strong className="text-[#FAFAFA]">{req.client.name}</strong>
                  </p>
                  <p className="font-mono-num text-sm font-semibold text-[#E5D3B3]">
                    Up to {formatINR(req.budgetMax)} • {req.radiusKm} km
                  </p>
                </div>

                <button
                  type="button"
                  disabled={offeringId === req.id}
                  onClick={() => void handleOfferHelp(req)}
                  className="btn-tactile flex h-10 items-center gap-1.5 rounded-lg bg-[#E5D3B3] px-4 text-xs font-semibold text-[#09090B] hover:bg-[#FAFAFA] disabled:opacity-60"
                >
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  {offeringId === req.id ? "Opening Chat..." : "Offer to Help"}
                </button>
              </div>
            </motion.article>
          ))}
          </AnimatePresence>
        </motion.div>
      )}

      <RequestModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={() => void loadRequests()}
        defaultCategory={category !== "All" ? category : "Music & Lessons"}
      />
    </div>
  );
}
