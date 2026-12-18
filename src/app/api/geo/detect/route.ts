import { NextResponse } from "next/server";
import { DEFAULT_LOCATION, findNearestNeighborhood } from "@/lib/neighborhoods";

export async function GET() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch("https://ipapi.co/json/", {
      signal: controller.signal,
      headers: { "User-Agent": "NearCraft/1.0" },
      cache: "no-store",
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      const lat = Number(data.latitude);
      const lng = Number(data.longitude);
      if (!Number.isNaN(lat) && !Number.isNaN(lng) && lat !== 0 && lng !== 0) {
        const nearest = findNearestNeighborhood(lat, lng);
        const dist = Math.hypot(nearest.latitude - lat, nearest.longitude - lng);
        const label =
          dist < 0.04
            ? nearest.name
            : [data.city, data.region].filter(Boolean).slice(0, 2).join(", ") ||
              nearest.name;

        return NextResponse.json({
          neighborhood: label,
          latitude: lat,
          longitude: lng,
          source: "ip",
        });
      }
    }
  } catch {
    // Fall back gracefully if IP geolocation is unavailable
  }

  return NextResponse.json({
    neighborhood: DEFAULT_LOCATION.name,
    latitude: DEFAULT_LOCATION.latitude,
    longitude: DEFAULT_LOCATION.longitude,
    source: "default",
  });
}
