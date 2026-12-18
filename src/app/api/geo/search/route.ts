import { NextResponse } from "next/server";
import { NEIGHBORHOOD_PRESETS } from "@/lib/neighborhoods";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();

  const localMatches = NEIGHBORHOOD_PRESETS.filter((p) =>
    q ? `${p.name} ${p.city}`.toLowerCase().includes(q.toLowerCase()) : true
  ).map((p) => ({
    name: p.name,
    subtitle: p.city,
    latitude: p.latitude,
    longitude: p.longitude,
    source: "preset",
  }));

  if (q.length < 3) {
    return NextResponse.json({ results: localMatches });
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=in&limit=6&q=${encodeURIComponent(
        q
      )}`,
      {
        signal: controller.signal,
        headers: { "User-Agent": "NearCraft-Marketplace/1.0" },
        cache: "no-store",
      }
    );
    clearTimeout(timer);

    if (res.ok) {
      const data = (await res.json()) as Array<{
        display_name: string;
        lat: string;
        lon: string;
        name?: string;
        address?: Record<string, string>;
      }>;

      const remoteMatches = data.map((item) => {
        const addr = item.address ?? {};
        const primary =
          item.name ||
          addr.suburb ||
          addr.neighbourhood ||
          addr.city ||
          item.display_name.split(",")[0];
        const parts = item.display_name
          .split(",")
          .slice(1, 3)
          .map((s) => s.trim())
          .filter(Boolean);
        return {
          name: primary,
          subtitle: parts.join(", ") || "India",
          latitude: Number(item.lat),
          longitude: Number(item.lon),
          source: "nominatim",
        };
      });

      const merged = [...localMatches];
      for (const r of remoteMatches) {
        const dup = merged.some(
          (m) =>
            m.name.toLowerCase() === r.name.toLowerCase() &&
            Math.hypot(m.latitude - r.latitude, m.longitude - r.longitude) < 0.01
        );
        if (!dup && !Number.isNaN(r.latitude) && !Number.isNaN(r.longitude)) {
          merged.push(r);
        }
      }

      return NextResponse.json({ results: merged.slice(0, 12) });
    }
  } catch {
    // Return local preset matches if offline
  }

  return NextResponse.json({ results: localMatches });
}
