"use client";

import { useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useSceneStore } from "@/store/scene";
import { gradientFor, themeForCode } from "@/lib/weather/wmo";
import type { OverlayId } from "@/lib/types";

const NEUTRAL = "linear-gradient(160deg, #1a1f2e 0%, #232a3d 60%, #2c3346 100%)";

/**
 * Full-screen background that reflects the current weather (SPEC §3, R3). The
 * gradient crossfades when the theme changes; a particle overlay is layered on
 * top for rain/snow/fog/etc.
 */
export default function WeatherBackground() {
  const scene = useSceneStore((s) => s.scene);

  const { gradient, overlay, key } = useMemo(() => {
    if (!scene) return { gradient: NEUTRAL, overlay: "none" as OverlayId, key: "neutral" };
    const theme = themeForCode(scene.weather.weather_code);
    const isDay = scene.weather.is_day;
    return {
      gradient: gradientFor(theme, isDay),
      overlay: theme.overlay,
      key: `${theme.id}-${isDay ? "day" : "night"}`,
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
      <Overlay overlay={overlay} />
      {/* Scrim keeps foreground text readable across all themes. */}
      <div className="absolute inset-0 bg-black/25" />
    </div>
  );
}

function Overlay({ overlay }: { overlay: OverlayId }) {
  const drops = useMemo(() => makeParticles(overlay), [overlay]);

  switch (overlay) {
    case "rain":
    case "rain-light":
      return (
        <div className="pointer-events-none absolute inset-0">
          {drops.map((p, i) => (
            <span
              key={i}
              className="rain-drop"
              style={{
                left: `${p.left}%`,
                animationDuration: `${p.dur}s`,
                animationDelay: `${p.delay}s`,
                opacity: p.opacity,
              }}
            />
          ))}
        </div>
      );
    case "snow":
      return (
        <div className="pointer-events-none absolute inset-0">
          {drops.map((p, i) => (
            <span
              key={i}
              className="snow-flake"
              style={
                {
                  left: `${p.left}%`,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  animationDuration: `${p.dur}s`,
                  animationDelay: `${p.delay}s`,
                  opacity: p.opacity,
                  "--drift": `${p.drift}px`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      );
    case "fog":
      return (
        <div className="pointer-events-none absolute inset-0">
          <div className="haze" />
        </div>
      );
    case "clouds":
      return (
        <div className="pointer-events-none absolute inset-0">
          <div className="cloud-band" />
        </div>
      );
    case "storm":
      return (
        <div className="pointer-events-none absolute inset-0">
          {drops.map((p, i) => (
            <span
              key={i}
              className="rain-drop"
              style={{
                left: `${p.left}%`,
                animationDuration: `${p.dur}s`,
                animationDelay: `${p.delay}s`,
                opacity: p.opacity,
              }}
            />
          ))}
          <div className="storm-flash" />
        </div>
      );
    default:
      return null;
  }
}

interface Particle {
  left: number;
  dur: number;
  delay: number;
  opacity: number;
  size: number;
  drift: number;
}

function makeParticles(overlay: OverlayId): Particle[] {
  let count = 0;
  if (overlay === "rain" || overlay === "storm") count = 90;
  else if (overlay === "rain-light") count = 45;
  else if (overlay === "snow") count = 70;
  const isSnow = overlay === "snow";
  return Array.from({ length: count }, () => ({
    left: rand(0, 100),
    dur: isSnow ? rand(6, 12) : rand(0.5, 1.1),
    delay: rand(0, isSnow ? 8 : 2),
    opacity: rand(0.25, 0.7),
    size: rand(3, 6),
    drift: rand(-40, 40),
  }));
}

function rand(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}
