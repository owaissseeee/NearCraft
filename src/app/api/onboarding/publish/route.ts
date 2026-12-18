import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const onboardingSchema = z.object({
  headline: z.string().trim().min(5, "Headline must be at least 5 characters").max(120),
  bio: z.string().trim().min(10, "Tell neighbors a little more (10+ characters)").max(600),
  category: z.string().trim().min(2, "Select or enter a category").max(50),
  title: z.string().trim().min(5, "Service title must be at least 5 characters").max(100),
  description: z.string().trim().min(15, "Service description must be at least 15 characters").max(1000),
  pricingType: z.enum(["HOURLY", "FIXED", "PER_SESSION"]),
  basePrice: z.number().min(50, "Minimum base price is ₹50").max(50000),
  neighborhood: z.string().trim().min(2),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  serviceRadiusKm: z.number().min(0.5).max(50),
  meetsInPerson: z.boolean(),
  offersRemote: z.boolean().optional(),
  supportsRecurring: z.boolean(),
  tags: z.string().optional(),
  onboardingDurationSec: z.number().min(1).max(3600).optional(),
});

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in or pick a Demo Role before publishing." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = onboardingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid onboarding input" },
        { status: 400 }
      );
    }

    const data = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      const nextRole = user.role === "CLIENT" ? "BOTH" : user.role;

      await tx.user.update({
        where: { id: user.id },
        data: {
          role: nextRole,
          neighborhood: data.neighborhood,
          latitude: data.latitude,
          longitude: data.longitude,
        },
      });

      const existingProfile = await tx.freelancerProfile.findUnique({
        where: { userId: user.id },
      });

      const profile = existingProfile
        ? await tx.freelancerProfile.update({
            where: { id: existingProfile.id },
            data: {
              headline: data.headline,
              bio: data.bio,
              serviceRadiusKm: data.serviceRadiusKm,
              meetsInPerson: data.meetsInPerson,
              offersRemote: data.offersRemote ?? existingProfile.offersRemote,
            },
          })
        : await tx.freelancerProfile.create({
            data: {
              userId: user.id,
              headline: data.headline,
              bio: data.bio,
              isHobbyist: true,
              isNewSeller: true,
              completedGigs: 0,
              avgRating: 0,
              reviewCount: 0,
              responseTimeMins: 15,
              serviceRadiusKm: data.serviceRadiusKm,
              meetsInPerson: data.meetsInPerson,
              offersRemote: data.offersRemote ?? false,
              availabilityJson: JSON.stringify(["Weekdays Evening", "Weekend Mornings"]),
            },
          });

      const listing = await tx.serviceListing.create({
        data: {
          freelancerId: profile.id,
          title: data.title,
          category: data.category,
          description: data.description,
          pricingType: data.pricingType,
          basePrice: data.basePrice,
          supportsRecurring: data.supportsRecurring,
          tags:
            data.tags && data.tags.trim().length > 0
              ? data.tags
              : `${data.category.toLowerCase()}, ${data.neighborhood.toLowerCase()}`,
          portfolioUrls: "[]",
          isActive: true,
        },
      });

      return { profile, listing };
    });

    return NextResponse.json(
      {
        profile: result.profile,
        listing: result.listing,
        liveUrl: `/listings/${result.listing.id}`,
        onboardingDurationSec: data.onboardingDurationSec ?? 45,
        m6BoostActive: result.profile.isNewSeller,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Onboarding publish error:", error);
    return NextResponse.json({ error: "Failed to publish listing" }, { status: 500 });
  }
}
