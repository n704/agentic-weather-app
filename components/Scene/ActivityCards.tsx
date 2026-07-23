"use client";

import { motion } from "framer-motion";
import { useSceneStore } from "@/store/scene";

export default function ActivityCards() {
  const scene = useSceneStore((s) => s.scene);
  if (!scene || scene.activities.length === 0) return null;

  return (
    <div>
      <h3 className="mb-2 text-sm font-medium uppercase tracking-wide text-white/60">
        Things to do
      </h3>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {scene.activities.map((a, i) => (
          <motion.div
            key={`${a.title}-${i}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: i * 0.06 }}
            className="glass rounded-xl p-3"
          >
            <div className="font-medium">{a.title}</div>
            <div className="mt-0.5 text-sm text-white/70">{a.reason}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
