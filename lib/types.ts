import { z } from "zod";

/**
 * Shared types + Zod schemas for the agent tools and the "scene" the agent
 * renders. The scene schema doubles as the `present_scene` tool's parameters
 * (§7.3) and as the payload streamed to the client to drive the UI.
 */

export const placeSchema = z.object({
  name: z.string().describe("Canonical place name, e.g. 'Kyoto, Japan'"),
  lat: z.number(),
  lng: z.number(),
});
export type Place = z.infer<typeof placeSchema>;

export const sceneWeatherSchema = z.object({
  weather_code: z.number().int().describe("WMO weather code"),
  is_day: z.boolean(),
  temp_c: z.number(),
  summary: z
    .string()
    .describe("One short line, e.g. 'Cool and overcast, drizzle by afternoon'"),
});
export type SceneWeather = z.infer<typeof sceneWeatherSchema>;

export const activitySchema = z.object({
  title: z.string(),
  reason: z.string().describe("Why it fits the weather"),
  place_id: z.string().optional().describe("Google place_id if it maps to a marker"),
});
export type Activity = z.infer<typeof activitySchema>;

export const mapMarkerSchema = z.object({
  name: z.string(),
  lat: z.number(),
  lng: z.number(),
  place_id: z.string().optional(),
  rating: z.number().optional(),
});
export type MapMarker = z.infer<typeof mapMarkerSchema>;

export const sceneSchema = z.object({
  place: placeSchema,
  weather: sceneWeatherSchema,
  activities: z.array(activitySchema).default([]),
  map_markers: z.array(mapMarkerSchema).default([]),
});
export type Scene = z.infer<typeof sceneSchema>;

/** A scene item as it travels over the AI SDK data stream to the client. */
export type SceneStreamItem = { type: "scene"; scene: Scene };

// ---- Weather theming (§6) ---------------------------------------------------

export type WeatherThemeId =
  | "clear"
  | "partly"
  | "overcast"
  | "fog"
  | "drizzle"
  | "rain"
  | "snow"
  | "rain-showers"
  | "snow-showers"
  | "thunderstorm";

export type OverlayId =
  | "none"
  | "clouds"
  | "fog"
  | "rain-light"
  | "rain"
  | "snow"
  | "storm";

export interface WeatherTheme {
  id: WeatherThemeId;
  label: string;
  /** CSS gradient for day / night. */
  dayGradient: string;
  nightGradient: string;
  /** Accent color used by cards/chrome. */
  accent: string;
  overlay: OverlayId;
}
