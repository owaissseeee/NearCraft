import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { haversineDistanceKm } from "@/lib/geo";
import { DEFAULT_LOCATION } from "@/lib/neighborhoods";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const lat = Number(searchParams.get("lat") || DEFAULT_LOCATION.latitude);
    const lng = Number(searchParams.get("lng") || DEFAULT_LOCATION.longitude);

    const listing = await prisma.serviceListing.findUnique({
      where: { id },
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
                createdAt: true,
              },
            },
            reviews: {
              orderBy: { createdAt: "desc" },
              include: {
                reviewer: {
                  select: {
                    id: true,
                    name: true,
                    neighborhood: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    const benchmark = await prisma.pricingBenchmark.findUnique({
      where: { category: listing.category },
    });

    const distanceKm = haversineDistanceKm(
      lat,
      lng,
      listing.freelancer.user.latitude,
      listing.freelancer.user.longitude
    );

    const savingsVsAgencyPercent =
      benchmark && benchmark.proAgencyAvgPrice > 0
        ? Math.max(
            0,
            Math.round(
              ((benchmark.proAgencyAvgPrice - listing.basePrice) /
                benchmark.proAgencyAvgPrice) *
                100
            )
          )
        : 0;

    return NextResponse.json({
      listing: {
        ...listing,
        tags: listing.tags.split(",").map((t) => t.trim()).filter(Boolean),
        portfolioUrls: JSON.parse(listing.portfolioUrls || "[]") as string[],
        availability: JSON.parse(listing.freelancer.availabilityJson || "[]") as string[],
        distanceKm,
      },
      benchmark,
      savingsVsAgencyPercent,
    });
  } catch (error) {
    console.error("Get listing error:", error);
    return NextResponse.json({ error: "Failed to load listing" }, { status: 500 });
  }
}

const patchListingSchema = z.object({
  isActive: z.boolean().optional(),
  basePrice: z.number().min(50).max(50000).optional(),
  title: z.string().trim().min(4).optional(),
  description: z.string().trim().min(10).optional(),
  supportsRecurring: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const { id } = await context.params;
    const listing = await prisma.serviceListing.findUnique({
      where: { id },
      include: { freelancer: true },
    });

    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    if (listing.freelancer.userId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = patchListingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid listing update" },
        { status: 400 }
      );
    }

    const updated = await prisma.serviceListing.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json({ listing: updated });
  } catch (error) {
    console.error("Update listing error:", error);
    return NextResponse.json({ error: "Failed to update listing" }, { status: 500 });
  }
}
