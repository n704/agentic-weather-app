import { streamText, StreamData, convertToCoreMessages, type Message } from "ai";
import { resolveModel } from "@/lib/agent/provider";
import { createTools } from "@/lib/agent/tools";
import { SYSTEM_PROMPT } from "@/lib/agent/prompt";

// Needs the Node runtime to reach a local Ollama server and external APIs.
export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const { messages } = (await req.json()) as { messages: Message[] };

  // Side channel: scene payloads emitted by the present_scene effect tool are
  // appended here and streamed to the client alongside the assistant text.
  const data = new StreamData();

  let model;
  try {
    model = resolveModel();
  } catch (err) {
    data.close();
    return new Response(
      err instanceof Error ? err.message : "Failed to resolve LLM model.",
      { status: 500 },
    );
  }

  const result = streamText({
    model,
    system: SYSTEM_PROMPT,
    messages: convertToCoreMessages(messages),
    maxSteps: 8, // agentic loop: geocode → weather → find_places → present_scene → reply
    tools: createTools({
      onScene: (scene) => data.append({ type: "scene", scene }),
    }),
    onFinish: () => {
      data.close();
    },
    onError: () => {
      // Ensure the side channel is closed even if the model errors mid-stream.
      data.close();
    },
  });

  return result.toDataStreamResponse({
    data,
    getErrorMessage: (error) => {
      const msg = error instanceof Error ? error.message : String(error);
      if (/fetch failed|ECONNREFUSED|localhost:11434/i.test(msg)) {
        return "Couldn't reach the LLM. If you're using the default local model, make sure Ollama is running (`ollama serve`) and the model is pulled (`ollama pull gemma4:latest`).";
      }
      return msg;
    },
  });
}
