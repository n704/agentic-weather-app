import type { OverlayId, WeatherTheme, WeatherThemeId } from "@/lib/types";

/**
 * WMO weather code → theme mapping (SPEC §6). Each theme carries a day/night
 * gradient, an accent, and an animated overlay id consumed by WeatherBackground.
 */

const THEMES: Record<WeatherThemeId, WeatherTheme> = {
  clear: {
    id: "clear",
    label: "Clear",
    dayGradient: "linear-gradient(160deg, #2f86d6 0%, #79c4f2 45%, #ffdfa1 100%)",
    nightGradient: "linear-gradient(160deg, #080c24 0%, #1b2458 60%, #35306f 100%)",
    accent: "#f6b352",
    overlay: "none",
  },
  partly: {
    id: "partly",
    label: "Partly clear",
    dayGradient: "linear-gradient(160deg, #4a93d4 0%, #9ccdee 55%, #dfe9f2 100%)",
    nightGradient: "linear-gradient(160deg, #0e1430 0%, #232c5c 70%, #3b3f7c 100%)",
    accent: "#8fb8dd",
    overlay: "clouds",
  },
  overcast: {
    id: "overcast",
    label: "Overcast",
    dayGradient: "linear-gradient(160deg, #6d84a3 0%, #9db0c8 55%, #d5e0ea 100%)",
    nightGradient: "linear-gradient(160deg, #171d2e 0%, #262e45 65%, #3a4460 100%)",
    accent: "#9aa7b6",
    overlay: "none",
  },
  fog: {
    id: "fog",
    label: "Fog",
    dayGradient: "linear-gradient(160deg, #a8b3bd 0%, #c6cdd4 55%, #e6e9ec 100%)",
    nightGradient: "linear-gradient(160deg, #262b35 0%, #383e4a 60%, #4c545f 100%)",
    accent: "#aeb4bd",
    overlay: "fog",
  },
  drizzle: {
    id: "drizzle",
    label: "Drizzle",
    dayGradient: "linear-gradient(160deg, #5b8296 0%, #8bafb8 55%, #c3d6d3 100%)",
    nightGradient: "linear-gradient(160deg, #0d1b26 0%, #1b2f3a 60%, #2a4249 100%)",
    accent: "#7fa8a0",
    overlay: "rain-light",
  },
  rain: {
    id: "rain",
    label: "Rain",
    dayGradient: "linear-gradient(160deg, #3f5273 0%, #5f7396 55%, #93a9c9 100%)",
    nightGradient: "linear-gradient(160deg, #060b1a 0%, #121d36 60%, #1f2e4d 100%)",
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
