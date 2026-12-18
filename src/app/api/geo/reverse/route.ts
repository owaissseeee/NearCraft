import { NextResponse } from "next/server";
import { findNearestNeighborhood } from "@/lib/neighborhoods";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return NextResponse.json({ error: "Invalid coordinates" }, { status: 400 });
  }

  const nearest = findNearestNeighborhood(lat, lng);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lng)}&zoom=15`,
      {
        signal: controller.signal,
        headers: { "User-Agent": "NearCraft-Marketplace/1.0" },
        cache: "no-store",
      }
    );
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      const addr = data.address ?? {};
      const area =
        addr.suburb ||
        addr.neighbourhood ||
        addr.quarter ||
        addr.village ||
        addr.town ||
        addr.city_district ||
        addr.city;
      const city = addr.city || addr.state_district || addr.state;
      const label =
        area && city && area !== city
          ? `${area}, ${city}`
          : area || city || nearest.name;

      return NextResponse.json({
        neighborhood: label,
        latitude: lat,
        longitude: lng,
        source: "nominatim",
      });
    }
  } catch {
    // Fall back to nearest preset name
  }

  return NextResponse.json({
    neighborhood: nearest.name,
    latitude: lat,
    longitude: lng,
    source: "preset",
  });
}
