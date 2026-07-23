import { create } from "zustand";
import type { Scene } from "@/lib/types";

interface SceneState {
  scene: Scene | null;
  setScene: (scene: Scene) => void;
  clear: () => void;
}

/** Holds the current scene (place, weather, activities, markers) shared across panels. */
export const useSceneStore = create<SceneState>((set) => ({
  scene: null,
  setScene: (scene) => set({ scene }),
  clear: () => set({ scene: null }),
}));
