"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  CheckCheck,
  FileText,
  MapPin,
  Send,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { DemoRoleGate } from "@/components/DemoRoleGate";
import { AppSelect } from "@/components/AppSelect";
import { formatINR, RECURRENCE_LABELS } from "@/lib/categories";
import { formatDistanceLabel } from "@/lib/geo";

interface ConversationSummary {
  id: string;
  clientId: string;
  freelancerId: string;
  listing: {
    id: string;
    title: string;
    basePrice: number;
    pricingType: string;
    supportsRecurring: boolean;
  } | null;
  otherParty: {
    id: string;
    name: string;
    neighborhood: string;
    distanceKm: number;
  };
  lastMessage: {
    content: string;
    type: string;
    createdAt: string;
  } | null;
  unreadCount: number;
  updatedAt: string;
}

interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  type: "TEXT" | "QUOTE_CARD" | "SYSTEM";
  quotePrice?: number | null;
  quoteFrequency?: "ONE_TIME" | "WEEKLY" | "BIWEEKLY" | "MONTHLY" | null;
  quoteStatus?: "PENDING" | "ACCEPTED" | "DECLINED" | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
  sender?: { id: string; name: string };
}

function MessagesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, authLoading, refreshAuth, showToast } = useApp();
  const userId = user?.id ?? null;

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeConv, setActiveConv] = useState<ConversationSummary | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [mobileShowFeed, setMobileShowFeed] = useState(false);

  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quotePrice, setQuotePrice] = useState(450);
  const [quoteFrequency, setQuoteFrequency] = useState<
    "ONE_TIME" | "WEEKLY" | "BIWEEKLY" | "MONTHLY"
  >("WEEKLY");
  const [quoteNote, setQuoteNote] = useState("");
  const [quoteBusyId, setQuoteBusyId] = useState<string | null>(null);

  const feedEndRef = useRef<HTMLDivElement>(null);
  const appliedParamConvRef = useRef<string | null>(null);
  const activeSelectedRef = useRef<string | null>(null);
  activeSelectedRef.current = selectedId;

  const paramConv = searchParams.get("conv");

  const loadConversations = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await fetch("/api/conversations", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      const list = (data.conversations ?? []) as ConversationSummary[];
      setConversations(list);

      if (
        paramConv &&
        appliedParamConvRef.current !== paramConv &&
        list.some((c) => c.id === paramConv)
      ) {
        appliedParamConvRef.current = paramConv;
        setSelectedId(paramConv);
        setMobileShowFeed(true);
        return;
      }

      setSelectedId((current) => {
        if (current && list.some((c) => c.id === current)) return current;
        return list[0]?.id ?? null;
      });
    } finally {
      setLoadingList(false);
    }
  }, [userId, paramConv]);

  const loadMessages = useCallback(
    async (convId: string) => {
      if (!userId) return;
      const res = await fetch(`/api/conversations/${convId}/messages`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (activeSelectedRef.current !== convId) return;
      setActiveConv((prev) => ({
        ...(prev ?? {
          id: convId,
          clientId: data.conversation.clientId,
          freelancerId: data.conversation.freelancerId,
          listing: data.conversation.listing,
          otherParty: data.conversation.otherParty,
          lastMessage: null,
          unreadCount: 0,
          updatedAt: new Date().toISOString(),
        }),
        ...data.conversation,
      }));
      setMessages(data.messages ?? []);
      setConversations((prev) =>
        prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c))
      );
    },
    [userId]
  );

  useEffect(() => {
    appliedParamConvRef.current = null;
    setSelectedId(null);
    setActiveConv(null);
    setMessages([]);
  }, [userId]);

  useEffect(() => {
    if (userId) {
      void loadConversations();
    }
  }, [userId, loadConversations]);

  useEffect(() => {
    if (!selectedId || !userId) return;
    void loadMessages(selectedId).then(() => {
      void refreshAuth();
    });

    const interval = setInterval(() => {
      void loadMessages(selectedId);
    }, 1500);
    return () => clearInterval(interval);
  }, [selectedId, userId, loadMessages, refreshAuth]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-10">
        <div className="h-96 animate-pulse rounded-xl border border-[#242429] bg-[#111114]" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="px-5">
        <DemoRoleGate
          title="Open your neighborhood messages"
          description="Sign in with Client Demo to accept Arjun's pending Quote Card, or switch to Top Freelancer to send custom offers."
        />
      </div>
    );
  }

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !draft.trim() || sending) return;

    const text = draft.trim();
    const optimisticId = `temp-${Date.now()}`;
    const optimisticMsg: ChatMessage = {
      id: optimisticId,
      conversationId: selectedId,
      senderId: user.id,
      content: text,
      type: "TEXT",
      isRead: false,
      createdAt: new Date().toISOString(),
      sender: { id: user.id, name: user.name },
    };

    setMessages((prev) => [...prev, optimisticMsg]);
    setDraft("");
    setSending(true);

    try {
      const res = await fetch(`/api/conversations/${selectedId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text, type: "TEXT" }),
      });
      if (res.ok) {
        await loadMessages(selectedId);
        await loadConversations();
      } else {
        setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
        showToast("Failed to send message", "error");
      }
    } finally {
      setSending(false);
    }
  };

  const handleSendQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    setSending(true);
    try {
      const res = await fetch(`/api/conversations/${selectedId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content:
            quoteNote.trim() ||
            `Custom ${RECURRENCE_LABELS[quoteFrequency]} offer for ${activeConv?.listing?.title ?? "local session"
            }.`,
          type: "QUOTE_CARD",
          quotePrice: Number(quotePrice),
          quoteFrequency,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not send quote", "error");
        return;
      }
      setQuoteOpen(false);
      setQuoteNote("");
      await loadMessages(selectedId);
      showToast("Custom Quote Card sent", "success");
    } finally {
      setSending(false);
    }
  };

  const handleQuoteDecision = async (
    messageId: string,
    action: "ACCEPT" | "DECLINE"
  ) => {
    if (!selectedId) return;
    setQuoteBusyId(messageId);
    try {
      const res = await fetch(`/api/messages/${messageId}/quote`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Quote action failed", "error");
        return;
      }
      await loadMessages(selectedId);
      if (action === "ACCEPT") {
        showToast("Quote accepted and Booking confirmed", "success");
      } else {
        showToast("Quote declined", "success");
      }
    } finally {
      setQuoteBusyId(null);
    }
  };

  const isFreelancerInThread = activeConv?.freelancerId === user.id;
  const isClientInThread = activeConv?.clientId === user.id;

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
      <div className="grid min-h-[72dvh] grid-cols-1 overflow-hidden rounded-xl border border-[#242429] bg-[#111114] lg:grid-cols-12">
        {/* Left Sidebar (hidden on mobile when viewing active chat thread) */}
        <aside
          className={`border-b border-[#242429] bg-[#09090B]/50 lg:col-span-4 lg:block lg:border-r lg:border-b-0 ${
            mobileShowFeed ? "hidden" : "block"
          }`}
        >
          <div className="border-b border-[#242429] px-5 py-4">
            <h1 className="text-base font-semibold text-[#FAFAFA]">
              Messages & Quotes
            </h1>
            <p className="text-xs text-[#71717A]">
              Direct neighbor chat with live read receipts
            </p>
          </div>

          {loadingList ? (
            <div className="p-5 text-xs text-[#A1A1AA]">Loading threads...</div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-[#FAFAFA]">No conversations yet</p>
              <p className="mt-1.5 text-xs text-[#A1A1AA]">
                Open any local listing and tap Quick Chat to negotiate directly.
              </p>
              <Link
                href="/#directory"
                className="btn-tactile mt-4 inline-flex h-9 items-center rounded-lg bg-[#E5D3B3] px-4 text-xs font-semibold text-[#09090B]"
              >
                Explore Nearby
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {conversations.map((conv) => {
                const selected = conv.id === selectedId;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      appliedParamConvRef.current = conv.id;
                      setSelectedId(conv.id);
                      setMobileShowFeed(true);
                      router.replace(`/messages?conv=${conv.id}`, { scroll: false });
                    }}
                    className={`relative flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                      selected ? "bg-[#18181C]" : "hover:bg-[#18181C]/60"
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="active-thread-bar"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        className="absolute inset-y-0 left-0 w-0.5 bg-[#E5D3B3]"
                      />
                    )}
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#242429] bg-[#111114] text-xs font-semibold text-[#FAFAFA]">
                      {conv.otherParty.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-[#FAFAFA]">
                          {conv.otherParty.name}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="font-mono-num rounded-lg bg-[#E5D3B3] px-2 py-0.5 text-[10px] font-semibold text-[#09090B]">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                      {conv.listing && (
                        <p className="truncate text-[11px] font-medium text-[#E5D3B3]">
                          {conv.listing.title}
                        </p>
                      )}
                      {conv.lastMessage && (
                        <p className="mt-0.5 truncate text-xs text-[#71717A]">
                          {conv.lastMessage.content}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right Chat Window */}
        <section
          className={`flex-col lg:col-span-8 lg:flex ${
            mobileShowFeed ? "flex" : "hidden"
          }`}
        >
          {!activeConv ? (
            <div className="flex flex-1 items-center justify-center p-8 text-sm text-[#A1A1AA]">
              Select a conversation to view messages.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#242429] px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMobileShowFeed(false)}
                    aria-label="Back to conversations"
                    className="btn-tactile flex h-9 w-9 items-center justify-center rounded-lg border border-[#242429] bg-[#18181C] text-[#FAFAFA] lg:hidden"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <div>
                    <h2 className="text-base font-semibold text-[#FAFAFA]">
                      {activeConv.otherParty.name}
                    </h2>
                    <p className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                      <MapPin className="h-3.5 w-3.5 text-[#E5D3B3]" aria-hidden="true" />
                      {activeConv.otherParty.neighborhood} •{" "}
                      {formatDistanceLabel(activeConv.otherParty.distanceKm)}
                    </p>
                  </div>
                </div>

                {activeConv.listing && (
                  <Link
                    href={`/listings/${activeConv.listing.id}`}
                    className="btn-tactile inline-flex items-center gap-1.5 rounded-lg border border-[#242429] bg-[#18181C] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#E5D3B3]/40"
                  >
                    <span className="max-w-[200px] truncate">
                      {activeConv.listing.title}
                    </span>
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </Link>
                )}
              </div>

              <div className="max-h-[54dvh] flex-1 overflow-y-auto bg-[#09090B]/40 p-5">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={selectedId ?? "empty"}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                    className="space-y-3"
                  >
                {messages.map((msg) => {
                  const mine = msg.senderId === user.id;

                  if (msg.type === "SYSTEM") {
                    return (
                      <div key={msg.id} className="flex justify-center">
                        <div className="rounded-lg border border-[#E5D3B3]/25 bg-[#E5D3B3]/10 px-4 py-1.5 text-xs font-medium text-[#E5D3B3]">
                          {msg.content}{" "}
                          <Link href="/bookings" className="underline">
                            View in Bookings
                          </Link>
                        </div>
                      </div>
                    );
                  }

                  if (msg.type === "QUOTE_CARD") {
                    const pending = msg.quoteStatus === "PENDING";
                    const accepted = msg.quoteStatus === "ACCEPTED";
                    return (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.18 }}
                        className={`flex ${mine ? "justify-end" : "justify-start"}`}
                      >
                        <div className="w-full max-w-sm rounded-xl border border-[#242429] bg-[#18181C] p-4">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FAFAFA]">
                              <FileText className="h-3.5 w-3.5 text-[#E5D3B3]" aria-hidden="true" />
                              Custom Quote Offer
                            </span>
                            <span
                              className={`rounded-lg px-2.5 py-0.5 text-[10px] font-semibold ${
                                accepted
                                  ? "bg-[#E5D3B3]/15 text-[#E5D3B3]"
                                  : msg.quoteStatus === "DECLINED"
                                    ? "bg-red-500/15 text-red-300"
                                    : "bg-white/[0.08] text-[#E5D3B3]"
                              }`}
                            >
                              {msg.quoteStatus}
                            </span>
                          </div>

                          <div className="mt-2.5 flex items-baseline gap-2">
                            <span className="font-mono-num text-2xl font-semibold text-[#FAFAFA]">
                              {formatINR(msg.quotePrice ?? 0)}
                            </span>
                            <span className="text-xs text-[#A1A1AA]">
                              •{" "}
                              {RECURRENCE_LABELS[msg.quoteFrequency ?? "ONE_TIME"] ??
                                "One-Time"}
                            </span>
                          </div>

                          <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">
                            {msg.content}
                          </p>

                          {pending && isClientInThread && (
                            <div className="mt-3.5 grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                disabled={quoteBusyId === msg.id}
                                onClick={() => void handleQuoteDecision(msg.id, "ACCEPT")}
                                className="btn-tactile flex h-9 items-center justify-center gap-1 rounded-lg bg-[#E5D3B3] text-xs font-semibold text-[#09090B] hover:bg-[#FAFAFA] disabled:opacity-60"
                              >
                                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                                Accept & Book
                              </button>
                              <button
                                type="button"
                                disabled={quoteBusyId === msg.id}
                                onClick={() => void handleQuoteDecision(msg.id, "DECLINE")}
                                className="btn-tactile flex h-9 items-center justify-center rounded-lg border border-[#242429] bg-[#111114] text-xs font-medium text-[#A1A1AA] hover:text-red-300"
                              >
                                Decline
                              </button>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    );
                  }

                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                      className={`flex flex-col ${
                        mine ? "origin-bottom-right items-end" : "origin-bottom-left items-start"
                      }`}
                    >
                      <div
                        className={`max-w-md rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                          mine
                            ? "bg-[#E5D3B3] text-[#09090B]"
                            : "border border-[#242429] bg-[#18181C] text-[#FAFAFA]"
                        }`}
                      >
                        {msg.content}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#71717A]">
                        <span className="font-mono-num">
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        {mine && (
                          <span className="inline-flex items-center gap-0.5">
                            {msg.isRead && msg.readAt ? (
                              <>
                                <CheckCheck
                                  className="h-3.5 w-3.5 text-[#E5D3B3]"
                                  aria-hidden="true"
                                />
                                <span>
                                  Read at{" "}
                                  {new Date(msg.readAt).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                              </>
                            ) : (
                              <>
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Delivered</span>
                              </>
                            )}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
                <div ref={feedEndRef} />
                  </motion.div>
                </AnimatePresence>
              </div>

              {quoteOpen && isFreelancerInThread && (
                <form
                  onSubmit={handleSendQuote}
                  className="border-t border-[#242429] bg-[#18181C] p-4"
                >
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div>
                      <label
                        htmlFor="q-price"
                        className="block text-[11px] font-medium text-[#A1A1AA]"
                      >
                        Quote Price (₹)
                      </label>
                      <input
                        id="q-price"
                        type="number"
                        min={50}
                        max={50000}
                        required
                        value={quotePrice}
                        onChange={(e) => setQuotePrice(Number(e.target.value))}
                        className="font-mono-num mt-1 h-10 w-full rounded-xl border border-[#242429] bg-[#111114] px-3 text-sm text-[#FAFAFA]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="q-freq"
                        className="block text-[11px] font-medium text-[#A1A1AA]"
                      >
                        Frequency
                      </label>
                      <div className="mt-1">
                        <AppSelect
                          id="q-freq"
                          ariaLabel="Frequency"
                          value={quoteFrequency}
                          onChange={(val) =>
                            setQuoteFrequency(
                              val as "ONE_TIME" | "WEEKLY" | "BIWEEKLY" | "MONTHLY"
                            )
                          }
                          options={[
                            { value: "ONE_TIME", label: "One-Time" },
                            { value: "WEEKLY", label: "Weekly" },
                            { value: "BIWEEKLY", label: "Bi-Weekly" },
                            { value: "MONTHLY", label: "Monthly" },
                          ]}
                          className="h-10"
                        />
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="q-note"
                        className="block text-[11px] font-medium text-[#A1A1AA]"
                      >
                        Scope Note
                      </label>
                      <input
                        id="q-note"
                        type="text"
                        value={quoteNote}
                        onChange={(e) => setQuoteNote(e.target.value)}
                        placeholder="Includes materials..."
                        className="mt-1 h-10 w-full rounded-xl border border-[#242429] bg-[#111114] px-3 text-sm text-[#FAFAFA]"
                      />
                    </div>
                  </div>
                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setQuoteOpen(false)}
                      className="h-9 rounded-lg border border-[#242429] px-3.5 text-xs font-medium text-[#A1A1AA]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={sending}
                      className="btn-tactile h-9 rounded-lg bg-[#E5D3B3] px-4 text-xs font-semibold text-[#09090B]"
                    >
                      Send Quote Card
                    </button>
                  </div>
                </form>
              )}

              <form
                onSubmit={handleSendText}
                className="flex flex-wrap items-center gap-2 border-t border-[#242429] bg-[#111114] p-3.5"
              >
                {isFreelancerInThread && (
                  <button
                    type="button"
                    onClick={() => setQuoteOpen((v) => !v)}
                    className="btn-tactile flex h-11 items-center gap-1.5 rounded-lg border border-[#E5D3B3]/35 bg-[#18181C] px-3.5 text-xs font-medium text-[#E5D3B3]"
                  >
                    <FileText className="h-4 w-4" aria-hidden="true" />
                    Send Custom Quote
                  </button>
                )}

                <label htmlFor="chat-input" className="sr-only">
                  Write a message
                </label>
                <input
                  id="chat-input"
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      void handleSendText(e);
                    }
                  }}
                  placeholder="Write a message to negotiate timing or meetup spot..."
                  className="h-11 min-w-[200px] flex-1 rounded-lg border border-[#242429] bg-[#18181C] px-4 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-white/[0.24]"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  className="btn-tactile flex h-11 items-center gap-1.5 rounded-lg bg-[#E5D3B3] px-5 text-xs font-semibold text-[#09090B] hover:bg-[#FAFAFA] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  Send
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-5 py-10 text-sm text-[#A1A1AA]">
          Loading messages...
        </div>
      }
    >
      <MessagesContent />
    </Suspense>
  );
}
