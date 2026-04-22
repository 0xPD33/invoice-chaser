import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";

const DEFAULT_ANTHROPIC_MODEL = "claude-opus-4-7";
const DEFAULT_ANTHROPIC_MAX_TOKENS = 32000;
const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";

export type LlmProvider = "anthropic" | "groq";

let _anthropic: Anthropic | null = null;
let _groq: OpenAI | null = null;

function getAnthropic(): Anthropic {
  if (_anthropic) return _anthropic;
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY is not set. Add it to .env.local.");
  }
  _anthropic = new Anthropic();
  return _anthropic;
}

function getGroq(): OpenAI {
  if (_groq) return _groq;
  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is not set. Add it to .env.local.");
  }
  _groq = new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: "https://api.groq.com/openai/v1",
  });
  return _groq;
}

export function getDefaultProvider(): LlmProvider {
  const forced = process.env.LLM_PROVIDER?.toLowerCase();
  if (forced === "anthropic") return "anthropic";
  if (forced === "groq") return "groq";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (process.env.GROQ_API_KEY) return "groq";
  return "anthropic";
}

export interface JsonChatOptions {
  system: string;
  user: string;
  provider?: LlmProvider;
  /** Used by Groq; ignored on Opus 4.7 (sampling params are removed). */
  temperature?: number;
}

export async function jsonChat<T>(opts: JsonChatOptions): Promise<T> {
  const provider = opts.provider ?? getDefaultProvider();
  return provider === "groq"
    ? groqJsonChat<T>(opts)
    : anthropicJsonChat<T>(opts);
}

async function anthropicJsonChat<T>(opts: JsonChatOptions): Promise<T> {
  const client = getAnthropic();
  const model = process.env.ANTHROPIC_MODEL || DEFAULT_ANTHROPIC_MODEL;

  const stream = client.messages.stream({
    model,
    max_tokens: DEFAULT_ANTHROPIC_MAX_TOKENS,
    thinking: { type: "adaptive" },
    system: [
      {
        type: "text",
        text: opts.system,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [{ role: "user", content: opts.user }],
  });

  const final = await stream.finalMessage();
  const text = final.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  return parseJson<T>(text);
}

async function groqJsonChat<T>(opts: JsonChatOptions): Promise<T> {
  const client = getGroq();
  const model = process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL;

  const completion = await client.chat.completions.create({
    model,
    temperature: opts.temperature ?? 0.4,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: opts.system },
      { role: "user", content: opts.user },
    ],
  });

  const text = completion.choices[0]?.message?.content ?? "";
  return parseJson<T>(text);
}

function parseJson<T>(text: string): T {
  if (!text) throw new Error("Model returned empty response");
  const cleaned = stripJsonFences(text);
  try {
    return JSON.parse(cleaned) as T;
  } catch (err) {
    throw new Error(
      `Model returned invalid JSON: ${
        err instanceof Error ? err.message : String(err)
      }\n\nRaw content:\n${text.slice(0, 500)}`,
    );
  }
}

function stripJsonFences(s: string): string {
  const trimmed = s.trim();
  if (trimmed.startsWith("```")) {
    const withoutOpen = trimmed.replace(/^```(?:json)?\s*/i, "");
    return withoutOpen.replace(/\s*```\s*$/, "");
  }
  return trimmed;
}

export function getModel(): string {
  const provider = getDefaultProvider();
  return provider === "groq"
    ? process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL
    : process.env.ANTHROPIC_MODEL || DEFAULT_ANTHROPIC_MODEL;
}
