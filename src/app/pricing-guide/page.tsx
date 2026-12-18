"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Calculator, CheckCircle2, Compass, Repeat } from "lucide-react";
import { AppSelect } from "@/components/AppSelect";
import { SERVICE_CATEGORIES, formatINR } from "@/lib/categories";

interface BenchmarkRow {
  id: string;
  category: string;
  unit: string;
  localMinPrice: number;
  localMedianPrice: number;
  localMaxPrice: number;
  proAgencyAvgPrice: number;
  sampleSize: number;
}

interface EstimateResult {
  category: string;
  unit: string;
  hoursOrSessions: number;
  isRecurring: boolean;
  recurringDiscountPercent: number;
  localMinPrice: number;
  localMedianPrice: number;
  localMaxPrice: number;
  proAgencyAvgPrice: number;
  sampleSize: number;
  estimatedMin: number;
  estimatedMedian: number;
  estimatedMax: number;
  agencyTotal: number;
  estimatedSavings: number;
  savingsPercent: number;
}

export default function PricingGuidePage() {
  const [category, setCategory] = useState<string>("Music & Lessons");
  const [customCategory, setCustomCategory] = useState("");
  const [hoursOrSessions, setHoursOrSessions] = useState(2);
  const [isRecurring, setIsRecurring] = useState(false);

  const [benchmarks, setBenchmarks] = useState<BenchmarkRow[]>([]);
  const [estimate, setEstimate] = useState<EstimateResult | null>(null);
  const [loading, setLoading] = useState(true);

  const effectiveCategory =
    category === "Other" ? customCategory.trim() || "Other" : category;

  const fetchEstimate = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        category: effectiveCategory,
        hoursOrSessions: String(hoursOrSessions),
        isRecurring: String(isRecurring),
      });
      const res = await fetch(`/api/pricing/estimate?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok) {
        setBenchmarks(data.benchmarks ?? []);
        setEstimate(data.estimate ?? null);
      }
    } finally {
      setLoading(false);
    }
  }, [effectiveCategory, hoursOrSessions, isRecurring]);

  useEffect(() => {
    void fetchEstimate();
  }, [fetchEstimate]);

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      <div className="max-w-2xl">
        <h1 className="font-serif-editorial text-4xl tracking-tight text-[#FAFAFA] sm:text-4xl">
          Pre-Chat{" "}
          <span className="font-serif-editorial italic text-[#A1A1AA]">
            Price Estimator
          </span>
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
          Know fair neighborhood hobbyist rates before you send a message. Benchmarked
          against local providers and commercial agency quotes.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-[#242429] bg-[#111114] p-6 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
            <Calculator className="h-4 w-4 text-[#E5D3B3]" aria-hidden="true" />
            Estimate Your Budget
          </div>

          <div className="mt-5 space-y-5">
            <div>
              <label
                htmlFor="est-category"
                className="block text-xs font-medium text-[#A1A1AA]"
              >
                Service Category
              </label>
              <div className="mt-1.5">
                <AppSelect
                  id="est-category"
                  ariaLabel="Service Category"
                  value={category}
                  onChange={setCategory}
                  options={SERVICE_CATEGORIES.map((c) => ({ value: c, label: c }))}
                  className="h-11 font-medium"
                />
              </div>
            </div>

            {category === "Other" && (
              <div>
                <label
                  htmlFor="est-custom-cat"
                  className="block text-xs font-medium text-[#E5D3B3]"
                >
                  Custom Skill / Service Name
                </label>
                <input
                  id="est-custom-cat"
                  type="text"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="e.g. Arabic Calligraphy, AC Tune-up..."
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#E5D3B3]/30 bg-[#18181C] px-3 text-sm text-[#FAFAFA]"
                />
              </div>
            )}

            <div>
              <div className="flex items-center justify-between text-xs font-medium text-[#FAFAFA]">
                <label htmlFor="est-qty">Quantity (hours / sessions)</label>
                <span className="font-mono-num rounded-lg border border-[#242429] bg-[#18181C] px-2.5 py-0.5 text-[#E5D3B3]">
                  {hoursOrSessions}
                </span>
              </div>
              <input
                id="est-qty"
                type="range"
                min={1}
                max={10}
                step={1}
                value={hoursOrSessions}
                style={
                  {
                    "--range-pct": `${((hoursOrSessions - 1) / 9) * 100}%`,
                  } as React.CSSProperties
                }
                onChange={(e) => setHoursOrSessions(Number(e.target.value))}
                className="nearcraft-range mt-3 w-full"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#242429] bg-[#18181C] p-3.5">
              <span className="flex items-center gap-2 text-xs font-medium text-[#FAFAFA]">
                <Repeat className="h-4 w-4 text-[#E5D3B3]" aria-hidden="true" />
                Recurring Booking (10% neighbor discount)
              </span>
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="h-4 w-4 accent-[#E5D3B3]"
              />
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-[#242429] bg-[#111114] p-6 lg:col-span-7">
          {loading || !estimate ? (
            <div className="h-60 animate-pulse rounded-xl bg-[#18181C]" />
          ) : (
            <motion.div
              key={`${estimate.category}-${hoursOrSessions}-${String(isRecurring)}`}
              initial={{ opacity: 0.72, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-semibold text-[#FAFAFA]">
                    {estimate.category}
                  </h2>
                  <p className="text-xs text-[#71717A]">
                    Based on {estimate.sampleSize} verified neighborhood rates (
                    {estimate.unit})
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5D3B3]/30 bg-[#E5D3B3]/10 px-3 py-1 text-xs font-medium text-[#E5D3B3]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Save ~{estimate.savingsPercent}% vs. Agencies
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[#242429] bg-[#18181C] p-4">
                  <p className="text-xs font-medium text-[#A1A1AA]">Neighborhood Min</p>
                  <p className="font-mono-num mt-1 text-2xl font-semibold text-[#FAFAFA]">
                    {formatINR(estimate.estimatedMin)}
                  </p>
                  <p className="text-[11px] text-[#71717A]">
                    {formatINR(estimate.localMinPrice)} {estimate.unit}
                  </p>
                </div>

                <div className="rounded-xl border border-[#E5D3B3]/35 bg-[#18181C] p-4">
                  <p className="text-xs font-medium text-[#E5D3B3]">Fair Local Median</p>
                  <p className="font-mono-num mt-1 text-2xl font-semibold text-[#FAFAFA]">
                    {formatINR(estimate.estimatedMedian)}
                  </p>
                  <p className="text-[11px] text-[#A1A1AA]">
                    {isRecurring ? "Includes 10% recurring rate" : "Most common quote"}
                  </p>
                </div>

                <div className="rounded-xl border border-[#242429] bg-[#18181C] p-4">
                  <p className="text-xs font-medium text-[#A1A1AA]">Neighborhood Max</p>
                  <p className="font-mono-num mt-1 text-2xl font-semibold text-[#FAFAFA]">
                    {formatINR(estimate.estimatedMax)}
                  </p>
                  <p className="text-[11px] text-[#71717A]">
                    {formatINR(estimate.localMaxPrice)} {estimate.unit}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-col justify-between gap-4 rounded-xl border border-[#242429] bg-[#18181C] p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs text-[#A1A1AA]">
                    Estimated Savings vs. Agencies ({formatINR(estimate.agencyTotal)})
                  </p>
                  <p className="font-mono-num mt-0.5 text-xl font-semibold text-[#E5D3B3]">
                    You save {formatINR(estimate.estimatedSavings)}
                  </p>
                </div>

                <Link
                  href={`/?category=${encodeURIComponent(estimate.category)}&maxPrice=${Math.min(
                    2500,
                    Math.max(300, Math.round(estimate.localMedianPrice))
                  )}#directory`}
                  className="btn-tactile flex h-11 items-center justify-center gap-2 rounded-lg bg-[#E5D3B3] px-5 text-xs font-semibold text-[#09090B] hover:bg-[#FAFAFA]"
                >
                  <Compass className="h-4 w-4" aria-hidden="true" />
                  Find Locals in This Budget
                </Link>
              </div>
            </motion.div>
          )}
        </section>
      </div>

      <section className="mt-8 rounded-xl border border-[#242429] bg-[#111114] p-6">
        <h2 className="text-lg font-semibold text-[#FAFAFA]">
          All Neighborhood Category Benchmarks
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#242429] text-xs font-medium text-[#71717A]">
                <th className="py-3 pr-4">Category</th>
                <th className="py-3 pr-4">Unit</th>
                <th className="py-3 pr-4">Local Min</th>
                <th className="py-3 pr-4">Local Median</th>
                <th className="py-3 pr-4">Local Max</th>
                <th className="py-3 pr-4">Agency Avg</th>
                <th className="py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {benchmarks.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-[#242429] transition-colors hover:bg-[#18181C]/60 last:border-b-0"
                >
                  <td className="py-3.5 pr-4 font-medium text-[#FAFAFA]">
                    {row.category}
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-[#A1A1AA]">{row.unit}</td>
                  <td className="font-mono-num py-3.5 pr-4 text-[#A1A1AA]">
                    {formatINR(row.localMinPrice)}
                  </td>
                  <td className="font-mono-num py-3.5 pr-4 font-semibold text-[#E5D3B3]">
                    {formatINR(row.localMedianPrice)}
                  </td>
                  <td className="font-mono-num py-3.5 pr-4 text-[#A1A1AA]">
                    {formatINR(row.localMaxPrice)}
                  </td>
                  <td className="font-mono-num py-3.5 pr-4 text-[#71717A] line-through">
                    {formatINR(row.proAgencyAvgPrice)}
                  </td>
                  <td className="py-3.5">
                    <button
                      type="button"
                      onClick={() => setCategory(row.category)}
                      className="text-xs font-medium text-[#E5D3B3] hover:underline"
                    >
                      Calculate
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
