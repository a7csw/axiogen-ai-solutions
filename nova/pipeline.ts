import type { DeepgramTranscriber, ElevenLabsVoice } from "@vapi-ai/web/dist/api";
import type { Lang } from "./types.js";

/**
 * Speech and model stack per language (Nova v1: speech-to-text → LLM →
 * text-to-speech for every language, so the text test harness exercises the
 * same model the caller talks to).
 *
 * Every member sets an explicit transcriber. The audit found the English
 * assistant sent none, so its endpointing fix never applied
 * (docs/NOVA_SYSTEM_OVERVIEW.md, section 3). v1 fixes that here; the original
 * /demo/novadent assistant is left unchanged on purpose.
 *
 * Choices (Dec 2026, see docs/nova-v1/decisions.md):
 * - Model: gpt-6-luna, Vapi's recommended low-latency tier. reasoningEffort
 *   "none" because OpenAI documents function calling on this model with
 *   effort "none" only. Fallback: gpt-5.6-luna.
 * - Voice: ElevenLabs eleven_flash_v2_5, the only ElevenLabs model whose
 *   language can be pinned in Vapi. Arabic uses a native Saudi female voice.
 * - Greeter transcriber: Deepgram nova-3 "multi" (auto-detects and
 *   code-switches; covers ar, tr and en).
 */

export const LLM = {
  provider: "openai" as const,
  model: "gpt-6-luna" as const,
  fallbackModel: "gpt-5.6-luna" as const,
  reasoningEffort: "none" as const,
  serviceTier: "fast" as const,
  maxTokens: 300,
};

/** Deepgram's silence (ms) before the caller counts as done. Vapi default is 10. */
export const ENDPOINTING_MS = 300;

export const TRANSCRIBER: Record<Lang | "multi", DeepgramTranscriber> = {
  multi: { provider: "deepgram", model: "nova-3", language: "multi", endpointing: ENDPOINTING_MS },
  en: { provider: "deepgram", model: "nova-3", language: "en", endpointing: ENDPOINTING_MS },
  tr: { provider: "deepgram", model: "nova-2", language: "tr", endpointing: ENDPOINTING_MS },
  ar: { provider: "deepgram", model: "nova-3", language: "ar", endpointing: ENDPOINTING_MS },
};

/** Native Saudi female voice ("Nouf", ElevenLabs voice library). */
const VOICE_AR = "VjxKp6w1MCufETfW5zFM";
/** Multilingual female voice for English and Turkish (to be judged on a real call). */
const VOICE_EN_TR = "sarah";

export function voiceFor(lang: Lang | "multi"): ElevenLabsVoice {
  const base: ElevenLabsVoice = {
    voiceId: VOICE_EN_TR,
    provider: "11labs" as const,
    model: "eleven_flash_v2_5" as const,
    stability: 0.5,
    similarityBoost: 0.75,
    useSpeakerBoost: true,
  };
  if (lang === "multi") return base;
  return { ...base, voiceId: lang === "ar" ? VOICE_AR : VOICE_EN_TR, language: lang };
}

// Turn-taking, copied from the tuned values in src/lib/vapi/novaConfig.ts
// (not imported, so the demo clinic file stays untouched).
export const START_SPEAKING_PLAN = {
  waitSeconds: 0.8,
  transcriptionEndpointingPlan: {
    onPunctuationSeconds: 0.5,
    onNoPunctuationSeconds: 2.2,
    onNumberSeconds: 1.2,
  },
};

export const STOP_SPEAKING_PLAN = { numWords: 3, backoffSeconds: 1.5 };

export const ACKNOWLEDGEMENT_PHRASES: Partial<Record<Lang, string[]>> = {
  tr: ["tamam", "evet", "peki", "anladım", "hı hı", "hıhı", "aynen", "tabii", "olur", "doğru", "he", "hı", "tamamdır"],
  ar: ["طيب", "نعم", "أيوه", "ايوه", "تمام", "أوكي", "اوكي", "ماشي", "فهمت", "أكيد", "اها", "آها", "صح", "زين"],
};

export const MAX_CALL_SECONDS = 600;
export const SILENCE_TIMEOUT_SECONDS = 25;
