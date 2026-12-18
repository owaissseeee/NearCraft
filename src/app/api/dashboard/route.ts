import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const [activeBookings, unreadMessages, pendingReviews, profile, recentBookings] =
      await Promise.all([
        prisma.booking.count({
          where: {
            OR: [{ clientId: user.id }, { freelancerId: user.id }],
            status: { in: ["PENDING", "CONFIRMED"] },
          },
        }),
        prisma.message.count({
          where: {
            isRead: false,
            senderId: { not: user.id },
            conversation: {
              OR: [{ clientId: user.id }, { freelancerId: user.id }],
            },
          },
        }),
        prisma.booking.count({
          where: {
            clientId: user.id,
            status: "COMPLETED",
            hasReview: false,
          },
        }),
        prisma.freelancerProfile.findUnique({
          where: { userId: user.id },
          include: {
            listings: {
              orderBy: { createdAt: "desc" },
            },
          },
        }),
        prisma.booking.findMany({
          where: {
            OR: [{ clientId: user.id }, { freelancerId: user.id }],
          },
          orderBy: { createdAt: "desc" },
          take: 5,
          include: {
            listing: { select: { title: true, category: true } },
            client: { select: { name: true } },
            freelancer: { select: { name: true } },
          },
        }),
      ]);

    return NextResponse.json({
      user,
      stats: {
        activeBookings,
        unreadMessages,
        pendingReviews,
        avgRating: profile?.avgRating ?? 0,
        reviewCount: profile?.reviewCount ?? 0,
        completedGigs: profile?.completedGigs ?? 0,
        isNewSeller: profile?.isNewSeller ?? false,
        boostRemainingGigs: profile
          ? Math.max(0, 5 - profile.completedGigs)
          : 0,
      },
      profile,
      listings: profile?.listings ?? [],
      recentBookings,
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return NextResponse.json({ error: "Failed to load dashboard" }, { status: 500 });
  }
}
