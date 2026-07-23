import type { OverlayId, WeatherTheme, WeatherThemeId } from "@/lib/types";

/**
 * WMO weather code → theme mapping (SPEC §6). Each theme carries a day/night
 * gradient, an accent, and an animated overlay id consumed by WeatherBackground.
 */

const THEMES: Record<WeatherThemeId, WeatherTheme> = {
  clear: {
    id: "clear",
    label: "Clear",
    dayGradient: "linear-gradient(160deg, #4a90d9 0%, #7ec0ee 45%, #f6d38b 100%)",
    nightGradient: "linear-gradient(160deg, #0b1026 0%, #1b2450 60%, #2a2f6b 100%)",
    accent: "#f6b352",
    overlay: "none",
  },
  partly: {
    id: "partly",
    label: "Partly clear",
    dayGradient: "linear-gradient(160deg, #5a95c9 0%, #9dc4e4 55%, #cdd9e6 100%)",
    nightGradient: "linear-gradient(160deg, #10162e 0%, #232a54 70%, #333a6e 100%)",
    accent: "#8fb8dd",
    overlay: "clouds",
  },
  overcast: {
    id: "overcast",
    label: "Overcast",
    dayGradient: "linear-gradient(160deg, #7f8ea1 0%, #9aa7b6 55%, #c2cad4 100%)",
    nightGradient: "linear-gradient(160deg, #1c2130 0%, #2a3040 65%, #3a4152 100%)",
    accent: "#9aa7b6",
    overlay: "none",
  },
  fog: {
    id: "fog",
    label: "Fog",
    dayGradient: "linear-gradient(160deg, #b9bec6 0%, #cdd1d7 55%, #dfe2e6 100%)",
    nightGradient: "linear-gradient(160deg, #2a2e36 0%, #3a3f48 60%, #4a505a 100%)",
    accent: "#aeb4bd",
    overlay: "fog",
  },
  drizzle: {
    id: "drizzle",
    label: "Drizzle",
    dayGradient: "linear-gradient(160deg, #6d8590 0%, #8aa1a6 55%, #b3c2bf 100%)",
    nightGradient: "linear-gradient(160deg, #101c24 0%, #1c2c34 60%, #26383c 100%)",
    accent: "#7fa8a0",
    overlay: "rain-light",
  },
  rain: {
    id: "rain",
    label: "Rain",
    dayGradient: "linear-gradient(160deg, #4c5b73 0%, #64748f 55%, #8595ac 100%)",
    nightGradient: "linear-gradient(160deg, #080d1a 0%, #131c30 60%, #1d2942 100%)",
    accent: "#7d93b8",
    overlay: "rain",
  },
  snow: {
    id: "snow",
    label: "Snow",
    dayGradient: "linear-gradient(160deg, #a9c1d9 0%, #cdddec 55%, #eef4fb 100%)",
    nightGradient: "linear-gradient(160deg, #1a1f3a 0%, #2c3358 60%, #3d4778 100%)",
    accent: "#bcd3e8",
    overlay: "snow",
  },
  "rain-showers": {
    id: "rain-showers",
    label: "Rain showers",
    dayGradient: "linear-gradient(160deg, #55637c 0%, #7d8aa1 50%, #a7b1c2 100%)",
    nightGradient: "linear-gradient(160deg, #0a1020 0%, #17203a 60%, #222f52 100%)",
    accent: "#8496b6",
    overlay: "rain",
  },
  "snow-showers": {
    id: "snow-showers",
    label: "Snow showers",
    dayGradient: "linear-gradient(160deg, #b0c4d8 0%, #d3e0ee 55%, #f0f6fc 100%)",
    nightGradient: "linear-gradient(160deg, #201a3a 0%, #322a5c 60%, #443a7a 100%)",
    accent: "#c6d8ea",
    overlay: "snow",
  },
  thunderstorm: {
    id: "thunderstorm",
    label: "Thunderstorm",
    dayGradient: "linear-gradient(160deg, #333a4a 0%, #464f63 55%, #5c6070 100%)",
    nightGradient: "linear-gradient(160deg, #05070f 0%, #101426 60%, #1a1f38 100%)",
    accent: "#c9a94a",
    overlay: "storm",
  },
};

/** Map a WMO code to a theme id. */
export function themeIdForCode(code: number): WeatherThemeId {
  if (code === 0) return "clear";
  if (code === 1 || code === 2) return "partly";
  if (code === 3) return "overcast";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 57) return "drizzle";
  if (code >= 61 && code <= 67) return "rain";
  if (code >= 71 && code <= 77) return "snow";
  if (code >= 80 && code <= 82) return "rain-showers";
  if (code === 85 || code === 86) return "snow-showers";
  if (code >= 95 && code <= 99) return "thunderstorm";
  return "overcast";
}

export function themeForCode(code: number): WeatherTheme {
  return THEMES[themeIdForCode(code)];
}

/** Human-readable condition label for a WMO code. */
export function conditionLabel(code: number): string {
  return themeForCode(code).label;
}

/** Resolve the effective gradient for a theme given day/night. */
export function gradientFor(theme: WeatherTheme, isDay: boolean): string {
  return isDay ? theme.dayGradient : theme.nightGradient;
}

export function overlayFor(code: number): OverlayId {
  return themeForCode(code).overlay;
}
