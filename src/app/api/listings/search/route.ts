import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { haversineDistanceKm } from "@/lib/geo";
import { DEFAULT_LOCATION } from "@/lib/neighborhoods";

export async function GET(request: Request) {
  const startTime = performance.now();

  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const category = (searchParams.get("category") || "").trim();
    const lat = Number(searchParams.get("lat") || DEFAULT_LOCATION.latitude);
    const lng = Number(searchParams.get("lng") || DEFAULT_LOCATION.longitude);
    const radiusKm = Math.max(0.5, Math.min(50, Number(searchParams.get("radiusKm") || 5)));
    const maxPriceParam = searchParams.get("maxPrice");
    const maxPrice = maxPriceParam ? Number(maxPriceParam) : null;
    const meetsInPerson = searchParams.get("meetsInPerson") === "true";
    const supportsRecurring = searchParams.get("supportsRecurring") === "true";
    const newTalentOnly = searchParams.get("newTalentOnly") === "true";
    const sort = searchParams.get("sort") || "recommended";

    const [rawListings, benchmarks] = await Promise.all([
      prisma.serviceListing.findMany({
        where: {
          isActive: true,
          ...(category && category !== "All" ? { category } : {}),
          ...(supportsRecurring ? { supportsRecurring: true } : {}),
          ...(maxPrice && !Number.isNaN(maxPrice) ? { basePrice: { lte: maxPrice } } : {}),
          freelancer: {
            ...(meetsInPerson ? { meetsInPerson: true } : {}),
          },
        },
        include: {
          freelancer: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  neighborhood: true,
                  latitude: true,
                  longitude: true,
                  avatarUrl: true,
                },
              },
            },
          },
        },
      }),
      prisma.pricingBenchmark.findMany(),
    ]);

    const benchmarkMap = new Map(benchmarks.map((b) => [b.category, b]));

    const enriched = rawListings
      .map((item) => {
        const u = item.freelancer.user;
        const distanceKm = haversineDistanceKm(lat, lng, u.latitude, u.longitude);
        const isNewTalent =
          item.freelancer.isNewSeller || item.freelancer.reviewCount < 3;

        const haystack = [
          item.title,
          item.description,
          item.category,
          item.tags,
          u.name,
          u.neighborhood,
          item.freelancer.headline,
        ]
          .join(" ")
          .toLowerCase();

        let keywordScore = 0;
        if (q) {
          const tokens = q.split(/\s+/).filter(Boolean);
          const allMatch = tokens.every((t) => haystack.includes(t));
          if (!allMatch) return null;

          if (item.title.toLowerCase().includes(q)) keywordScore += 40;
          if (item.tags.toLowerCase().includes(q)) keywordScore += 25;
          if (item.category.toLowerCase().includes(q)) keywordScore += 15;
          keywordScore += tokens.length * 5;
        }

        if (distanceKm > radiusKm) return null;
        if (newTalentOnly && !isNewTalent) return null;

        const proximityScore = Math.max(0, 35 - distanceKm * 3);
        const qualityScore = item.freelancer.avgRating * 8 + Math.min(10, item.freelancer.reviewCount);
        const relevanceScore = keywordScore + proximityScore + qualityScore;

        const benchmark = benchmarkMap.get(item.category) ?? null;

        return {
          id: item.id,
          title: item.title,
          category: item.category,
          description: item.description,
          pricingType: item.pricingType,
          basePrice: item.basePrice,
          supportsRecurring: item.supportsRecurring,
          tags: item.tags.split(",").map((t) => t.trim()).filter(Boolean),
          portfolioUrls: JSON.parse(item.portfolioUrls || "[]") as string[],
          createdAt: item.createdAt,
          distanceKm,
          isNewTalent,
          boostedNewTalent: false,
          relevanceScore,
          benchmark: benchmark
            ? {
                unit: benchmark.unit,
                localMinPrice: benchmark.localMinPrice,
                localMedianPrice: benchmark.localMedianPrice,
                localMaxPrice: benchmark.localMaxPrice,
                proAgencyAvgPrice: benchmark.proAgencyAvgPrice,
              }
            : null,
          freelancer: {
            id: item.freelancer.id,
            userId: u.id,
            name: u.name,
            neighborhood: u.neighborhood,
            avatarUrl: u.avatarUrl,
            headline: item.freelancer.headline,
            isNewSeller: item.freelancer.isNewSeller,
            completedGigs: item.freelancer.completedGigs,
            avgRating: item.freelancer.avgRating,
            reviewCount: item.freelancer.reviewCount,
            responseTimeMins: item.freelancer.responseTimeMins,
            meetsInPerson: item.freelancer.meetsInPerson,
            offersRemote: item.freelancer.offersRemote,
          },
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    let ordered = [...enriched];

    if (sort === "nearest") {
      ordered.sort((a, b) => a.distanceKm - b.distanceKm);
    } else if (sort === "price_asc") {
      ordered.sort((a, b) => a.basePrice - b.basePrice || a.distanceKm - b.distanceKm);
    } else if (sort === "rating") {
      ordered.sort(
        (a, b) =>
          b.freelancer.avgRating - a.freelancer.avgRating ||
          b.freelancer.reviewCount - a.freelancer.reviewCount ||
          a.distanceKm - b.distanceKm
      );
    } else if (newTalentOnly) {
      ordered.sort((a, b) => b.relevanceScore - a.relevanceScore);
      ordered = ordered.map((item) => ({ ...item, boostedNewTalent: true }));
    } else {
      // M6 Fair-Boost Algorithm: reserve slots #3 (idx 2) and #8 (idx 7) per 10 slots (20%)
      const establishedPool = enriched
        .filter((x) => !x.isNewTalent)
        .sort((a, b) => b.relevanceScore - a.relevanceScore);
      const newTalentPool = enriched
        .filter((x) => x.isNewTalent)
        .sort((a, b) => b.relevanceScore - a.relevanceScore);

      const interleaved: typeof ordered = [];
      let eIdx = 0;
      let nIdx = 0;
      const total = enriched.length;

      for (let slot = 0; slot < total; slot++) {
        const mod10 = slot % 10;
        const isBoostSlot = mod10 === 2 || mod10 === 7;

        if (isBoostSlot && nIdx < newTalentPool.length) {
          interleaved.push({ ...newTalentPool[nIdx++], boostedNewTalent: true });
        } else if (eIdx < establishedPool.length) {
          interleaved.push(establishedPool[eIdx++]);
        } else if (nIdx < newTalentPool.length) {
          interleaved.push({ ...newTalentPool[nIdx++], boostedNewTalent: true });
        }
      }

      ordered = interleaved;
    }

    const topSlice = ordered.slice(0, 10);
    const newTalentInTop = topSlice.filter((x) => x.isNewTalent).length;
    const newSellerSharePercent =
      topSlice.length > 0 ? Math.round((newTalentInTop / topSlice.length) * 100) : 0;

    const latencyMs = Math.max(1, Math.round((performance.now() - startTime) * 10) / 10);

    return NextResponse.json({
      listings: ordered,
      totalCount: ordered.length,
      latencyMs,
      newSellerSharePercent,
      center: { lat, lng, radiusKm },
    });
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
