import { conditionLabel } from "@/lib/weather/wmo";

/**
 * Open-Meteo weather fetch (SPEC §8.1). No API key required.
 */

export interface WeatherResult {
  lat: number;
  lng: number;
  timezone: string;
  current: {
    temp_c: number;
    weather_code: number;
    is_day: boolean;
    precipitation: number;
    condition: string;
  };
  daily: Array<{
    date: string;
    weather_code: number;
    condition: string;
    temp_max_c: number;
    temp_min_c: number;
    sunrise: string;
    sunset: string;
  }>;
}

const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

export async function fetchWeather(
  lat: number,
  lng: number,
  days = 3,
): Promise<WeatherResult> {
  const clampedDays = Math.min(Math.max(Math.round(days) || 3, 1), 7);
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lng),
    current: "temperature_2m,weather_code,is_day,precipitation",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset",
    forecast_days: String(clampedDays),
    timezone: "auto",
  });

  const res = await fetch(`${FORECAST_URL}?${params.toString()}`, {
    // Weather changes slowly; cache for a few minutes.
    next: { revalidate: 300 },
  });
  if (!res.ok) {
    throw new Error(`Open-Meteo error ${res.status}: ${await res.text()}`);
  }

  const data = (await res.json()) as OpenMeteoResponse;
  const c = data.current;
  const d = data.daily;

  return {
    lat: data.latitude,
    lng: data.longitude,
    timezone: data.timezone,
    current: {
      temp_c: c.temperature_2m,
      weather_code: c.weather_code,
      is_day: c.is_day === 1,
      precipitation: c.precipitation,
      condition: conditionLabel(c.weather_code),
    },
    daily: d.time.map((date, i) => ({
      date,
      weather_code: d.weather_code[i],
      condition: conditionLabel(d.weather_code[i]),
      temp_max_c: d.temperature_2m_max[i],
      temp_min_c: d.temperature_2m_min[i],
      sunrise: d.sunrise[i],
      sunset: d.sunset[i],
    })),
  };
}

interface OpenMeteoResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  current: {
    temperature_2m: number;
    weather_code: number;
    is_day: number;
    precipitation: number;
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    sunrise: string[];
    sunset: string[];
  };
}
