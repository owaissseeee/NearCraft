import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { DEMO_ACCOUNTS, setSessionCookie } from "@/lib/auth";

const demoSwitchSchema = z.object({
  role: z.enum(["CLIENT", "FREELANCER", "NEW_HOBBYIST"]),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = demoSwitchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid demo role" }, { status: 400 });
    }

    const email = DEMO_ACCOUNTS[parsed.data.role];
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        neighborhood: true,
        latitude: true,
        longitude: true,
        freelancerProfile: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Demo account not found. Please run prisma db seed." },
        { status: 404 }
      );
    }

    await setSessionCookie({ userId: user.id, email: user.email, role: user.role });

    return NextResponse.json({ user, switchedTo: parsed.data.role });
  } catch (error) {
    console.error("Demo switch error:", error);
    return NextResponse.json({ error: "Failed to switch demo role" }, { status: 500 });
  }
}
