import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category") || "Music & Lessons";
    const hoursOrSessions = Math.max(1, Math.min(20, Number(searchParams.get("hoursOrSessions") || 1)));
    const isRecurring = searchParams.get("isRecurring") === "true";

    const benchmarks = await prisma.pricingBenchmark.findMany({
      orderBy: { category: "asc" },
    });

    const selected = benchmarks.find((b) => b.category === category) ?? {
      id: "custom-fallback",
      category,
      unit: "per session",
      localMinPrice: 300,
      localMedianPrice: 550,
      localMaxPrice: 950,
      proAgencyAvgPrice: 1150,
      sampleSize: 18,
    };

    const discountMultiplier = isRecurring ? 0.9 : 1;
    const estimatedMin = Math.round(selected.localMinPrice * hoursOrSessions * discountMultiplier);
    const estimatedMedian = Math.round(selected.localMedianPrice * hoursOrSessions * discountMultiplier);
    const estimatedMax = Math.round(selected.localMaxPrice * hoursOrSessions * discountMultiplier);
    const agencyTotal = Math.round(selected.proAgencyAvgPrice * hoursOrSessions);
    const estimatedSavings = Math.max(0, agencyTotal - estimatedMedian);
    const savingsPercent =
      agencyTotal > 0 ? Math.round((estimatedSavings / agencyTotal) * 100) : 0;

    return NextResponse.json({
      benchmarks,
      estimate: {
        category: selected.category,
        unit: selected.unit,
        hoursOrSessions,
        isRecurring,
        recurringDiscountPercent: isRecurring ? 10 : 0,
        localMinPrice: selected.localMinPrice,
        localMedianPrice: selected.localMedianPrice,
        localMaxPrice: selected.localMaxPrice,
        proAgencyAvgPrice: selected.proAgencyAvgPrice,
        sampleSize: selected.sampleSize,
        estimatedMin,
        estimatedMedian,
        estimatedMax,
        agencyTotal,
        estimatedSavings,
        savingsPercent,
      },
    });
  } catch (error) {
    console.error("Pricing estimate error:", error);
    return NextResponse.json({ error: "Failed to compute estimate" }, { status: 500 });
  }
}
