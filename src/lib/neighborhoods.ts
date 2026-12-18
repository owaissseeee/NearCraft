export interface NeighborhoodPreset {
  name: string;
  city: string;
  latitude: number;
  longitude: number;
}

export const NEIGHBORHOOD_PRESETS: NeighborhoodPreset[] = [
  { name: "Jamia Nagar", city: "New Delhi", latitude: 28.5621, longitude: 77.2801 },
  { name: "Okhla Vihar", city: "New Delhi", latitude: 28.5644, longitude: 77.2917 },
  { name: "Batla House", city: "New Delhi", latitude: 28.5692, longitude: 77.2848 },
  { name: "Zakir Nagar", city: "New Delhi", latitude: 28.5665, longitude: 77.2775 },
  { name: "Abul Fazal Enclave", city: "New Delhi", latitude: 28.5553, longitude: 77.2932 },
  { name: "Shaheen Bagh", city: "New Delhi", latitude: 28.5495, longitude: 77.3025 },
  { name: "Sukhdev Vihar", city: "New Delhi", latitude: 28.5608, longitude: 77.2712 },
  { name: "New Friends Colony", city: "New Delhi", latitude: 28.5672, longitude: 77.2698 },
  { name: "Jasola Vihar", city: "New Delhi", latitude: 28.5396, longitude: 77.2905 },
  { name: "Sarita Vihar", city: "New Delhi", latitude: 28.5292, longitude: 77.2943 },
  { name: "Kalindi Kunj", city: "New Delhi", latitude: 28.5468, longitude: 77.3095 },
  { name: "Govindpuri", city: "New Delhi", latitude: 28.5446, longitude: 77.2651 },
  { name: "Kalkaji", city: "New Delhi", latitude: 28.5355, longitude: 77.2588 },
  { name: "Nehru Place", city: "New Delhi", latitude: 28.5492, longitude: 77.2517 },
  { name: "Lajpat Nagar", city: "New Delhi", latitude: 28.5677, longitude: 77.2433 },
  { name: "Greater Kailash", city: "New Delhi", latitude: 28.5482, longitude: 77.2371 },
  { name: "Nizamuddin", city: "New Delhi", latitude: 28.5919, longitude: 77.2507 },
  { name: "Hauz Khas", city: "New Delhi", latitude: 28.5494, longitude: 77.2001 },
];

export const DEFAULT_LOCATION = NEIGHBORHOOD_PRESETS[0];

export function findNearestNeighborhood(lat: number, lng: number): NeighborhoodPreset {
  let closest = DEFAULT_LOCATION;
  let minDist = Infinity;
  for (const n of NEIGHBORHOOD_PRESETS) {
    const d = Math.hypot(n.latitude - lat, n.longitude - lng);
    if (d < minDist) {
      minDist = d;
      closest = n;
    }
  }
  return closest;
}
