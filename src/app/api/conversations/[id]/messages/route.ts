import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { haversineDistanceKm } from "@/lib/geo";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const { id } = await context.params;
    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            neighborhood: true,
            latitude: true,
            longitude: true,
          },
        },
        freelancer: {
          select: {
            id: true,
            name: true,
            neighborhood: true,
            latitude: true,
            longitude: true,
          },
        },
        listing: {
          select: {
            id: true,
            title: true,
            basePrice: true,
            pricingType: true,
            category: true,
            supportsRecurring: true,
          },
        },
      },
    });

    if (!conversation) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    if (conversation.clientId !== user.id && conversation.freelancerId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const now = new Date();
    await prisma.message.updateMany({
      where: {
        conversationId: id,
        senderId: { not: user.id },
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: now,
      },
    });

    const messages = await prisma.message.findMany({
      where: { conversationId: id },
      orderBy: { createdAt: "asc" },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    const otherParty =
      conversation.clientId === user.id ? conversation.freelancer : conversation.client;
    const distanceKm = haversineDistanceKm(
      user.latitude,
      user.longitude,
      otherParty.latitude,
      otherParty.longitude
    );

    return NextResponse.json({
      conversation: {
        id: conversation.id,
        clientId: conversation.clientId,
        freelancerId: conversation.freelancerId,
        listing: conversation.listing,
        otherParty: {
          ...otherParty,
          distanceKm,
        },
      },
      messages,
    });
  } catch (error) {
    console.error("Get messages error:", error);
    return NextResponse.json({ error: "Failed to load messages" }, { status: 500 });
  }
}

const sendMessageSchema = z.object({
  content: z.string().trim().min(1, "Message cannot be empty").max(2000),
  type: z.enum(["TEXT", "QUOTE_CARD"]).default("TEXT"),
  quotePrice: z.number().min(50).max(50000).optional(),
  quoteFrequency: z.enum(["ONE_TIME", "WEEKLY", "BIWEEKLY", "MONTHLY"]).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const { id } = await context.params;
    const conversation = await prisma.conversation.findUnique({ where: { id } });
    if (!conversation) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    if (conversation.clientId !== user.id && conversation.freelancerId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = sendMessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid message" },
        { status: 400 }
      );
    }

    const isQuote = parsed.data.type === "QUOTE_CARD";
    if (isQuote && conversation.freelancerId !== user.id) {
      return NextResponse.json(
        { error: "Only the freelancer in this thread can send a custom quote." },
        { status: 403 }
      );
    }
    if (isQuote && (!parsed.data.quotePrice || !parsed.data.quoteFrequency)) {
      return NextResponse.json(
        { error: "Quote price and frequency are required." },
        { status: 400 }
      );
    }

    const [message] = await prisma.$transaction([
      prisma.message.create({
        data: {
          conversationId: id,
          senderId: user.id,
          content: parsed.data.content,
          type: parsed.data.type,
          quotePrice: isQuote ? parsed.data.quotePrice : null,
          quoteFrequency: isQuote ? parsed.data.quoteFrequency : null,
          quoteStatus: isQuote ? "PENDING" : null,
          isRead: false,
        },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
      prisma.conversation.update({
        where: { id },
        data: { updatedAt: new Date() },
      }),
    ]);

    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    console.error("Send message error:", error);
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}
