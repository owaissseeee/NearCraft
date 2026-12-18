import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const { id } = await context.params;
    const original = await prisma.booking.findUnique({ where: { id } });

    if (!original) {
      return NextResponse.json({ error: "Original booking not found" }, { status: 404 });
    }

    if (original.clientId !== user.id) {
      return NextResponse.json(
        { error: "Only the client can rebook this session." },
        { status: 403 }
      );
    }

    const nextWeek = new Date(Date.now() + 7 * 86400000);

    const cloned = await prisma.booking.create({
      data: {
        clientId: original.clientId,
        freelancerId: original.freelancerId,
        listingId: original.listingId,
        agreedPrice: original.agreedPrice,
        scheduledDate: nextWeek,
        locationNote: original.locationNote,
        isRecurring: original.isRecurring,
        recurrenceRule: original.recurrenceRule,
        status: "PENDING",
        paymentMethod: original.paymentMethod,
        hasReview: false,
      },
    });

    return NextResponse.json({ booking: cloned }, { status: 201 });
  } catch (error) {
    console.error("Rebook error:", error);
    return NextResponse.json({ error: "Failed to rebook session" }, { status: 500 });
  }
}
