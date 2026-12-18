import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const reviewSchema = z.object({
  bookingId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  punctualityRating: z.number().int().min(1).max(5),
  valueRating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5, "Please share a quick 5+ character note").max(600),
});

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid review submission" },
        { status: 400 }
      );
    }

    const booking = await prisma.booking.findUnique({
      where: { id: parsed.data.bookingId },
      include: { listing: true },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    if (booking.clientId !== user.id) {
      return NextResponse.json(
        { error: "Only the client for this booking can leave a review." },
        { status: 403 }
      );
    }

    if (booking.status !== "COMPLETED") {
      return NextResponse.json(
        { error: "You can only review a completed booking." },
        { status: 400 }
      );
    }

    if (booking.hasReview) {
      return NextResponse.json(
        { error: "A review has already been submitted for this booking." },
        { status: 409 }
      );
    }

    const freelancerProfileId = booking.listing.freelancerId;

    const result = await prisma.$transaction(async (tx) => {
      const review = await tx.review.create({
        data: {
          bookingId: booking.id,
          reviewerId: user.id,
          freelancerId: freelancerProfileId,
          rating: parsed.data.rating,
          punctualityRating: parsed.data.punctualityRating,
          valueRating: parsed.data.valueRating,
          comment: parsed.data.comment,
        },
      });

      await tx.booking.update({
        where: { id: booking.id },
        data: { hasReview: true },
      });

      const aggregate = await tx.review.aggregate({
        where: { freelancerId: freelancerProfileId },
        _avg: { rating: true },
        _count: { _all: true },
      });

      const avgRating = Math.round((aggregate._avg.rating ?? 0) * 10) / 10;
      const reviewCount = aggregate._count._all;

      const updatedProfile = await tx.freelancerProfile.update({
        where: { id: freelancerProfileId },
        data: {
          avgRating,
          reviewCount,
        },
      });

      return { review, updatedProfile };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("Create review error:", error);
    return NextResponse.json({ error: "Failed to submit review" }, { status: 500 });
  }
}
