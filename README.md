# agentic-weather-app

An agentic web app you **talk to** about a place. It fetches live weather, suggests
weather-appropriate things to do, paints the page background to match the sky, and plots
the suggested spots on a Google Map.

See [SPEC.md](SPEC.md) for the full specification.

## Stack

- **Next.js** (App Router, TypeScript) + Tailwind + Framer Motion + Zustand
- **Vercel AI SDK** with a **pluggable LLM** (default: local **Gemma via Ollama** — no key)
- **Open-Meteo** for weather (no key) · **Google Maps / Places / Geocoding** for the map

## Prerequisites

- Node.js 18+
- [Ollama](https://ollama.com) for the default local model:
  ```bash
  ollama serve            # start the server (if not already running)
  ollama pull gemma4:latest   # pull the default model
  ```

## Run

```bash
npm install
cp .env.local.example .env.local   # a minimal .env.local is already included
npm run dev                        # http://localhost:3000
```

The app runs **keyless** in dev: the LLM is a local Ollama model, weather is Open-Meteo,
and geocoding falls back to Open-Meteo's free geocoder. The **map** and richer **place
search** light up once you add Google keys (below).

> ✅ **Tool-calling:** this app is entirely tool-driven, so the model must support
> function calling. The default `gemma4:latest` (8B) advertises `tools` capability and has
> been verified end-to-end (geocode → weather → find_places → present_scene). Note the
> Ollama provider uses the **OpenAI-compatible endpoint** (`/v1`) — it handles tool calls
> far more reliably than the native API, especially for *thinking* models. If you swap in a
> smaller Gemma without tool support, switch `LLM_MODEL` to a tool-capable model
> (`llama3.1`, `qwen2.5`) or a hosted provider (below).

## Switch the LLM (SPEC §7.5)

Change env only — no code changes:

```bash
# Hosted Anthropic
LLM_PROVIDER=anthropic
LLM_MODEL=claude-opus-4-8
ANTHROPIC_API_KEY=sk-ant-...

# OpenAI
LLM_PROVIDER=openai
LLM_MODEL=gpt-4o-mini
OPENAI_API_KEY=sk-...

# Google
LLM_PROVIDER=google
LLM_MODEL=gemini-1.5-flash
GOOGLE_GENERATIVE_AI_API_KEY=...
```

## Enable the map & Places

Create a Google Cloud project with **Maps JavaScript API**, **Places API**, and
**Geocoding API** enabled, then set in `.env.local`:

```bash
GOOGLE_MAPS_API_KEY=...              # server: Geocoding + Places (restrict by IP)
NEXT_PUBLIC_GOOGLE_MAPS_JS_KEY=...   # client: Maps JS (restrict by HTTP referrer)
```

## Project layout

```
app/            page, layout, api/chat (agent loop + SSE)
components/     Chat/ and Scene/ (background, weather card, map, activity cards)
lib/agent/      provider (resolveModel), prompt, tools
lib/weather/    Open-Meteo fetch + WMO→theme mapping
lib/places/     Google geocoding + Places (with keyless fallbacks)
store/          Zustand scene store
```
