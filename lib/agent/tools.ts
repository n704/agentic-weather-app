import { tool } from "ai";
import { z } from "zod";
import { fetchWeather } from "@/lib/weather/openMeteo";
import { geocodePlace, findPlaces } from "@/lib/places/google";
import { sceneSchema, type Scene } from "@/lib/types";

/**
 * Agent tools (SPEC §7.3). Data tools execute server-side and return results to
 * the model. `present_scene` is an *effect tool*: it forwards the scene to the
 * client via `onScene` and returns a short ack so the loop continues.
 */
export function createTools(opts: { onScene: (scene: Scene) => void }) {
  return {
    geocode_place: tool({
      description:
        "Resolve a place name to coordinates and a canonical name. Call this first for any place the user mentions.",
      parameters: z.object({
        query: z
          .string()
          .describe("Place as the user said it, e.g. 'Kyoto' or 'downtown Denver'"),
      }),
      execute: async ({ query }) => {
        const geo = await geocodePlace(query);
        return {
          name: geo.name,
          lat: geo.lat,
          lng: geo.lng,
          country: geo.country ?? null,
        };
      },
    }),

    get_weather: tool({
      description:
        "Current conditions + daily forecast for coordinates. Returns WMO weather_code, temperature, precipitation, is_day, sunrise/sunset.",
      parameters: z.object({
        lat: z.number(),
        lng: z.number(),
        days: z.number().int().min(1).max(7).optional().describe("Forecast days, default 3"),
      }),
      execute: async ({ lat, lng, days }) => {
        const w = await fetchWeather(lat, lng, days ?? 3);
        return {
          current: w.current,
          forecast: w.daily,
          timezone: w.timezone,
        };
      },
    }),

    find_places: tool({
      description:
        "Find real points of interest near coordinates matching a weather-appropriate query (e.g. 'covered market', 'museum', 'scenic viewpoint'). Returns name, location, rating, types, place_id.",
      parameters: z.object({
        lat: z.number(),
        lng: z.number(),
        query: z.string().describe("What to look for, tailored to the weather"),
        limit: z.number().int().min(1).max(12).optional().describe("Max results, default 6"),
      }),
      execute: async ({ lat, lng, query, limit }) => {
        const result = await findPlaces(lat, lng, query, limit ?? 6);
        return result;
      },
    }),

    present_scene: tool({
      description:
        "Render the visual scene for the user (background, map, weather card, activity cards). Call once you know the place, weather, and activities.",
      parameters: sceneSchema,
      execute: async (scene) => {
        opts.onScene(scene);
        return "Scene displayed to the user.";
      },
    }),
  };
}
