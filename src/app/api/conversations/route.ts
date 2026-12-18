import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { haversineDistanceKm } from "@/lib/geo";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [{ clientId: user.id }, { freelancerId: user.id }],
      },
      orderBy: { updatedAt: "desc" },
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
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    const unreadCounts = await prisma.message.groupBy({
      by: ["conversationId"],
      where: {
        isRead: false,
        senderId: { not: user.id },
        conversationId: { in: conversations.map((c) => c.id) },
      },
      _count: { _all: true },
    });

    const unreadMap = new Map(
      unreadCounts.map((u) => [u.conversationId, u._count._all])
    );

    const enriched = conversations.map((conv) => {
      const otherParty = conv.clientId === user.id ? conv.freelancer : conv.client;
      const distanceKm = haversineDistanceKm(
        user.latitude,
        user.longitude,
        otherParty.latitude,
        otherParty.longitude
      );
      return {
        id: conv.id,
        clientId: conv.clientId,
        freelancerId: conv.freelancerId,
        listing: conv.listing,
        otherParty: {
          ...otherParty,
          distanceKm,
        },
        lastMessage: conv.messages[0] ?? null,
        unreadCount: unreadMap.get(conv.id) ?? 0,
        updatedAt: conv.updatedAt,
      };
    });

    return NextResponse.json({ conversations: enriched });
  } catch (error) {
    console.error("List conversations error:", error);
    return NextResponse.json({ error: "Failed to load conversations" }, { status: 500 });
  }
}

const createConversationSchema = z.object({
  freelancerId: z.string().optional(),
  clientId: z.string().optional(),
  listingId: z.string().optional(),
  initialMessage: z.string().trim().optional(),
});

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in or pick a Demo Role to start chatting." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = createConversationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid conversation payload" }, { status: 400 });
    }

    const resolvedClientId = parsed.data.clientId || user.id;
    const resolvedFreelancerId = parsed.data.freelancerId || user.id;

    if (resolvedClientId === resolvedFreelancerId) {
      return NextResponse.json(
        { error: "You cannot start a conversation with yourself." },
        { status: 400 }
      );
    }

    const existing = await prisma.conversation.findFirst({
      where: {
        clientId: resolvedClientId,
        freelancerId: resolvedFreelancerId,
        ...(parsed.data.listingId ? { listingId: parsed.data.listingId } : {}),
      },
    });

    let conversation = existing;
    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          clientId: resolvedClientId,
          freelancerId: resolvedFreelancerId,
          listingId: parsed.data.listingId ?? null,
        },
      });
    }

    if (parsed.data.initialMessage) {
      await prisma.$transaction([
        prisma.message.create({
          data: {
            conversationId: conversation.id,
            senderId: user.id,
            content: parsed.data.initialMessage,
            type: "TEXT",
          },
        }),
        prisma.conversation.update({
          where: { id: conversation.id },
          data: { updatedAt: new Date() },
        }),
      ]);
    }

    return NextResponse.json({ conversation }, { status: existing ? 200 : 201 });
  } catch (error) {
    console.error("Create conversation error:", error);
    return NextResponse.json({ error: "Failed to create conversation" }, { status: 500 });
  }
}
