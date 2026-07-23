import SkyScene, { type SkyThemeId } from "@/components/Scene/SkyScene";
import { gradientFor, themeForCode } from "@/lib/weather/wmo";

// TEMPORARY visual-check route (deleted after review).
export default function SkyPreview({ params }: { params: { id: string } }) {
  const [codeStr, dayStr] = params.id.split("-");
  const theme = themeForCode(Number(codeStr));
  const isDay = dayStr !== "0";
  return (
    <main
      className="relative h-screen w-screen overflow-hidden"
      style={{ background: gradientFor(theme, isDay) }}
    >
      <SkyScene theme={theme.id as SkyThemeId} isDay={isDay} />
      <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/15 to-black/30" />
      <div className="glass absolute bottom-6 left-6 rounded-xl px-4 py-2 text-white">
        {theme.label} · {isDay ? "day" : "night"}
      </div>
    </main>
  );
}
