import WeatherBackground from "@/components/Scene/WeatherBackground";
import ChatPanel from "@/components/Chat/ChatPanel";
import ScenePanel from "@/components/Scene/ScenePanel";

export default function Home() {
  return (
    <main className="relative min-h-screen">
      <WeatherBackground />
      <div className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 md:grid-cols-[minmax(0,380px)_1fr]">
        {/* Chat */}
        <section className="glass flex h-screen flex-col md:border-r md:border-white/10">
          <ChatPanel />
        </section>
        {/* Scene */}
        <section className="h-screen">
          <ScenePanel />
        </section>
      </div>
    </main>
  );
}
