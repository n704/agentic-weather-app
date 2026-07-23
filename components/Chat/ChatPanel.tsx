"use client";

import { useEffect, useRef } from "react";
import { useChat } from "@ai-sdk/react";
import { useSceneStore } from "@/store/scene";
import type { Scene } from "@/lib/types";

export default function ChatPanel() {
  const setScene = useSceneStore((s) => s.setScene);
  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    isLoading,
    error,
    data,
  } = useChat({ api: "/api/chat" });

  const scrollRef = useRef<HTMLDivElement>(null);

  // Pull scene payloads off the data stream and drive the UI (SPEC §3).
  useEffect(() => {
    if (!data) return;
    for (let i = data.length - 1; i >= 0; i--) {
      const item = data[i] as { type?: string; scene?: Scene } | null;
      if (item && item.type === "scene" && item.scene) {
        setScene(item.scene);
        break;
      }
    }
  }, [data, setScene]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isLoading]);

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
        <span className="text-lg">🧭</span>
        <div>
          <h1 className="text-sm font-semibold leading-tight">Weather Guide</h1>
          <p className="text-xs text-white/50">Tell me about a place you might visit.</p>
        </div>
      </header>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <div className="space-y-2 text-sm text-white/60">
            <p>Try:</p>
            <ul className="space-y-1">
              {[
                "A day trip to Kyoto this weekend?",
                "Somewhere sunny to hike near Denver",
                "Is Reykjavík good on Tuesday?",
              ].map((s) => (
                <li key={s} className="text-white/50">
                  &ldquo;{s}&rdquo;
                </li>
              ))}
            </ul>
          </div>
        )}

        {messages.map((m) => {
          const isUser = m.role === "user";
          const working =
            !isUser &&
            !m.content &&
            Array.isArray(m.toolInvocations) &&
            m.toolInvocations.length > 0;
          if (!m.content && !working) return null;
          return (
            <div
              key={m.id}
              className={`flex ${isUser ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${
                  isUser
                    ? "bg-white/90 text-slate-900"
                    : "glass text-white/90"
                }`}
              >
                {working ? (
                  <span className="text-white/60">
                    Checking conditions &amp; finding spots…
                  </span>
                ) : (
                  m.content
                )}
              </div>
            </div>
          );
        })}

        {isLoading && messages[messages.length - 1]?.role === "user" && (
          <div className="flex justify-start">
            <div className="glass rounded-2xl px-3 py-2 text-sm text-white/60">
              Thinking…
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-400/40 bg-red-500/15 px-3 py-2 text-sm text-red-100">
            {error.message || "Something went wrong."}
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="border-t border-white/10 p-3"
      >
        <div className="flex items-center gap-2">
          <input
            value={input}
            onChange={handleInputChange}
            placeholder="Tell me about a place…"
            className="min-w-0 flex-1 rounded-full bg-white/10 px-4 py-2 text-sm text-white placeholder:text-white/40 outline-none ring-1 ring-white/15 focus:ring-white/30"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="rounded-full bg-white/90 px-4 py-2 text-sm font-medium text-slate-900 disabled:opacity-40"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}
