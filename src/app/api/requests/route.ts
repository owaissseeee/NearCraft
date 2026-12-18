import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { haversineDistanceKm } from "@/lib/geo";
import { DEFAULT_LOCATION } from "@/lib/neighborhoods";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = (searchParams.get("category") || "").trim();
    const lat = Number(searchParams.get("lat") || DEFAULT_LOCATION.latitude);
    const lng = Number(searchParams.get("lng") || DEFAULT_LOCATION.longitude);
    const maxRadius = searchParams.get("radiusKm")
      ? Number(searchParams.get("radiusKm"))
      : null;

    const requests = await prisma.localRequest.findMany({
      where: {
        status: "OPEN",
        ...(category && category !== "All" ? { category } : {}),
      },
      orderBy: { createdAt: "desc" },
      include: {
        client: {
          select: { id: true, name: true, neighborhood: true },
        },
      },
    });

    const enriched = requests
      .map((req) => ({
        ...req,
        distanceKm: haversineDistanceKm(lat, lng, req.latitude, req.longitude),
      }))
      .filter((r) => (maxRadius ? r.distanceKm <= maxRadius : true));

    return NextResponse.json({ requests: enriched });
  } catch (error) {
    console.error("List requests error:", error);
    return NextResponse.json({ error: "Failed to load local requests" }, { status: 500 });
  }
}

const createRequestSchema = z.object({
  category: z.string().trim().min(2, "Category is required").max(50),
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(120),
  description: z.string().trim().min(10, "Describe what you need (10+ characters)").max(800),
  budgetMax: z.number().min(50, "Budget must be at least ₹50").max(50000),
  neighborhood: z.string().trim().min(2),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  radiusKm: z.number().min(0.5).max(50).default(5),
});

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in or pick a Demo Role to post a request." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = createRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request details" },
        { status: 400 }
      );
    }

    const localRequest = await prisma.localRequest.create({
      data: {
        clientId: user.id,
        category: parsed.data.category,
        title: parsed.data.title,
        description: parsed.data.description,
        budgetMax: parsed.data.budgetMax,
        neighborhood: parsed.data.neighborhood,
        latitude: parsed.data.latitude,
        longitude: parsed.data.longitude,
        radiusKm: parsed.data.radiusKm,
        status: "OPEN",
      },
      include: {
        client: {
          select: { id: true, name: true, neighborhood: true },
        },
      },
    });

    return NextResponse.json({ request: localRequest }, { status: 201 });
  } catch (error) {
    console.error("Create request error:", error);
    return NextResponse.json({ error: "Failed to post request" }, { status: 500 });
  }
}
