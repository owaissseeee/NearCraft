import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const bookings = await prisma.booking.findMany({
      where: {
        OR: [{ clientId: user.id }, { freelancerId: user.id }],
      },
      orderBy: [{ scheduledDate: "asc" }, { createdAt: "desc" }],
      include: {
        client: {
          select: { id: true, name: true, neighborhood: true },
        },
        freelancer: {
          select: { id: true, name: true, neighborhood: true },
        },
        listing: {
          select: {
            id: true,
            title: true,
            category: true,
            pricingType: true,
            freelancerId: true,
          },
        },
        review: true,
      },
    });

    return NextResponse.json({ bookings, currentUserId: user.id });
  } catch (error) {
    console.error("List bookings error:", error);
    return NextResponse.json({ error: "Failed to load bookings" }, { status: 500 });
  }
}

const createBookingSchema = z.object({
  listingId: z.string().min(1),
  agreedPrice: z.number().min(50).max(100000),
  scheduledDate: z.string().min(1),
  locationNote: z.string().trim().min(3, "Add a meetup location or note"),
  isRecurring: z.boolean().default(false),
  recurrenceRule: z.enum(["NONE", "WEEKLY", "BIWEEKLY", "MONTHLY"]).default("NONE"),
  paymentMethod: z
    .enum(["PAY_ON_MEET", "UPI_DIRECT", "PLATFORM_ESCROW_MOCK"])
    .default("PAY_ON_MEET"),
});

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in or pick a Demo Role to book." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid booking details" },
        { status: 400 }
      );
    }

    const listing = await prisma.serviceListing.findUnique({
      where: { id: parsed.data.listingId },
      include: { freelancer: true },
    });

    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    if (listing.freelancer.userId === user.id) {
      return NextResponse.json(
        { error: "You cannot book your own listing." },
        { status: 400 }
      );
    }

    const scheduledDate = new Date(parsed.data.scheduledDate);
    if (Number.isNaN(scheduledDate.getTime())) {
      return NextResponse.json({ error: "Invalid scheduled date" }, { status: 400 });
    }

    const booking = await prisma.booking.create({
      data: {
        clientId: user.id,
        freelancerId: listing.freelancer.userId,
        listingId: listing.id,
        agreedPrice: parsed.data.agreedPrice,
        scheduledDate,
        locationNote: parsed.data.locationNote,
        isRecurring: parsed.data.isRecurring && parsed.data.recurrenceRule !== "NONE",
        recurrenceRule: parsed.data.isRecurring ? parsed.data.recurrenceRule : "NONE",
        status: "PENDING",
        paymentMethod: parsed.data.paymentMethod,
      },
      include: {
        listing: { select: { title: true } },
        freelancer: { select: { name: true } },
      },
    });

    return NextResponse.json({ booking }, { status: 201 });
  } catch (error) {
    console.error("Create booking error:", error);
    return NextResponse.json({ error: "Failed to create booking" }, { status: 500 });
  }
}
