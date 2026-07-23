"use client";

import { useId, useMemo } from "react";
import type { WeatherThemeId } from "@/lib/types";

/**
 * The cute animated sky (SPEC §6, R3): a smiling sun or a sleepy moon, puffy
 * drifting clouds with faces, bouncy raindrops + splashes, fluffy snow, fog
 * wisps and lightning. Layered over the theme gradient by WeatherBackground.
 *
 * Everything is CSS-animated (cheap, off the main thread) and every random
 * value comes from a seeded PRNG so server and client render identical markup.
 */

export type SkyThemeId = WeatherThemeId | "idle";

type FaceId = "happy" | "sleepy" | "surprised";
type PrecipId = "none" | "drizzle" | "rain" | "snow";

/**
 * Clouds are drawn as one flat silhouette and faded as a whole (see `Cloud`),
 * so the fill is a solid top/bottom pair plus a single alpha rather than a
 * pre-multiplied rgba — stacking translucent shapes would seam at the overlaps.
 */
interface CloudPalette {
  top: string;
  bottom: string;
  alpha: number;
}

interface SkyConfig {
  celestial: "sun" | "moon" | "none";
  clouds: number;
  face: FaceId | null;
  precip: PrecipId;
  particles: number;
  splashes: boolean;
  fog: boolean;
  lightning: boolean;
  stars: number;
  /** Cloud shading, resolved for day/night. */
  cloud: CloudPalette;
  /** Faces need help staying legible against a dimmed night cloud. */
  faceAlpha: number;
}

function configFor(theme: SkyThemeId, isDay: boolean): SkyConfig {
  const puffy: CloudPalette = isDay
    ? { top: "#ffffff", bottom: "#dbe4f5", alpha: 0.95 }
    : { top: "#dfe7f8", bottom: "#b8c5e0", alpha: 0.42 };
  const soft: CloudPalette = isDay
    ? { top: "#ffffff", bottom: "#e8eefb", alpha: 0.62 }
    : { top: "#d6e0f4", bottom: "#b2c0dd", alpha: 0.3 };
  const moody: CloudPalette = isDay
    ? { top: "#f4f7fd", bottom: "#cfd8ea", alpha: 0.85 }
    : { top: "#cbd6ec", bottom: "#9fadcc", alpha: 0.38 };

  const base: SkyConfig = {
    celestial: isDay ? "sun" : "moon",
    clouds: 0,
    face: null,
    precip: "none",
    particles: 0,
    splashes: false,
    fog: false,
    lightning: false,
    stars: isDay ? 0 : 30,
    cloud: puffy,
    faceAlpha: isDay ? 1 : 0.62,
  };

  switch (theme) {
    case "idle":
      return { ...base, celestial: "moon", clouds: 2, cloud: soft, face: "sleepy", stars: 34 };
    case "clear":
      return { ...base, clouds: 1, cloud: soft };
    case "partly":
      return { ...base, clouds: 3, face: "happy" };
    case "overcast":
      return { ...base, celestial: "none", clouds: 4, cloud: moody, face: "sleepy", stars: 0 };
    case "fog":
      return { ...base, celestial: "none", clouds: 2, cloud: soft, fog: true, stars: 0 };
    case "drizzle":
      return { ...base, celestial: "none", clouds: 3, cloud: moody, face: "happy", precip: "drizzle", particles: 28, splashes: true, stars: 0 };
    case "rain":
      return { ...base, celestial: "none", clouds: 3, cloud: moody, face: "sleepy", precip: "rain", particles: 46, splashes: true, stars: 0 };
    case "rain-showers":
      return { ...base, clouds: 3, cloud: moody, face: "happy", precip: "rain", particles: 38, splashes: true };
    case "snow":
      return { ...base, celestial: "none", clouds: 3, face: "happy", precip: "snow", particles: 44, stars: 0 };
    case "snow-showers":
      return { ...base, clouds: 3, face: "happy", precip: "snow", particles: 56 };
    case "thunderstorm":
      return { ...base, celestial: "none", clouds: 3, cloud: moody, face: "surprised", precip: "rain", particles: 44, splashes: true, lightning: true, stars: 0 };
    default:
      return base;
  }
}

/** Fixed cloud choreography — index 0 is the "hero" cloud that wears the face. */
const CLOUD_LAYOUT = [
  { top: 13, width: 260, dur: 76, delay: -14, bob: 6.5, opacity: 0.95 },
  { top: 5, width: 150, dur: 108, delay: -52, bob: 8, opacity: 0.7 },
  { top: 33, width: 200, dur: 88, delay: -71, bob: 7.5, opacity: 0.8 },
  { top: 22, width: 116, dur: 124, delay: -33, bob: 9.5, opacity: 0.55 },
];

export default function SkyScene({
  theme,
  isDay,
}: {
  theme: SkyThemeId;
  isDay: boolean;
}) {
  // One memo so the seeded draws always happen in the same order (SSR = client).
  const { cfg, stars, particles } = useMemo(() => {
    const conf = configFor(theme, isDay);
    const rng = makeRng(`${theme}-${isDay}`);
    return {
      cfg: conf,
      stars: Array.from({ length: conf.stars }, () => ({
        left: rng(0, 100),
        top: rng(0, 58),
        size: rng(1.6, 3.6),
        dur: rng(2.4, 6),
        delay: rng(0, 5),
      })),
      particles: Array.from({ length: conf.particles }, () => ({
        left: rng(-2, 102),
        size: conf.precip === "snow" ? rng(6, 13) : rng(7, 12),
        dur:
          conf.precip === "snow"
            ? rng(7, 14)
            : conf.precip === "drizzle"
              ? rng(1.5, 2.6)
              : rng(1, 1.8),
        delay: rng(-10, 0),
        sway: rng(3, 6),
        drift: rng(14, 44),
        opacity: rng(0.45, 0.95),
      })),
    };
  }, [theme, isDay]);

  return (
    <div className="sky-layer" aria-hidden>
      {cfg.stars > 0 &&
        stars.map((s, i) => (
          <span
            key={`star-${i}`}
            className="star"
            style={{
              left: `${s.left}%`,
              top: `${s.top}%`,
              width: `${s.size}px`,
              height: `${s.size}px`,
              animationDuration: `${s.dur}s`,
              animationDelay: `${s.delay}s`,
            }}
          />
        ))}

      {cfg.celestial === "sun" && <Sun />}
      {cfg.celestial === "moon" && <Moon />}

      {CLOUD_LAYOUT.slice(0, cfg.clouds).map((c, i) => (
        <Cloud
          key={`cloud-${i}`}
          {...c}
          palette={cfg.cloud}
          face={i === 0 ? cfg.face : null}
          faceAlpha={cfg.faceAlpha}
          bolt={i === 0 && cfg.lightning}
        />
      ))}

      {cfg.fog && (
        <>
          <span className="fog-band" style={{ top: "38%", height: "26vh", animationDuration: "17s" }} />
          <span className="fog-band" style={{ top: "58%", height: "34vh", animationDuration: "25s", animationDirection: "alternate-reverse" }} />
          <span className="fog-band" style={{ top: "12%", height: "20vh", animationDuration: "31s" }} />
        </>
      )}

      {cfg.precip !== "none" &&
        particles.map((p, i) =>
          cfg.precip === "snow" ? (
            <span
              key={`flake-${i}`}
              className="flake"
              style={{
                left: `${p.left}%`,
                animationDuration: `${p.dur}s`,
                animationDelay: `${p.delay}s`,
                opacity: p.opacity,
              }}
            >
              <span
                className="flake__b"
                style={
                  {
                    width: `${p.size}px`,
                    height: `${p.size}px`,
                    animationDuration: `${p.sway}s`,
                    "--drift": `${p.drift}px`,
                  } as React.CSSProperties
                }
              />
            </span>
          ) : (
            <span
              key={`drop-${i}`}
              className="drop"
              style={{
                left: `${p.left}%`,
                animationDuration: `${p.dur}s`,
                animationDelay: `${p.delay}s`,
                opacity: p.opacity,
              }}
            >
              <span
                className="drop__b"
                style={{ width: `${p.size}px`, height: `${p.size}px` }}
              />
            </span>
          ),
        )}

      {cfg.splashes &&
        Array.from({ length: 7 }, (_, i) => (
          <span
            key={`splash-${i}`}
            className="splash"
            style={{
              left: `${8 + i * 13}%`,
              animationDuration: `${1.6 + (i % 3) * 0.45}s`,
              animationDelay: `${i * 0.37}s`,
            }}
          />
        ))}

      {/* The bolt itself hangs off the hero cloud; this is the sky-wide flash. */}
      {cfg.lightning && <span className="sky-flash" />}
    </div>
  );
}

/* ---- Characters ---------------------------------------------------------- */

/**
 * One continuous outline — four lobes over a flat base — rather than a pile of
 * circles, so there are no overlap seams and the clefts between lobes read as
 * deliberate. Drawn opaque and faded via the wrapping `<g opacity>` for the
 * same reason: alpha applies once, to the finished shape.
 */
const CLOUD_PATH =
  "M16 69 A15 15 0 0 1 30 43 A21 21 0 0 1 62 25 A16 16 0 0 1 88 37 A15 15 0 0 1 104 69 Z";
/** Cropped to the art; the belly still lands near 90%, where `.bolt` expects it. */
const CLOUD_VIEWBOX = "10 20 100 54";
const CLOUD_RATIO = 0.54;

function Cloud({
  top,
  width,
  dur,
  delay,
  bob,
  opacity,
  palette,
  face,
  faceAlpha,
  bolt,
}: (typeof CLOUD_LAYOUT)[number] & {
  palette: CloudPalette;
  face: FaceId | null;
  faceAlpha: number;
  bolt?: boolean;
}) {
  // useId embeds ":" tokens, which are hostile inside a url(#…) reference.
  const gradientId = `cloud${useId().replace(/:/g, "")}`;

  return (
    <span
      className="cloud"
      style={
        {
          top: `${top}%`,
          opacity,
          "--dur": `${dur}s`,
          animationDelay: `${delay}s`,
        } as React.CSSProperties
      }
    >
      <span className="cloud__bob" style={{ animationDuration: `${bob}s` }}>
        <svg
          width={width}
          height={width * CLOUD_RATIO}
          viewBox={CLOUD_VIEWBOX}
          fill="none"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={palette.top} />
              <stop offset="0.55" stopColor={palette.top} />
              <stop offset="1" stopColor={palette.bottom} />
            </linearGradient>
          </defs>
          <g opacity={palette.alpha}>
            <path d={CLOUD_PATH} fill={`url(#${gradientId})`} />
          </g>
          {/* Outside the fade so the face keeps its contrast on dim clouds. */}
          {face && <CloudFace face={face} alpha={faceAlpha} />}
        </svg>
        {bolt && <Bolt />}
      </span>
    </span>
  );
}

/** Centred on the silhouette's visual mass (~x 62), which leans right of centre. */
function CloudFace({ face, alpha }: { face: FaceId; alpha: number }) {
  const ink = "rgba(51,65,85,0.78)";
  return (
    <g opacity={alpha}>
      {/* eyes */}
      {face === "happy" && (
        <>
          <ellipse cx="50" cy="45" rx="3.2" ry="4.2" fill={ink} />
          <ellipse cx="74" cy="45" rx="3.2" ry="4.2" fill={ink} />
        </>
      )}
      {face === "sleepy" && (
        <>
          <path d="M44 46 q6 -6 12 0" stroke={ink} strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <path d="M68 46 q6 -6 12 0" stroke={ink} strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </>
      )}
      {face === "surprised" && (
        <>
          <circle cx="50" cy="44" r="3.8" fill={ink} />
          <circle cx="74" cy="44" r="3.8" fill={ink} />
        </>
      )}
      {/* blush */}
      <ellipse cx="39" cy="55" rx="5.5" ry="3.2" fill="#ff8fa3" opacity="0.45" />
      <ellipse cx="85" cy="55" rx="5.5" ry="3.2" fill="#ff8fa3" opacity="0.45" />
      {/* mouth */}
      {face === "surprised" ? (
        <ellipse cx="62" cy="56" rx="3.2" ry="4.2" fill={ink} />
      ) : (
        <path
          d={face === "happy" ? "M55 55 q7 7 14 0" : "M57 56 q5 4 10 0"}
          stroke={ink}
          strokeWidth="2.6"
          strokeLinecap="round"
          fill="none"
        />
      )}
    </g>
  );
}

function Sun() {
  return (
    <span className="celestial">
      <span className="celestial__glow celestial__glow--sun" />
      <svg className="sun__rays" viewBox="0 0 160 160" fill="none">
        {Array.from({ length: 12 }, (_, i) => (
          <rect
            key={i}
            x="76"
            y="4"
            width="8"
            height="18"
            rx="4"
            fill="#ffd97a"
            opacity="0.85"
            transform={`rotate(${i * 30} 80 80)`}
          />
        ))}
      </svg>
      <svg className="celestial__face" viewBox="0 0 160 160" fill="none">
        <circle cx="80" cy="80" r="44" fill="#ffd257" />
        <circle cx="80" cy="80" r="44" fill="#fff1b8" opacity="0.35" />
        <ellipse cx="58" cy="88" rx="7.5" ry="4.5" fill="#ff8d6b" opacity="0.55" />
        <ellipse cx="102" cy="88" rx="7.5" ry="4.5" fill="#ff8d6b" opacity="0.55" />
        <ellipse cx="66" cy="74" rx="4" ry="5.2" fill="#8a5a10" />
        <ellipse cx="94" cy="74" rx="4" ry="5.2" fill="#8a5a10" />
        <path d="M69 88 q11 12 22 0" stroke="#8a5a10" strokeWidth="3.4" strokeLinecap="round" fill="none" />
      </svg>
    </span>
  );
}

function Moon() {
  return (
    <span className="celestial">
      <span className="celestial__glow celestial__glow--moon" />
      <svg className="celestial__face" viewBox="0 0 160 160" fill="none">
        <circle cx="80" cy="80" r="42" fill="#f4e8bd" />
        <circle cx="62" cy="60" r="7" fill="#e2d29a" opacity="0.75" />
        <circle cx="102" cy="94" r="9" fill="#e2d29a" opacity="0.6" />
        <circle cx="72" cy="104" r="5" fill="#e2d29a" opacity="0.55" />
        <ellipse cx="60" cy="88" rx="7" ry="4" fill="#ff9db0" opacity="0.4" />
        <ellipse cx="100" cy="88" rx="7" ry="4" fill="#ff9db0" opacity="0.4" />
        <path d="M62 74 q6 -6 12 0" stroke="#6b5a2a" strokeWidth="3" strokeLinecap="round" fill="none" />
        <path d="M88 74 q6 -6 12 0" stroke="#6b5a2a" strokeWidth="3" strokeLinecap="round" fill="none" />
        <path d="M73 89 q7 7 14 0" stroke="#6b5a2a" strokeWidth="3" strokeLinecap="round" fill="none" />
      </svg>
    </span>
  );
}

function Bolt() {
  return (
    <svg className="bolt" viewBox="0 0 40 64" fill="none">
      <path
        d="M23 2 L7 34 h11 L15 62 L34 26 H22 Z"
        fill="#ffe27a"
        stroke="#fff6cf"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ---- Seeded RNG (stable across SSR/hydration) ---------------------------- */

function makeRng(seed: string): (min: number, max: number) => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return (min: number, max: number) => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    return min + r * (max - min);
  };
}
