/**
 * Minimal OpenAI-compatible chat client for the text harness.
 *
 * Providers:
 *  - gemini (default): Google's OpenAI-compatible endpoint, free tier, key in
 *    GEMINI_API_KEY. Results are NOT the production model's.
 *  - openai: the production provider, key in OPENAI_API_KEY. Costs money; the
 *    harness asks for --yes before a paid run.
 *
 * Only fictional test sentences from eval/testsets/ are ever sent.
 */

import { LLM } from "../nova/pipeline.js";

export type Provider = "gemini" | "openai";

export interface ChatMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
}

export interface ToolCall {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
}

export interface ToolSpec {
  type: "function";
  function: { name: string; description: string; parameters: Record<string, unknown> };
}

export interface ChatResult {
  content: string;
  toolCalls: ToolCall[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
}

interface ProviderInfo {
  baseUrl: string;
  keyEnv: string;
  defaultModel: string;
  paid: boolean;
}

export const PROVIDERS: Record<Provider, ProviderInfo> = {
  gemini: {
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    keyEnv: "GEMINI_API_KEY",
    // Override with --model; `--list-models` prints what the key can use.
    defaultModel: "gemini-3.1-flash-lite",
    paid: false,
  },
  openai: {
    baseUrl: "https://api.openai.com/v1",
    keyEnv: "OPENAI_API_KEY",
    defaultModel: LLM.model,
    paid: true,
  },
};

export class LlmError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly retryAfterMs?: number,
    readonly daily = false,
  ) {
    super(message);
  }
}

export class LlmClient {
  private nextSlot = 0;
  private readonly key: string;
  readonly info: ProviderInfo;

  constructor(
    readonly provider: Provider,
    readonly model: string,
    private readonly rpm: number,
  ) {
    this.info = PROVIDERS[provider];
    const key = process.env[this.info.keyEnv];
    if (!key) throw new Error(`${this.info.keyEnv} is not set (add it to .env.local).`);
    this.key = key;
  }

  /** Spaces requests evenly to stay under the provider's requests-per-minute limit. */
  private async throttle() {
    const gap = 60_000 / this.rpm;
    const now = Date.now();
    const at = Math.max(now, this.nextSlot);
    this.nextSlot = at + gap;
    if (at > now) await new Promise((r) => setTimeout(r, at - now));
  }

  async listModels(): Promise<string[]> {
    const res = await fetch(`${this.info.baseUrl}/models`, { headers: { Authorization: `Bearer ${this.key}` } });
    if (!res.ok) throw new LlmError(`list models failed (${res.status})`, res.status);
    const body = (await res.json()) as { data?: { id: string }[] };
    return (body.data ?? []).map((m) => m.id.replace(/^models\//, "")).sort();
  }

  async chat(messages: ChatMessage[], tools: ToolSpec[]): Promise<ChatResult> {
    const body: Record<string, unknown> = { model: this.model, messages, tools, max_tokens: LLM.maxTokens };
    if (this.provider === "openai") body.reasoning_effort = LLM.reasoningEffort;

    for (let attempt = 0; ; attempt++) {
      await this.throttle();
      const res = await fetch(`${this.info.baseUrl}/chat/completions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${this.key}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          choices?: { message?: { content?: string | null; tool_calls?: ToolCall[] } }[];
          usage?: ChatResult["usage"];
        };
        const msg = json.choices?.[0]?.message ?? {};
        return { content: msg.content ?? "", toolCalls: msg.tool_calls ?? [], usage: json.usage };
      }
      // Error bodies from these APIs never echo the key, but keep only the first line short.
      const full = (await res.text()).replace(/\s+/g, " ");
      const text = full.slice(0, 300);
      // A per-day quota does not refill by waiting: stop instead of retrying.
      // Match on the whole body: Gemini names the daily metric after the first 300 characters.
      if (res.status === 429 && /per ?day|PerDay|daily/i.test(full)) throw new LlmError(`daily limit reached: ${text}`, 429, undefined, true);
      const retryable = res.status === 429 || res.status >= 500;
      if (!retryable || attempt >= 5) throw new LlmError(`${res.status}: ${text}`, res.status);
      const ra = Number(res.headers.get("retry-after"));
      const wait = Number.isFinite(ra) && ra > 0 ? ra * 1000 : Math.min(60_000, 4000 * 2 ** attempt);
      process.stderr.write(`  ${res.status}, waiting ${Math.round(wait / 1000)} s\n`);
      await new Promise((r) => setTimeout(r, wait));
    }
  }
}
