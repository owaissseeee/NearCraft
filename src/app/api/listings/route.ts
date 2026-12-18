import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const createListingSchema = z.object({
  title: z.string().trim().min(4, "Title must be at least 4 characters"),
  category: z.string().trim().min(2, "Category is required").max(50),
  description: z.string().trim().min(10, "Description must be at least 10 characters"),
  pricingType: z.enum(["HOURLY", "FIXED", "PER_SESSION"]),
  basePrice: z.number().min(50, "Price must be at least ₹50").max(50000),
  supportsRecurring: z.boolean().default(true),
  tags: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const profile = await prisma.freelancerProfile.findUnique({
      where: { userId: user.id },
    });
    if (!profile) {
      return NextResponse.json(
        { error: "Complete onboarding first before adding services." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = createListingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid listing payload" },
        { status: 400 }
      );
    }

    const listing = await prisma.serviceListing.create({
      data: {
        freelancerId: profile.id,
        title: parsed.data.title,
        category: parsed.data.category,
        description: parsed.data.description,
        pricingType: parsed.data.pricingType,
        basePrice: parsed.data.basePrice,
        supportsRecurring: parsed.data.supportsRecurring,
        tags: parsed.data.tags || parsed.data.category.toLowerCase(),
        portfolioUrls: "[]",
        isActive: true,
      },
    });

    return NextResponse.json({ listing }, { status: 201 });
  } catch (error) {
    console.error("Create listing error:", error);
    return NextResponse.json({ error: "Failed to create listing" }, { status: 500 });
  }
}
