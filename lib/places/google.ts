/**
 * Geocoding (SPEC §8.2) and Places (SPEC §8.3).
 *
 * Both prefer Google when GOOGLE_MAPS_API_KEY is set. To keep the app runnable
 * with *zero* keys during development, geocoding falls back to Open-Meteo's free
 * geocoding API, and place search degrades to an empty list with a note.
 */

const GOOGLE_KEY = process.env.GOOGLE_MAPS_API_KEY;

export interface GeocodeResult {
  name: string;
  lat: number;
  lng: number;
  country?: string;
  source: "google" | "open-meteo";
}

export interface PlaceResult {
  name: string;
  lat: number;
  lng: number;
  place_id?: string;
  rating?: number;
  types?: string[];
}

export interface FindPlacesResult {
  places: PlaceResult[];
  note?: string;
}

// ---- Geocoding --------------------------------------------------------------

export async function geocodePlace(query: string): Promise<GeocodeResult> {
  if (GOOGLE_KEY) {
    const geo = await geocodeGoogle(query);
    if (geo) return geo;
  }
  const fallback = await geocodeOpenMeteo(query);
  if (fallback) return fallback;
  throw new Error(`Could not geocode "${query}".`);
}

async function geocodeGoogle(query: string): Promise<GeocodeResult | null> {
  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  url.searchParams.set("address", query);
  url.searchParams.set("key", GOOGLE_KEY!);
  const res = await fetch(url, { next: { revalidate: 86400 } });
  if (!res.ok) return null;
  const data = (await res.json()) as GoogleGeocodeResponse;
  const r = data.results?.[0];
  if (!r) return null;
  const country = r.address_components?.find((c) =>
    c.types.includes("country"),
  )?.long_name;
  return {
    name: r.formatted_address,
    lat: r.geometry.location.lat,
    lng: r.geometry.location.lng,
    country,
    source: "google",
  };
}

async function geocodeOpenMeteo(query: string): Promise<GeocodeResult | null> {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", query);
  url.searchParams.set("count", "1");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");
  const res = await fetch(url, { next: { revalidate: 86400 } });
  if (!res.ok) return null;
  const data = (await res.json()) as OpenMeteoGeocodeResponse;
  const r = data.results?.[0];
  if (!r) return null;
  return {
    name: [r.name, r.admin1, r.country].filter(Boolean).join(", "),
    lat: r.latitude,
    lng: r.longitude,
    country: r.country,
    source: "open-meteo",
  };
}

// ---- Places -----------------------------------------------------------------

export async function findPlaces(
  lat: number,
  lng: number,
  query: string,
  limit = 6,
): Promise<FindPlacesResult> {
  if (!GOOGLE_KEY) {
    return {
      places: [],
      note: "Place search is disabled — set GOOGLE_MAPS_API_KEY to enable the Places API. Suggest well-known spots from your own knowledge instead.",
    };
  }

  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": GOOGLE_KEY,
      "X-Goog-FieldMask":
        "places.id,places.displayName,places.location,places.rating,places.types",
    },
    body: JSON.stringify({
      textQuery: query,
      maxResultCount: Math.min(Math.max(Math.round(limit) || 6, 1), 12),
      locationBias: {
        circle: {
          center: { latitude: lat, longitude: lng },
          radius: 25000,
        },
      },
    }),
  });

  if (!res.ok) {
    return {
      places: [],
      note: `Places API error ${res.status}. Suggest spots from your own knowledge.`,
    };
  }

  const data = (await res.json()) as GooglePlacesResponse;
  const places: PlaceResult[] = (data.places ?? []).map((p) => ({
    name: p.displayName?.text ?? "Unknown",
    lat: p.location.latitude,
    lng: p.location.longitude,
    place_id: p.id,
    rating: p.rating,
    types: p.types,
  }));
  return { places };
}

// ---- Response shapes --------------------------------------------------------

interface GoogleGeocodeResponse {
  results?: Array<{
    formatted_address: string;
    geometry: { location: { lat: number; lng: number } };
    address_components?: Array<{ long_name: string; types: string[] }>;
  }>;
}

interface OpenMeteoGeocodeResponse {
  results?: Array<{
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
    admin1?: string;
  }>;
}

interface GooglePlacesResponse {
  places?: Array<{
    id: string;
    displayName?: { text: string };
    location: { latitude: number; longitude: number };
    rating?: number;
    types?: string[];
  }>;
}
