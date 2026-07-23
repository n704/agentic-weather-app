"use client";

import { useSceneStore } from "@/store/scene";
import WeatherCard from "./WeatherCard";
import MapView from "./MapView";
import ActivityCards from "./ActivityCards";

export default function ScenePanel() {
  const scene = useSceneStore((s) => s.scene);

  if (!scene) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-center text-white/60">
        <div>
          <div className="text-5xl">🌤️</div>
          <p className="mt-3 max-w-xs text-sm">
            Mention a place in the chat and I&apos;ll show its weather, a themed
            backdrop, and things to do — pinned on the map.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-4 md:p-6">
      <WeatherCard />
      <MapView />
      <ActivityCards />
    </div>
  );
}
