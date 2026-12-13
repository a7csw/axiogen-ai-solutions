import type {
  CreateAssistantDTO,
  CreateHandoffToolDTO,
  CreateSquadDTO,
  OpenAIModel,
} from "@vapi-ai/web/dist/api";
import type { BusinessConfig, Channel, Lang, Localized } from "./types.js";
import type { MemberTool } from "./tools.js";
import { buildGreeterPrompt, buildGreeting, buildMemberPrompt, buildSingleLanguageGreeting, memberMustDisclose } from "./prompts.js";
import { vapiTools } from "./tools.js";
import {
  ACKNOWLEDGEMENT_PHRASES,
  LLM,
  MAX_CALL_SECONDS,
  SILENCE_TIMEOUT_SECONDS,
  START_SPEAKING_PLAN,
  STOP_SPEAKING_PLAN,
  TRANSCRIBER,
  voiceFor,
} from "./pipeline.js";
import { LEAD_OUTPUT } from "./lead.js";

/**
 * Builds the Vapi squad for a business: a greeter that detects the caller's
 * language and hands off (silently) to the English, Turkish or Arabic member.
 * Used for both channels:
 *  - web: GET /api/nova/squad returns it to /demo/novaestate, which passes it
 *    to vapi.start(undefined, undefined, squad);
 *  - phone: api/vapi/webhook.ts returns it on `assistant-request`.
 * Built on the server at call time, so today's date is current and secrets
 * (server URL bypass, transfer number) never ship in the website bundle.
 */

export interface SquadOptions {
  channel: Channel;
  /** Absolute URL of api/vapi/webhook (tool calls, transfer, end-of-call report). */
  serverUrl: string;
  now?: Date;
}

export const memberName = (lang: Lang) => `Nova-${lang.toUpperCase()}`;
const GREETER_NAME = "Nova-Greeter";

const LANGUAGE_LABEL: Record<Lang, string> = { en: "English", tr: "Turkish", ar: "Arabic" };

const SILENCE_GOODBYE: Localized = {
  en: "I haven't heard anything for a while, so I'll end the call now. Feel free to call back anytime. Goodbye!",
  tr: "Bir süredir sizi duyamıyorum, aramayı sonlandırıyorum. İstediğiniz zaman tekrar arayabilirsiniz. İyi günler!",
  ar: "ما سمعت منك شي من فترة، راح أنهي المكالمة الحين. تقدر تتصل فينا بأي وقت. مع السلامة!",
};

function commonAssistantFields(
  biz: BusinessConfig,
  opts: SquadOptions,
  lang: Lang | "multi",
): Partial<CreateAssistantDTO> {
  const goodbye = SILENCE_GOODBYE[lang === "multi" ? biz.defaultLanguage : lang];
  return {
    maxDurationSeconds: MAX_CALL_SECONDS,
    startSpeakingPlan: START_SPEAKING_PLAN,
    stopSpeakingPlan: {
      ...STOP_SPEAKING_PLAN,
      ...(lang !== "multi" && ACKNOWLEDGEMENT_PHRASES[lang]
        ? { acknowledgementPhrases: ACKNOWLEDGEMENT_PHRASES[lang] }
        : {}),
    },
    hooks: [
      {
        on: "customer.speech.timeout",
        options: { timeoutSeconds: SILENCE_TIMEOUT_SECONDS, triggerMaxCount: 1 },
        do: [{ type: "say", exact: goodbye }, { type: "tool", tool: { type: "endCall" } }],
      },
    ],
    server: { url: opts.serverUrl, timeoutSeconds: 10 },
    // The API takes an array; the SDK 3.1.1 type declares a single string
    // (a generator bug), hence the cast.
    serverMessages: ["end-of-call-report", "transfer-destination-request"] as unknown as CreateAssistantDTO["serverMessages"],
    // KVKK: no audio recording. The transcript stays with Vapi for its
    // retention period (14 days on the current plan); our server stores nothing.
    artifactPlan: { recordingEnabled: false, structuredOutputs: [LEAD_OUTPUT] },
    metadata: { novaBusiness: biz.id, novaChannel: opts.channel, novaVersion: "v1" },
  };
}

function model(systemPrompt: string, tools: (MemberTool | CreateHandoffToolDTO)[]): OpenAIModel {
  return {
    provider: LLM.provider,
    model: LLM.model,
    reasoningEffort: LLM.reasoningEffort,
    serviceTier: LLM.serviceTier,
    maxTokens: LLM.maxTokens,
    promptCacheRetention: "24h",
    messages: [{ role: "system", content: systemPrompt }],
    tools,
  };
}

export function buildMember(
  biz: BusinessConfig,
  lang: Lang,
  opts: SquadOptions,
  standalone = false,
): CreateAssistantDTO {
  const now = opts.now ?? new Date();
  return {
    name: memberName(lang),
    transcriber: TRANSCRIBER[lang],
    model: model(
      buildMemberPrompt(biz, lang, opts.channel, now, memberMustDisclose(biz, lang, standalone)),
      vapiTools(biz, lang, opts.channel, { url: opts.serverUrl }),
    ),
    voice: voiceFor(lang),
    // In a squad the member speaks first with a model-generated reply to what
    // the caller already said (silent handoff). Alone, it greets.
    ...(standalone
      ? { firstMessage: buildSingleLanguageGreeting(biz, lang), firstMessageMode: "assistant-speaks-first" }
      : { firstMessage: "", firstMessageMode: "assistant-speaks-first-with-model-generated-message" }),
    ...commonAssistantFields(biz, opts, lang),
  };
}

export function buildGreeter(biz: BusinessConfig, opts: SquadOptions): CreateAssistantDTO {
  return {
    name: GREETER_NAME,
    transcriber: TRANSCRIBER.multi,
    model: model(buildGreeterPrompt(biz), [
      {
        type: "handoff",
        destinations: biz.languages.map((lang) => ({
          type: "assistant",
          assistantName: memberName(lang),
          description: `The caller speaks ${LANGUAGE_LABEL[lang]}.`,
          contextEngineeringPlan: { type: "all" },
        })),
      },
    ]),
    voice: voiceFor("multi"),
    firstMessage: buildGreeting(biz),
    firstMessageMode: "assistant-speaks-first",
    ...commonAssistantFields(biz, opts, "multi"),
  };
}

export function buildSquad(biz: BusinessConfig, opts: SquadOptions): CreateSquadDTO {
  if (biz.engine !== "v1") throw new Error(`${biz.id} does not run on Nova v1`);
  if (biz.languages.length === 1) {
    return { name: `nova-${biz.id}`, members: [{ assistant: buildMember(biz, biz.languages[0], opts, true) }] };
  }
  return {
    name: `nova-${biz.id}`,
    members: [
      { assistant: buildGreeter(biz, opts) },
      ...biz.languages.map((lang) => ({ assistant: buildMember(biz, lang, opts) })),
    ],
  };
}
