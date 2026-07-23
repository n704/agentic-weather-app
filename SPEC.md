# Agentic Weather & Activities App — Specification

> An agentic web app you **talk to** about a place. It fetches live weather, suggests
> weather-appropriate things to do, paints the page background to match the sky, and
> plots the suggested spots on a Google Map.

**Status:** Implemented (v0.1) · **Owner:** George Tony · **Last updated:** 2026-07-23

---

## 1. Vision

The user opens the app and has a conversation:

> **User:** "I'm thinking about a day trip to Kyoto this weekend."
> **App:** *(background fades to a soft overcast-morning gradient)* "Kyoto is looking
> cool and cloudy on Saturday — 17°C with a chance of afternoon drizzle. That's
> perfect weather for temples and covered arcades rather than long hikes. I've put a
> few ideas on the map — Fushimi Inari early before the rain, then Nishiki Market when
> it opens up." *(map centers on Kyoto with pinned suggestions)*

The experience is **agentic** (an LLM drives the flow, decides what to fetch, and reasons
about what to recommend), **conversational** (free-text, multi-turn), and **reactive**
(the whole page — background, map, activity cards — updates itself as the conversation
progresses).

---

## 2. Core requirements

From the original brief, expanded into testable requirements:

| # | Requirement | What "done" looks like |
|---|-------------|------------------------|
| **R1** | Conversation drives the app | A chat interface accepts free-text about a place; the agent responds in natural language and takes actions (geocode, fetch weather, find places) without the user filling in forms. |
| **R2** | Describe weather + activities | For a mentioned place, the agent states current conditions + a short forecast and suggests 3–6 activities **that fit the weather** (indoor when raining, scenic when clear, etc.). |
| **R3** | Background reflects the weather | The page background continuously reflects the current conditions at the place — sunny, cloudy, rainy, snowy, foggy, stormy, and day/night — with smooth transitions and optional weather animation (rain/snow overlay). |
| **R4** | Dynamic UI/UX | Layout and content animate in as data arrives (streaming chat, weather card, map, activity cards). Nothing is a static, pre-rendered form. |
| **R5** | Places on Google Maps | Suggested spots appear as markers on an embedded Google Map, centered on the place, with info windows (name, rating, type) and a click-through to Google Maps. |
| **R6** | Model-agnostic LLM | The agent is **not tied to a single LLM vendor**. The provider + model are chosen via config (`LLM_PROVIDER`/`LLM_MODEL`) and can be swapped — Anthropic, OpenAI, Google, or a local model — **without code changes**. The only constraint is that the model supports tool calling. |

**Success metric (learning project):** a user can name any city in the world and, within a
few seconds, get an accurate weather-aware itinerary with a themed background and a
populated map — end to end, driven only by conversation.

---

## 3. Architecture overview

```
┌──────────────────────────── Browser (Next.js client) ─────────────────────────────┐
│                                                                                    │
│   Chat panel ──────────────► POST /api/chat (SSE stream) ─────────┐                │
│      ▲  streamed tokens                                           │                │
│      │                                                            ▼                │
│   Scene panel                                          ┌──────────────────────┐    │
│     • WeatherBackground  ◄──── scene events (SSE) ─────│  Agent API route     │    │
│     • WeatherCard              {theme, weather,        │  (server)            │    │
│     • Google Map + markers ◄── place, activities,      │                      │    │
│     • ActivityCards            mapMarkers}             │  LLM provider layer  │    │
│                                                        │  (Vercel AI SDK)     │    │
└──────────────────────────────────────────────────────►│  pluggable model     │    │
                                                         └───────┬──────────────┘    │
                                                                 │ executes tools    │
                            ┌────────────────────────────────────┼───────────────┐   │
                            ▼                    ▼                ▼                    │
                     Geocoding API        Open-Meteo API     Google Places API        │
                     (place → lat/lng)    (weather+forecast) (POIs near place)         │
```

**Key decision — where the agent runs:** the LLM API key and all third-party keys stay
**server-side** in a Next.js API route. The browser never sees them. Data tools (geocode,
weather, places) execute on the server inside a **provider-agnostic agent loop** (see
[§7](#7-the-agent)) that works with any tool-calling model. The server streams two kinds
of events back to the client over a single SSE response:

1. **Chat tokens** — the assistant's streamed natural-language reply → chat panel.
2. **Scene updates** — a structured payload the agent emits via a dedicated
   `present_scene` tool → drives background, weather card, map, and activity cards.

This keeps secrets safe, lets the model decide *when* the scene is ready to render, and
gives a clean split between "what the agent says" and "what the page shows."

---

## 4. Tech stack

| Layer | Choice | Why |
|-------|--------|-----|
| Framework | **Next.js (App Router, TypeScript)** | One project for UI + secure server routes; easy deploy (Vercel); streaming responses are first-class. |
| LLM (provider-agnostic) | **Vercel AI SDK (`ai`)** with a **pluggable model** selected at runtime | The LLM is **not tied to one vendor** (R6). The AI SDK gives a single, unified tool-calling + streaming interface across providers, so the agent loop and tool definitions stay identical no matter which model runs. See [§7](#7-the-agent). |
| **Default model** | **Local Gemma via Ollama** — `LLM_MODEL=gemma4:latest` | Free, no API key, runs on `localhost` — good for building and demos. Hosted models (Anthropic, OpenAI, Google, …) can be **added later** by changing env only. `gemma4:latest` (8B) advertises `tools` capability and is verified working; see the tool-calling note in [§7.1](#71-model--loop-provider-agnostic). |
| Other providers | Anthropic Claude, OpenAI GPT, Google Gemini, Mistral, Groq, other Ollama models | Chosen via env (`LLM_PROVIDER` + `LLM_MODEL`). Any **tool-calling** model works; swappable without code changes. |
| Weather | **Open-Meteo** (`api.open-meteo.com`) | Free, **no API key**, global, returns WMO weather codes + hourly/daily forecast + day/night — ideal for both the description and the background theme. |
| Maps + Places | **Google Maps JavaScript API** + **Places API** + **Geocoding API** via `@vis.gl/react-google-maps` | Google Maps is a hard requirement (R5); `@vis.gl/react-google-maps` is the modern, hooks-based React wrapper. |
| Styling | **Tailwind CSS** | Fast iteration on the reactive layout. |
| Animation | **Framer Motion** + CSS | Background crossfades, card enter/exit, weather particle overlays. |
| State | React state + a small store (Zustand) | Holds the current `scene` (place, weather, theme, activities, markers) shared across panels. |

> **Learning-project note:** Open-Meteo needs no signup, so R1–R4 can be built and tested
> before any Google billing is set up. Google Maps/Places require a billing-enabled key
> (has a free monthly credit).

---

## 5. User experience & flow

1. **Landing** — a calm neutral background, a single chat input ("Tell me about a place…"),
   and an empty scene panel with a gentle prompt.
2. **User mentions a place** — free text, possibly with intent ("somewhere sunny to hike
   near Denver", "is Reykjavík good next Tuesday?").
3. **Agent works** (streamed): a brief "checking Kyoto…" style status, then the
   background begins transitioning as soon as weather is known.
4. **Scene renders** — weather card slides in, map centers + drops markers, activity cards
   appear. The assistant's prose reply streams into the chat.
5. **Follow-ups** — "what if it rains?", "add somewhere for lunch", "compare with Osaka" —
   the agent updates the scene in place (re-theme, re-pin, add cards). Conversation history
   is preserved for context.

**Two-panel responsive layout:** chat on one side, scene (background + weather + map +
activities) on the other. On mobile they stack, chat collapsible.

---

## 6. Weather → background mapping (R3)

Open-Meteo returns a **WMO weather code** plus `is_day` and sunrise/sunset. Map to a small
set of themes; each theme is a background (gradient/image), an accent palette, and an
optional animated overlay. Transitions crossfade over ~800ms.

| WMO code(s) | Condition | Theme (day) | Theme (night) | Overlay |
|-------------|-----------|-------------|---------------|---------|
| 0 | Clear | warm blue→gold sky | deep indigo + stars | — |
| 1–2 | Mainly/partly clear | blue with soft clouds | indigo, few stars | drifting clouds |
| 3 | Overcast | flat grey-blue | dark slate | — |
| 45, 48 | Fog | muted grey wash | dim grey | fog haze |
| 51–57 | Drizzle | cool grey-green | dark teal | light rain |
| 61–67 | Rain | deep grey-blue | near-black blue | rain streaks |
| 71–77 | Snow | pale blue-white | dark blue-violet | falling snow |
| 80–82 | Rain showers | dynamic grey w/ breaks | dark w/ breaks | heavier rain |
| 85–86 | Snow showers | pale w/ breaks | dark violet | heavier snow |
| 95–99 | Thunderstorm | charcoal + flashes | black + lightning | rain + flash |

- **Time of day:** pick day vs. night theme from `is_day`; optionally tint toward
  golden/orange within ~1h of sunrise/sunset.
- **Accessibility:** every theme must keep text/UI at WCAG AA contrast; overlays sit
  behind a subtle scrim so foreground content stays readable. Respect
  `prefers-reduced-motion` — disable particle animation and use a static gradient.
- Implemented as a `WeatherBackground` component keyed on `theme`, with Framer Motion
  crossfade and a canvas/CSS particle layer.

---

## 7. The agent

### 7.1 Model & loop (provider-agnostic)

A Next.js route handler (`/api/chat`) runs a **provider-agnostic agent loop** via the
**Vercel AI SDK** (`streamText` with `tools` + `maxSteps`), which drives the request →
tool-execute → loop cycle across **any** supported provider. Data tools run server-side;
the final assistant text streams to the client. Swapping models is an env change, not a
code change.

- **Default:** **local Gemma via Ollama** (`LLM_PROVIDER=ollama`, `LLM_MODEL=gemma4:latest`) —
  free, no key, offline. Resolved at runtime from `LLM_PROVIDER` + `LLM_MODEL`
  (see [§7.5](#75-provider-abstraction)); other providers add later by env only.
- **Requirement:** the chosen model **must support tool/function calling** and,
  ideally, **streaming**. This is the one hard constraint on model choice.
- ✅ **Tool-calling (validated):** the default `gemma4:latest` (8B) advertises `tools`
  capability and has been verified end-to-end (geocode → weather → find_places →
  present_scene). **The Ollama provider must use the OpenAI-compatible endpoint** (`/v1`,
  via `@ai-sdk/openai`), not the native `/api` path — the native path can swallow output
  for *thinking* models like Gemma and skip tool calls entirely. If you swap in a smaller
  Gemma without tool support, either pick a tool-capable local model (Llama 3.x / Qwen
  2.5) or fall back to a **structured-output / ReAct prompt**. The pluggable design (R6)
  makes either switch a config change, not a rewrite.
- **Agentic loop:** `maxSteps` (e.g. 8) lets the model chain tool calls (geocode →
  weather → find_places → present_scene) before its final reply.
- **Streaming:** yes — text deltas stream to the chat panel; the `present_scene` tool
  emits the scene mid-loop.
- **Provider-specific knobs** (reasoning depth, "thinking"/effort, temperature) are
  optional and passed through per provider via `providerOptions` — the core loop and
  tools do not depend on any of them.

### 7.2 System prompt (draft)

```
You are a friendly local guide. The user talks to you about places they might visit.
For any place they mention:
  1. Resolve it to coordinates with geocode_place.
  2. Get conditions with get_weather.
  3. Suggest activities that FIT the weather — indoor/covered options when wet or cold,
     scenic/outdoor options when clear, shade and hydration when hot.
  4. Find real, specific spots with find_places for the activities you recommend.
  5. Call present_scene once you have place + weather + activities so the page can render.
Then reply conversationally: state the conditions briefly, then 3–6 suggestions with a
one-line reason each. Keep it warm and concise. If the user gives intent (sunny, cheap,
kid-friendly), honor it. For follow-ups, update the scene rather than starting over.
When you have enough to act, act — don't ask for confirmation you don't need.
```

### 7.3 Tools

Data tools execute on the server and return results to the model. `present_scene` is an
**effect tool**: the route intercepts its input, forwards it to the client over SSE to
render the scene, and returns a short ack so the loop continues to the prose reply.

```jsonc
// geocode_place — Google Geocoding API
{
  "name": "geocode_place",
  "description": "Resolve a place name to coordinates and a canonical name. Call this first for any place the user mentions.",
  "input_schema": {
    "type": "object",
    "properties": { "query": { "type": "string", "description": "Place as the user said it, e.g. 'Kyoto' or 'downtown Denver'" } },
    "required": ["query"]
  }
}

// get_weather — Open-Meteo (no key)
{
  "name": "get_weather",
  "description": "Current conditions + daily forecast for coordinates. Returns WMO weather_code, temperature, precipitation, is_day, sunrise/sunset.",
  "input_schema": {
    "type": "object",
    "properties": {
      "lat": { "type": "number" },
      "lng": { "type": "number" },
      "days": { "type": "integer", "description": "Forecast days, 1-7", "default": 3 }
    },
    "required": ["lat", "lng"]
  }
}

// find_places — Google Places API (New) Text/Nearby Search
{
  "name": "find_places",
  "description": "Find real points of interest near coordinates matching a query or category (e.g. 'covered market', 'museum', 'scenic viewpoint'). Returns name, location, rating, types, and place_id.",
  "input_schema": {
    "type": "object",
    "properties": {
      "lat": { "type": "number" },
      "lng": { "type": "number" },
      "query": { "type": "string", "description": "What to look for, tailored to the weather" },
      "limit": { "type": "integer", "default": 6 }
    },
    "required": ["lat", "lng", "query"]
  }
}

// present_scene — effect tool; input is rendered by the client
{
  "name": "present_scene",
  "description": "Render the visual scene for the user. Call once you know the place, weather, and activities.",
  "input_schema": {
    "type": "object",
    "properties": {
      "place": {
        "type": "object",
        "properties": {
          "name": { "type": "string" },
          "lat": { "type": "number" },
          "lng": { "type": "number" }
        },
        "required": ["name", "lat", "lng"]
      },
      "weather": {
        "type": "object",
        "properties": {
          "weather_code": { "type": "integer" },
          "is_day": { "type": "boolean" },
          "temp_c": { "type": "number" },
          "summary": { "type": "string", "description": "One short line, e.g. 'Cool and overcast, drizzle by afternoon'" }
        },
        "required": ["weather_code", "is_day", "temp_c", "summary"]
      },
      "activities": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "title": { "type": "string" },
            "reason": { "type": "string", "description": "Why it fits the weather" },
            "place_id": { "type": "string", "description": "Google place_id if it maps to a map marker" }
          },
          "required": ["title", "reason"]
        }
      },
      "map_markers": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "name": { "type": "string" },
            "lat": { "type": "number" },
            "lng": { "type": "number" },
            "place_id": { "type": "string" },
            "rating": { "type": "number" }
          },
          "required": ["name", "lat", "lng"]
        }
      }
    },
    "required": ["place", "weather", "activities", "map_markers"]
  }
}
```

### 7.4 Route sketch (TypeScript, provider-agnostic)

```ts
// app/api/chat/route.ts  (illustrative — Vercel AI SDK)
import { streamText, tool } from "ai";
import { z } from "zod";
import { resolveModel } from "@/lib/agent/provider"; // §7.5

export async function POST(req: Request) {
  const { messages } = await req.json();

  const result = streamText({
    model: resolveModel(),          // ← picked from env; any provider
    system: SYSTEM_PROMPT,
    messages,
    maxSteps: 8,                    // enables the agentic tool-call loop
    tools: {
      // Data tools: execute server-side, return data to the model.
      geocode_place: tool({ description: "…", parameters: z.object({ query: z.string() }), execute: geocodeImpl }),
      get_weather:   tool({ description: "…", parameters: z.object({ lat: z.number(), lng: z.number(), days: z.number().optional() }), execute: weatherImpl }),
      find_places:   tool({ description: "…", parameters: z.object({ lat: z.number(), lng: z.number(), query: z.string(), limit: z.number().optional() }), execute: placesImpl }),

      // Effect tool: forward the scene to the client, return an ack to the model.
      present_scene: tool({
        description: "Render the visual scene for the user.",
        parameters: SceneSchema, // §7.3
        execute: async (scene) => { emitSceneEvent(scene); return "Scene displayed to the user."; },
      }),
    },
    // Optional per-provider knobs (ignored by providers that don't support them):
    // providerOptions: { anthropic: { thinking: { type: "adaptive" } } },
  });

  // Streams assistant text to the chat panel; scene events piggyback via a data stream.
  return result.toDataStreamResponse();
}
```

> The SDK executes each tool's `execute` automatically and loops up to `maxSteps`. The
> tools (§7.3) are plain JSON/Zod schemas — **identical across providers**. Only
> `resolveModel()` changes when you switch vendors. No secrets ever reach the browser.

### 7.5 Provider abstraction

A single `resolveModel()` helper maps env config to an AI SDK model instance. Adding a
provider = adding one line + its provider package; nothing else in the app changes.

```ts
// lib/agent/provider.ts (as implemented)
import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";

export function resolveModel() {
  // Default: local Gemma via Ollama — free, no key. Others add later by env.
  const provider = process.env.LLM_PROVIDER ?? "ollama";
  const model = process.env.LLM_MODEL ?? "gemma4:latest";
  switch (provider) {
    case "ollama": // Ollama's OpenAI-compatible endpoint → reliable tool calling
      return createOpenAI({ baseURL: "http://localhost:11434/v1", apiKey: "ollama" })(model);
    case "anthropic": return createAnthropic()(model);
    case "openai":    return createOpenAI()(model);
    case "google":    return createGoogleGenerativeAI()(model);
    default: throw new Error(`Unknown LLM_PROVIDER: ${provider}`);
  }
}
```

> **Default is local Gemma** (`ollama` + `gemma4:latest`) so the whole app runs with **no
> LLM API key or cost**. To add a hosted model later, `npm i` its provider package, add a
> `case`, and set `LLM_PROVIDER`/`LLM_MODEL` + that provider's key. The only requirement
> (§7.1) is **tool-calling** support. Note the Ollama case points at the `/v1`
> OpenAI-compatible endpoint — see the §7.1 tool-calling note for why.

---

## 8. External integrations

### 8.1 Weather — Open-Meteo (no key)
```
GET https://api.open-meteo.com/v1/forecast
      ?latitude={lat}&longitude={lng}
      &current=temperature_2m,weather_code,is_day,precipitation
      &daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset
      &forecast_days={days}&timezone=auto
```
Returns everything needed for both the description and the background theme (§6).

### 8.2 Geocoding — Google Geocoding API
`place text → { formattedName, lat, lng, country }`. Server-side; cache repeated lookups.

### 8.3 Places — Google Places API (New)
Text Search / Nearby Search near the place, filtered by the weather-aware `query` the
agent chooses. Return `name`, `location`, `rating`, `types`, `place_id`. `place_id` links
activity cards to map markers and to a Google Maps deep link.

### 8.4 Map rendering — client
`@vis.gl/react-google-maps` renders the map centered on `place`, drops markers from
`map_markers`, shows an info window on click (name, rating, "Open in Google Maps"), and
fits bounds to include all markers.

---

## 9. Dynamic UI/UX (R4)

- **Streaming chat:** assistant tokens appear live; a typing/《working》indicator shows
  during tool calls.
- **Progressive scene reveal:** background transitions the moment weather is known; the
  weather card, map, and activity cards animate in (Framer Motion stagger).
- **Weather-reactive chrome:** accent colors, card glass tint, and particle overlay all
  derive from the active theme.
- **In-place updates:** follow-ups re-theme the background, re-fit the map, and
  add/replace activity cards without a full reload.
- **Empty/loading/error states:** friendly placeholder before first place; graceful
  messaging if geocoding fails or a place is ambiguous (agent asks a clarifying question).
- **Reduced motion & contrast:** honor `prefers-reduced-motion`; maintain AA contrast in
  every theme.

---

## 10. Project structure (proposed)

```
agentic-weather-app/
├── app/
│   ├── page.tsx                 # two-panel layout (chat + scene)
│   ├── api/chat/route.ts        # agent tool-runner loop + SSE
│   └── layout.tsx
├── components/
│   ├── Chat/                    # ChatPanel, MessageList, Composer
│   ├── Scene/
│   │   ├── WeatherBackground.tsx  # theme + particle overlay (§6)
│   │   ├── WeatherCard.tsx
│   │   ├── MapView.tsx            # @vis.gl/react-google-maps
│   │   └── ActivityCards.tsx
├── lib/
│   ├── agent/tools.ts           # geocode/weather/places/present impls
│   ├── agent/prompt.ts          # system prompt
│   ├── agent/provider.ts        # resolveModel() — pluggable LLM provider (§7.5)
│   ├── weather/wmo.ts           # WMO code → theme mapping (§6)
│   └── sse.ts                   # SSE helpers
├── store/scene.ts               # Zustand scene store
├── .env.local                   # keys (gitignored)
└── SPEC.md
```

### Environment variables
```
# LLM provider selection (pluggable). Default = local Gemma via Ollama (no key).
LLM_PROVIDER=ollama         # ollama | anthropic | openai | google | …
LLM_MODEL=gemma4:latest     # local Gemma (tool-capable); any tool-calling model works

# Provider keys — only needed for HOSTED providers you add later (all server-only)
ANTHROPIC_API_KEY=
OPENAI_API_KEY=
GOOGLE_GENERATIVE_AI_API_KEY=
# ollama (default) needs no key — runs locally at http://localhost:11434
# (pull the model first: `ollama pull gemma4:latest`)

# Google Maps (unrelated to the LLM provider)
GOOGLE_MAPS_API_KEY=             # server: Geocoding + Places
NEXT_PUBLIC_GOOGLE_MAPS_JS_KEY=  # client: Maps JS API (restrict by HTTP referrer)
```
> **LLM keys are server-only.** Switching providers = change `LLM_PROVIDER`/`LLM_MODEL`
> and set that provider's key; no code change. **Google Maps keys are a separate concern:**
> use two — a server key (Geocoding/Places, IP-restricted) and a public Maps-JS key
> (referrer-restricted). Never expose the Places/Geocoding key to the client.

---

## 11. Build phases (milestones)

1. **Scaffold** — Next.js + Tailwind; two-panel layout; static placeholder scene.
2. **Weather + background** — Open-Meteo fetch by hardcoded coords; WMO→theme mapping;
   `WeatherBackground` with transitions and one animated overlay (rain). *No LLM yet.*
3. **Agent core** — `/api/chat` provider-agnostic agent loop (AI SDK `streamText` +
   `resolveModel()`) with `geocode_place` + `get_weather` + `present_scene`; stream chat;
   wire scene events → background + weather card. ✅ Verified on the default local
   `gemma4:latest` via Ollama's OpenAI-compatible endpoint — it chains all four tool calls
   and emits a valid scene. Adding a hosted provider later proves R6.
4. **Maps + places** — `find_places`; `MapView` with markers + info windows; activity
   cards linked to markers.
5. **Polish** — follow-up handling, all weather overlays, reduced-motion/contrast, loading
   & error states, mobile layout.
6. **Stretch** — voice input, multi-place comparison, shareable itinerary links, caching.

---

## 12. Open decisions

| Decision | Recommendation | Alternatives |
|----------|----------------|--------------|
| Framework | Next.js (App Router) | React SPA + separate Node/Express API |
| LLM integration | Vercel AI SDK (`ai`) — provider-agnostic (R6) | Provider SDKs directly + a hand-rolled adapter interface; LangChain.js |
| Default provider/model | **Local Gemma via Ollama** (`gemma4:latest`, tool-capable) — free, no key | Larger/tool-capable local model, or a hosted model (Anthropic / OpenAI / Google) added later via env |
| Maps wrapper | `@vis.gl/react-google-maps` | Raw Google Maps JS API |
| How the agent updates the UI | `present_scene` effect tool over SSE | Structured-output JSON as the final message |
| Weather provider | Open-Meteo (no key) | OpenWeatherMap, WeatherAPI (need keys) |

## 13. Non-goals (v1)

- Accounts, auth, or saved trips (stretch: shareable link only).
- Booking, ticketing, or real-time pricing.
- Native mobile apps (responsive web only).
- Turn-by-turn navigation.

---

## 14. Risks & notes

- **Google billing:** Maps/Places require a billing-enabled account (free monthly credit).
  Open-Meteo lets R1–R4 be built first without it.
- **Places relevance:** the agent's `find_places` query quality determines marker quality;
  invest in the system prompt's weather→query guidance.
- **Rate limits & cost:** cache geocoding; since the LLM is pluggable (R6), switch to a
  cheaper/faster model (or a local Ollama model) via env if usage or cost grows.
- **Local model tool-calling:** the agent is entirely tool-driven. The default
  `gemma4:latest` is tool-capable and verified working via Ollama's OpenAI-compatible
  endpoint (`/v1`) — the native `/api` path is unreliable for *thinking* models and is
  avoided. A smaller Gemma without tool support would need a tool-capable model
  (Llama 3.x / Qwen 2.5) or a ReAct/structured-output fallback; the pluggable design (R6)
  makes that a config change, not a rewrite.
- **Model capability varies by provider:** keep the tool set focused and test each model
  you intend to support. Any model that can't call tools is not usable as-is.
- **Latency:** stream early — start the background transition as soon as weather returns,
  before the agent finishes writing its reply.
```
