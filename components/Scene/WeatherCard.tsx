"use client";

import { motion } from "framer-motion";
import { useSceneStore } from "@/store/scene";
import { conditionLabel, themeForCode } from "@/lib/weather/wmo";

export default function WeatherCard() {
  const scene = useSceneStore((s) => s.scene);
  if (!scene) return null;

  const { place, weather } = scene;
  const theme = themeForCode(weather.weather_code);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="glass rounded-2xl p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-sm uppercase tracking-wide text-white/60">
            {weather.is_day ? "Now · daytime" : "Now · night"}
          </div>
          <h2 className="mt-0.5 text-xl font-semibold">{place.name}</h2>
          <p className="mt-1 text-white/80">{weather.summary}</p>
        </div>
        <div className="text-right">
          <div className="text-4xl font-bold leading-none">
            {Math.round(weather.temp_c)}°
          </div>
          <div
            className="mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium"
            style={{ backgroundColor: theme.accent, color: "#0d1220" }}
          >
            {conditionLabel(weather.weather_code)}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
