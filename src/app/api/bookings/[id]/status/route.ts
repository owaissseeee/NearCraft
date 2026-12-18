import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const statusSchema = z.object({
  status: z.enum(["CONFIRMED", "COMPLETED", "CANCELLED"]),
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
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        listing: { include: { freelancer: true } },
      },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    if (booking.clientId !== user.id && booking.freelancerId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const nextStatus = parsed.data.status;

    if (nextStatus === "CONFIRMED" && booking.freelancerId !== user.id) {
      return NextResponse.json(
        { error: "Only the freelancer can confirm a pending booking." },
        { status: 403 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.booking.update({
        where: { id },
        data: { status: nextStatus },
      });

      if (nextStatus === "COMPLETED" && booking.status !== "COMPLETED") {
        const profile = booking.listing.freelancer;
        const newCompleted = profile.completedGigs + 1;
        await tx.freelancerProfile.update({
          where: { id: profile.id },
          data: {
            completedGigs: newCompleted,
            isNewSeller: newCompleted < 5,
          },
        });
      }

      return result;
    });

    return NextResponse.json({ booking: updated });
  } catch (error) {
    console.error("Booking status error:", error);
    return NextResponse.json({ error: "Failed to update booking status" }, { status: 500 });
  }
}
