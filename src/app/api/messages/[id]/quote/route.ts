import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { RecurrenceRule } from "@prisma/client";

const quoteActionSchema = z.object({
  action: z.enum(["ACCEPT", "DECLINE"]),
  scheduledDate: z.string().optional(),
  locationNote: z.string().trim().optional(),
  paymentMethod: z
    .enum(["PAY_ON_MEET", "UPI_DIRECT", "PLATFORM_ESCROW_MOCK"])
    .optional(),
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
    const message = await prisma.message.findUnique({
      where: { id },
      include: {
        conversation: {
          include: {
            freelancer: {
              include: {
                freelancerProfile: {
                  include: {
                    listings: {
                      where: { isActive: true },
                      take: 1,
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!message || message.type !== "QUOTE_CARD") {
      return NextResponse.json({ error: "Quote card not found" }, { status: 404 });
    }

    if (message.conversation.clientId !== user.id) {
      return NextResponse.json(
        { error: "Only the client can accept or decline this quote." },
        { status: 403 }
      );
    }

    if (message.quoteStatus !== "PENDING") {
      return NextResponse.json(
        { error: `This quote has already been ${message.quoteStatus?.toLowerCase()}.` },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = quoteActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid quote action" }, { status: 400 });
    }

    if (parsed.data.action === "DECLINE") {
      const result = await prisma.$transaction(async (tx) => {
        const updatedMessage = await tx.message.update({
          where: { id },
          data: { quoteStatus: "DECLINED" },
        });

        const systemMsg = await tx.message.create({
          data: {
            conversationId: message.conversationId,
            senderId: user.id,
            content: "Quote declined by client. Feel free to send a revised offer.",
            type: "SYSTEM",
            isRead: false,
          },
        });

        await tx.conversation.update({
          where: { id: message.conversationId },
          data: { updatedAt: new Date() },
        });

        return { updatedMessage, systemMsg };
      });

      return NextResponse.json({
        message: result.updatedMessage,
        systemMessage: result.systemMsg,
        booking: null,
      });
    }

    const listingId =
      message.conversation.listingId ??
      message.conversation.freelancer.freelancerProfile?.listings[0]?.id;

    if (!listingId) {
      return NextResponse.json(
        { error: "No active service listing found to attach this booking." },
        { status: 400 }
      );
    }

    const freq = message.quoteFrequency ?? "ONE_TIME";
    const isRecurring = freq !== "ONE_TIME";
    const recurrenceMap: Record<string, RecurrenceRule> = {
      ONE_TIME: RecurrenceRule.NONE,
      WEEKLY: RecurrenceRule.WEEKLY,
      BIWEEKLY: RecurrenceRule.BIWEEKLY,
      MONTHLY: RecurrenceRule.MONTHLY,
    };

    const scheduledDate = parsed.data.scheduledDate
      ? new Date(parsed.data.scheduledDate)
      : new Date(Date.now() + 2 * 86400000);

    const result = await prisma.$transaction(async (tx) => {
      const updatedMessage = await tx.message.update({
        where: { id },
        data: { quoteStatus: "ACCEPTED" },
      });

      const booking = await tx.booking.create({
        data: {
          clientId: message.conversation.clientId,
          freelancerId: message.conversation.freelancerId,
          listingId,
          agreedPrice: message.quotePrice ?? 500,
          scheduledDate,
          locationNote:
            parsed.data.locationNote ||
            `${message.conversation.freelancer.neighborhood} local meetup`,
          isRecurring,
          recurrenceRule: recurrenceMap[freq] ?? RecurrenceRule.NONE,
          status: "CONFIRMED",
          paymentMethod: parsed.data.paymentMethod ?? "PAY_ON_MEET",
        },
      });

      const systemMsg = await tx.message.create({
        data: {
          conversationId: message.conversationId,
          senderId: user.id,
          content: `Quote accepted (₹${Math.round(booking.agreedPrice)} • ${
            isRecurring ? freq.toLowerCase() : "one-time"
          }). Booking #${booking.id.slice(-6)} is confirmed!`,
          type: "SYSTEM",
          isRead: false,
        },
      });

      await tx.conversation.update({
        where: { id: message.conversationId },
        data: { updatedAt: new Date() },
      });

      return { updatedMessage, booking, systemMsg };
    });

    return NextResponse.json({
      message: result.updatedMessage,
      booking: result.booking,
      systemMessage: result.systemMsg,
    });
  } catch (error) {
    console.error("Quote action error:", error);
    return NextResponse.json({ error: "Failed to process quote action" }, { status: 500 });
  }
}
