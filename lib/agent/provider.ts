import type { LanguageModel } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";

/**
 * Provider abstraction (SPEC §7.5). The LLM is pluggable (R6): the provider and
 * model are chosen from env, so switching vendors is config, not code.
 *
 * Default: local Gemma via Ollama (`ollama` + `gemma4:latest`) — free, no API key.
 */
export function resolveModel(): LanguageModel {
  const provider = process.env.LLM_PROVIDER ?? "ollama";
  const model = process.env.LLM_MODEL ?? "gemma4:latest";

  switch (provider) {
    case "ollama": {
      // Ollama's OpenAI-compatible endpoint (/v1) handles tool calling far more
      // reliably than the native /api path — especially for "thinking" models.
      const ollama = createOpenAI({
        baseURL: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434/v1",
        apiKey: "ollama", // placeholder; Ollama ignores it
      });
      return ollama(model);
    }
    case "anthropic":
      return createAnthropic()(model);
    case "openai":
      return createOpenAI()(model);
    case "google":
      return createGoogleGenerativeAI()(model);
    default:
      throw new Error(
        `Unknown LLM_PROVIDER: "${provider}". Supported: ollama | anthropic | openai | google.`,
      );
  }
}

export function describeModel(): string {
  const provider = process.env.LLM_PROVIDER ?? "ollama";
  const model = process.env.LLM_MODEL ?? "gemma4:latest";
  return `${provider}:${model}`;
}
