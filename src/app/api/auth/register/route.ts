import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";
import { DEFAULT_LOCATION, NEIGHBORHOOD_PRESETS } from "@/lib/neighborhoods";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  neighborhood: z.string().trim().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid registration details" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const preset =
      NEIGHBORHOOD_PRESETS.find((n) => n.name === parsed.data.neighborhood) ??
      DEFAULT_LOCATION;

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email,
        passwordHash,
        role: "CLIENT",
        neighborhood: parsed.data.neighborhood || preset.name,
        latitude: parsed.data.latitude ?? preset.latitude,
        longitude: parsed.data.longitude ?? preset.longitude,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        neighborhood: true,
        latitude: true,
        longitude: true,
      },
    });

    await setSessionCookie({ userId: user.id, email: user.email, role: user.role });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json({ error: "Failed to create account" }, { status: 500 });
  }
}
