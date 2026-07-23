"use client";

import { useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useSceneStore } from "@/store/scene";
import { gradientFor, themeForCode } from "@/lib/weather/wmo";
import SkyScene, { type SkyThemeId } from "./SkyScene";

const NEUTRAL = "linear-gradient(160deg, #131a2e 0%, #1e2743 55%, #2b3358 100%)";

/**
 * Full-screen background that reflects the current weather (SPEC §3, R3). The
 * gradient crossfades when the theme changes and SkyScene layers the animated
 * characters (sun, clouds, rain, snow, fog, lightning) on top of it.
 */
export default function WeatherBackground() {
  const scene = useSceneStore((s) => s.scene);

  const { gradient, themeId, isDay, key } = useMemo(() => {
    if (!scene) {
      return {
        gradient: NEUTRAL,
        themeId: "idle" as SkyThemeId,
        isDay: false,
        key: "idle",
      };
    }
    const theme = themeForCode(scene.weather.weather_code);
    const day = scene.weather.is_day;
    return {
      gradient: gradientFor(theme, day),
      themeId: theme.id as SkyThemeId,
      isDay: day,
      key: `${theme.id}-${day ? "day" : "night"}`,
    };
  }, [scene]);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden">
      <AnimatePresence>
        <motion.div
          key={key}
          className="absolute inset-0"
          style={{ background: gradient }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
        />
      </AnimatePresence>

      {/* Animated sky: swapped (and re-faded) whenever the theme changes. */}
      <AnimatePresence mode="wait">
        <motion.div
          key={key}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
        >
          <SkyScene theme={themeId} isDay={isDay} />
        </motion.div>
      </AnimatePresence>

      {/* Soft scrim keeps foreground text readable across all themes. */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/15 to-black/30" />
    </div>
  );
}
