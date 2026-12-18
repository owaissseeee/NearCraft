import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ user: null, unreadCount: 0, pendingReviewCount: 0 });
    }

    const [unreadCount, pendingReviewCount] = await Promise.all([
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
    ]);

    return NextResponse.json({ user, unreadCount, pendingReviewCount });
  } catch (error) {
    console.error("Auth me error:", error);
    return NextResponse.json({ user: null, unreadCount: 0, pendingReviewCount: 0 });
  }
}
