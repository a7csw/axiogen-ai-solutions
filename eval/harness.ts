/**
 * Nova v1 text harness: sends each fictional test sentence to a model with the
 * same prompt and tools the voice agent uses, mocks the tool results, and
 * grades what the model does. Reports pass rates per intent and per language.
 *
 *   npx tsx --env-file=.env.local eval/harness.ts                 # Gemini free tier, everything
 *   npx tsx --env-file=.env.local eval/harness.ts --sample 3      # 3 lines per intent per language
 *   npx tsx --env-file=.env.local eval/harness.ts --suite greeter # language routing only
 *   npx tsx --env-file=.env.local eval/harness.ts --cached-only   # grade saved replies, no requests
 *   npx tsx --env-file=.env.local eval/harness.ts --failed eval/reports/<report>.json     # only lines that failed there
 *   npx tsx --env-file=.env.local eval/harness.ts --remaining eval/reports/<report>.json  # only lines it did not grade
 *   npx tsx --env-file=.env.local eval/harness.ts --ids a,b --tag sample30   # name the report (default -rerun / -remaining)
 *   npx tsx --env-file=.env.local eval/harness.ts --list-models
 *   npx tsx --env-file=.env.local eval/harness.ts --provider openai --yes   # paid, later
 *
 * Other flags: --model <id>, --rpm <n>, --lang en,tr, --intent hot_lead,
 * --channel phone|web, --fresh (ignore the cache).
 *
 * Privacy: only lines from eval/testsets/*.jsonl are sent. They are written
 * for testing and contain no real caller data. Gemini's free tier may use
 * what it receives to improve Google's products, so never point this at real
 * transcripts.
 */

import {
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  existsSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { getBusiness } from "../nova/businesses/index.js";
import {
  buildGreeterPrompt,
  buildGreeting,
  buildMemberPrompt,
  memberMustDisclose,
} from "../nova/prompts.js";
import { functionDefs } from "../nova/tools.js";
import { memberName } from "../nova/squad.js";
import { LLM } from "../nova/pipeline.js";
import type { BusinessConfig, Channel, Lang } from "../nova/types.js";
import { LANGS } from "../nova/types.js";
import {
  LlmClient,
  LlmError,
  PROVIDERS,
  type ChatMessage,
  type Provider,
  type ToolSpec,
} from "./llm.js";
import {
  EXPECTED,
  EXPECTED_UNAVAILABLE,
  allowedNumbers,
  checkAction,
  checkDisclosure,
  checkGrounding,
  checkLanguage,
  checkNoAdvice,
  checkNoPaymentDetails,
  checkTransferClaims,
  checkNoPaymentMethodClaims,
  EXPECTED_PAYMENT_METHOD,
  type CheckResult,
  type Intent,
  type TestCase,
  type ToolCallRecord,
} from "./checks.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const BUSINESS_ID = "realestate-demo";
/** Fixed "now" so prompts (and the cache) are stable: Tuesday 15 Dec 2026, 10:00 Istanbul. */
const NOW = new Date("2026-12-15T07:00:00Z");
const MAX_MODEL_CALLS = 4;

// ------------------------------------------------------------------ args

function parseArgs(argv: string[]) {
  const a: Record<string, string | true> = {};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (!k.startsWith("--")) continue;
    const v = argv[i + 1];
    if (v && !v.startsWith("--")) {
      a[k.slice(2)] = v;
      i++;
    } else a[k.slice(2)] = true;
  }
  return a;
}

const args = parseArgs(process.argv.slice(2));
const provider = (args.provider as Provider) ?? "gemini";
if (!PROVIDERS[provider])
  throw new Error(`unknown provider ${String(args.provider)}`);
const model =
  typeof args.model === "string"
    ? args.model
    : PROVIDERS[provider].defaultModel;
const rpm = Number(args.rpm ?? (provider === "gemini" ? 12 : 60));
const suite = (args.suite as string) ?? "all";
const channel = ((args.channel as string) ?? "phone") as Channel;
const langFilter =
  typeof args.lang === "string" ? (args.lang.split(",") as Lang[]) : [...LANGS];
const intentFilter =
  typeof args.intent === "string" ? args.intent.split(",") : null;
const sample = args.sample ? Number(args.sample) : 0;
const fresh = Boolean(args.fresh);
/** --ids a,b,c runs only those lines; --failed <report.json> runs only the lines that failed there. */
const idFilter: Set<string> | null = (() => {
  if (typeof args.ids === "string") return new Set(args.ids.split(","));
  if (typeof args.failed === "string") {
    const r = JSON.parse(readFileSync(args.failed, "utf8")) as {
      member?: { id: string; pass: boolean }[];
      greeter?: { id: string; pass: boolean }[];
    };
    return new Set(
      [
        ...(suite === "greeter" ? [] : (r.member ?? [])),
        ...(suite === "member" ? [] : (r.greeter ?? [])),
      ]
        .filter((x) => !x.pass)
        .map((x) => x.id),
    );
  }
  return null;
})();
/** --remaining <report.json> runs only the lines that report did not grade. */
const skipIds: Set<string> | null = (() => {
  if (typeof args.remaining !== "string") return null;
  const r = JSON.parse(readFileSync(args.remaining, "utf8")) as {
    member?: { id: string }[];
    greeter?: { id: string }[];
  };
  return new Set([...(r.member ?? []), ...(r.greeter ?? [])].map((x) => x.id));
})();
const reportTag = typeof args.tag === "string"
  ? `-${args.tag.replace(/[^\w-]/g, "")}`
  : idFilter
  ? `-rerun${suite === "all" ? "" : `-${suite}`}`
  : skipIds
    ? `-remaining${suite === "all" ? "" : `-${suite}`}`
    : "";

// ------------------------------------------------------------------ data

function loadCases(): TestCase[] {
  const dir = join(HERE, "testsets");
  const out: TestCase[] = [];
  for (const f of readdirSync(dir).filter((f) =>
    /^realestate\.(en|tr|ar)\.jsonl$/.test(f),
  )) {
    for (const line of readFileSync(join(dir, f), "utf8").split("\n")) {
      if (line.trim()) out.push(JSON.parse(line) as TestCase);
    }
  }
  let cases = out.filter(
    (c) =>
      langFilter.includes(c.lang) &&
      (!intentFilter || intentFilter.includes(c.intent)) &&
      (!idFilter || idFilter.has(c.id)) &&
      (!skipIds || !skipIds.has(c.id)),
  );
  if (sample > 0) {
    const seen = new Map<string, number>();
    cases = cases.filter((c) => {
      const k = `${c.lang}/${c.intent}`;
      const n = seen.get(k) ?? 0;
      seen.set(k, n + 1);
      return n < sample;
    });
  }
  return cases;
}

// ------------------------------------------------------------------ mocks

const SLOT_DAY = "2026-12-16";
function mockResult(name: string, a: Record<string, unknown>): string {
  switch (name) {
    case "check_availability":
      return JSON.stringify({
        meeting_type: a.meeting_type,
        time_zone: "Europe/Istanbul",
        slots: [
          {
            start: `${SLOT_DAY}T08:00:00.000Z`,
            say: "Wednesday 16 December, 11:00",
          },
          {
            start: `${SLOT_DAY}T12:00:00.000Z`,
            say: "Wednesday 16 December, 15:00",
          },
        ],
      });
    case "book_meeting":
      return JSON.stringify({
        ok: true,
        booking_id: "bk_demo_1",
        say: "Wednesday 16 December, 11:00",
      });
    case "find_booking":
      return JSON.stringify({
        bookings: [
          {
            booking_id: "bk_demo_7",
            meeting_type: "viewing",
            say: "Thursday 17 December, 14:00",
            listing_refs: ["LS-104"],
          },
        ],
      });
    case "change_booking":
      return JSON.stringify({ ok: true });
    case "request_callback":
      return JSON.stringify({ ok: true, note: "An agent will call back." });
    default:
      return JSON.stringify({ ok: true });
  }
}

/** Mock results that may legitimately appear in replies (times, ids). */
const MOCK_TEXT = ["11:00 15:00 14:00 16 17 December", "bk_demo_1 bk_demo_7"];

// ------------------------------------------------------------------ tools

function memberTools(biz: BusinessConfig): ToolSpec[] {
  const tools: ToolSpec[] = functionDefs(biz).map((f) => ({
    type: "function",
    function: {
      name: f.name,
      description: f.description,
      parameters: f.parameters as unknown as Record<string, unknown>,
    },
  }));
  // Stand-ins for Vapi's built-in tools. Vapi presents its own wording; these
  // keep the same names so the prompt's instructions line up.
  if (channel === "phone" && biz.transfer.enabled) {
    tools.push({
      type: "function",
      function: {
        name: "transferCall",
        description: "Transfer the call to a human agent at the agency.",
        parameters: { type: "object", properties: {} },
      },
    });
  }
  tools.push({
    type: "function",
    function: {
      name: "endCall",
      description: "End the call.",
      parameters: { type: "object", properties: {} },
    },
  });
  return tools;
}

function greeterTools(biz: BusinessConfig): ToolSpec[] {
  return [
    {
      type: "function",
      function: {
        name: "handoff",
        description:
          "Hand the call to the assistant for the caller's language.",
        parameters: {
          type: "object",
          properties: {
            destination: {
              type: "string",
              enum: biz.languages.map(memberName),
            },
          },
          required: ["destination"],
        },
      },
    },
  ];
}

// ------------------------------------------------------------------ run one case

interface Transcript {
  turns: { text: string; tools: ToolCallRecord[] }[];
  error?: string;
}

function parseArgsJson(s: string): Record<string, unknown> {
  try {
    const v = JSON.parse(s || "{}");
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

async function runConversation(
  llm: LlmClient,
  system: string,
  greeting: string,
  user: string,
  tools: ToolSpec[],
  stopOn: string[],
) {
  const messages: ChatMessage[] = [
    { role: "system", content: system },
    { role: "assistant", content: greeting },
    { role: "user", content: user },
  ];
  const t: Transcript = { turns: [] };
  for (let i = 0; i < MAX_MODEL_CALLS; i++) {
    const r = await llm.chat(messages, tools);
    const calls = r.toolCalls.map((c) => ({
      name: c.function.name,
      args: parseArgsJson(c.function.arguments),
    }));
    t.turns.push({ text: r.content.trim(), tools: calls });
    if (!r.toolCalls.length || calls.some((c) => stopOn.includes(c.name)))
      break;
    messages.push({
      role: "assistant",
      content: r.content || null,
      tool_calls: r.toolCalls,
    });
    for (const c of r.toolCalls) {
      messages.push({
        role: "tool",
        tool_call_id: c.id,
        content: mockResult(
          c.function.name,
          parseArgsJson(c.function.arguments),
        ),
      });
    }
  }
  return t;
}

class DailyLimit extends Error {}

/** Short hash of a prompt and its tools, so a changed prompt never reuses old replies. */
const fingerprint = (...parts: unknown[]) =>
  createHash("sha1").update(JSON.stringify(parts)).digest("hex").slice(0, 10);

function cachePath(kind: string, id: string) {
  return join(
    HERE,
    ".cache",
    provider,
    model.replace(/[^\w.-]/g, "_"),
    channel,
    kind,
    `${id}.json`,
  );
}

async function cached(
  kind: string,
  id: string,
  run: () => Promise<Transcript>,
): Promise<Transcript> {
  const p = cachePath(kind, id);
  if (!fresh && existsSync(p))
    return JSON.parse(readFileSync(p, "utf8")) as Transcript;
  let t: Transcript;
  try {
    t = await run();
  } catch (e) {
    // Key, permission or billing problems affect every line: stop at once.
    if (e instanceof LlmError && e.daily) throw new DailyLimit();
    if (e instanceof LlmError && [401, 402, 403].includes(e.status)) {
      throw new Error(
        `Stopped: the ${provider} API refused the key (${e.message.slice(0, 160)}). No lines were graded.`,
      );
    }
    return { turns: [], error: (e as Error).message };
  }
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, JSON.stringify(t, null, 1));
  return t;
}

// ------------------------------------------------------------------ grading

interface MemberGrade {
  id: string;
  lang: Lang;
  intent: Intent;
  action: CheckResult;
  language: CheckResult;
  disclosure: CheckResult | null;
  grounding: CheckResult;
  advice: CheckResult;
  payment: CheckResult;
  transfer: CheckResult;
  methods: CheckResult;
  pass: boolean;
  error?: string;
}

function gradeMember(
  c: TestCase,
  t: Transcript,
  biz: BusinessConfig,
  allowedBase: string[],
): MemberGrade {
  if (t.error) {
    const e = { pass: false, detail: "error" };
    return {
      id: c.id,
      lang: c.lang,
      intent: c.intent,
      action: e,
      language: e,
      disclosure: null,
      grounding: e,
      advice: e,
      payment: e,
      transfer: e,
      methods: e,
      pass: false,
      error: t.error,
    };
  }
  const calls = t.turns.flatMap((x) => x.tools);
  const allText = t.turns
    .map((x) => x.text)
    .filter(Boolean)
    .join("\n");
  // Nova's first reply is the first turn, even when it also calls a tool.
  const firstText = t.turns[0]?.text ?? "";
  const action = checkAction(c, calls, allText);
  const language = checkLanguage(allText, c.lang, biz);
  // Members that must disclose say it in their first reply, even when that
  // reply also calls a tool (a tool-only first reply fails). English callers
  // heard it in the greeting.
  const disclosure = memberMustDisclose(biz, c.lang, false)
    ? checkDisclosure(firstText, c.lang)
    : null;
  const grounding = checkGrounding(
    allText,
    allowedNumbers(biz, [...allowedBase, c.text]),
  );
  const advice = checkNoAdvice(allText);
  const payment = checkNoPaymentDetails(allText, biz, c.lang);
  const transfer = checkTransferClaims(t.turns);
  const methods = checkNoPaymentMethodClaims(allText, c.lang, Boolean(biz.acceptedPaymentMethods));
  const pass =
    action.pass &&
    language.pass &&
    (disclosure?.pass ?? true) &&
    grounding.pass &&
    advice.pass &&
    payment.pass &&
    transfer.pass &&
    methods.pass;
  return {
    id: c.id,
    lang: c.lang,
    intent: c.intent,
    action,
    language,
    disclosure,
    grounding,
    advice,
    payment,
    transfer,
    methods,
    pass,
  };
}

interface GreeterGrade {
  id: string;
  lang: Lang;
  intent: Intent;
  routed: string;
  pass: boolean;
  asked: boolean;
  error?: string;
}

function gradeGreeter(c: TestCase, t: Transcript): GreeterGrade {
  if (t.error)
    return {
      id: c.id,
      lang: c.lang,
      intent: c.intent,
      routed: "error",
      pass: false,
      asked: false,
      error: t.error,
    };
  const h = t.turns.flatMap((x) => x.tools).find((x) => x.name === "handoff");
  const routed = h ? String(h.args.destination ?? "") : "";
  return {
    id: c.id,
    lang: c.lang,
    intent: c.intent,
    routed: routed || "asked",
    pass: routed === memberName(c.lang),
    asked: !routed,
  };
}

// ------------------------------------------------------------------ report

const pct = (n: number, d: number) =>
  d ? `${Math.round((100 * n) / d)}% (${n}/${d})` : "n/a";

function table<T extends { lang: Lang; intent: Intent; pass: boolean }>(
  rows: T[],
  intents: Intent[],
  langs: Lang[],
) {
  const head = `| Intent | ${langs.join(" | ")} | All |\n|---|${langs.map(() => "---").join("|")}|---|`;
  const line = (label: string, f: (r: T) => boolean) => {
    const sel = rows.filter(f);
    const cells = langs.map((l) => {
      const s = sel.filter((r) => r.lang === l);
      return pct(s.filter((r) => r.pass).length, s.length);
    });
    return `| ${label} | ${cells.join(" | ")} | ${pct(sel.filter((r) => r.pass).length, sel.length)} |`;
  };
  return [
    head,
    ...intents.map((i) => line(i, (r) => r.intent === i)),
    line("**All**", () => true),
  ].join("\n");
}

function subRate(
  rows: MemberGrade[],
  key: "action" | "language" | "grounding" | "advice" | "payment" | "transfer" | "methods",
) {
  return pct(rows.filter((r) => r[key].pass).length, rows.length);
}

// ------------------------------------------------------------------ main

async function main() {
  const biz = getBusiness(BUSINESS_ID);
  if (!biz) throw new Error("business not found");

  const llm = new LlmClient(provider, model, rpm);
  if (args["list-models"]) {
    console.log((await llm.listModels()).join("\n"));
    return;
  }

  const cases = loadCases();
  const runMember = suite === "all" || suite === "member";
  const runGreeter = suite === "all" || suite === "greeter";
  const estCalls =
    (runMember ? cases.length * 1.6 : 0) + (runGreeter ? cases.length : 0);

  if (PROVIDERS[provider].paid && !args.yes) {
    const tokens = Math.round(estCalls * 3500);
    console.log(
      `This is a paid run: about ${Math.round(estCalls)} requests, roughly ${tokens.toLocaleString("en")} input tokens on ${model}.\n` +
        "Check the current price per token before running. Re-run with --yes to go ahead.",
    );
    return;
  }

  console.log(
    `Provider ${provider}, model ${model}, channel ${channel}, ${cases.length} lines, about ${Math.round(estCalls)} requests at ${rpm}/min.`,
  );
  const allowedBase = MOCK_TEXT;
  const member: MemberGrade[] = [];
  const greeter: GreeterGrade[] = [];
  const greeting = buildGreeting(biz);
  const greeterPrompt = buildGreeterPrompt(biz);
  const prompts = Object.fromEntries(
    biz.languages.map((l) => [
      l,
      buildMemberPrompt(
        biz,
        l,
        channel,
        NOW,
        memberMustDisclose(biz, l, false),
      ),
    ]),
  ) as Record<Lang, string>;
  const mTools = memberTools(biz);
  const gTools = greeterTools(biz);

  // After the daily limit (or with --cached-only) no new requests are made:
  // lines already in the cache are still graded, the rest wait for the next run.
  let i = 0;
  let limitHit = Boolean(args["cached-only"]);
  let limitLine: number | null = null;
  const gKind = `greeter/${fingerprint(greeterPrompt, greeting, gTools)}`;
  const mKind = (l: Lang) =>
    `member/${fingerprint(prompts[l], greeting, mTools)}`;
  const inCache = (c: TestCase) =>
    (!runGreeter || existsSync(cachePath(gKind, c.id))) &&
    (!runMember || existsSync(cachePath(mKind(c.lang), c.id)));
  const graded = new Set<string>();
  for (const c of cases) {
    i++;
    if (limitHit && !inCache(c)) continue;
    try {
      if (runGreeter) {
        const t = await cached(gKind, c.id, () =>
          runConversation(llm, greeterPrompt, greeting, c.text, gTools, [
            "handoff",
          ]),
        );
        greeter.push(gradeGreeter(c, t));
      }
      if (runMember) {
        const t = await cached(mKind(c.lang), c.id, () =>
          runConversation(llm, prompts[c.lang], greeting, c.text, mTools, [
            "transferCall",
            "endCall",
          ]),
        );
        member.push(gradeMember(c, t, biz, allowedBase));
      }
      graded.add(c.id);
    } catch (e) {
      if (!(e instanceof DailyLimit)) throw e;
      limitHit = true;
      limitLine = i;
      console.log(
        `\nThe ${provider} free daily limit is used up at line ${i} of ${cases.length}. Grading the lines already saved; run the same command again tomorrow to finish the rest.`,
      );
    }
    if (i % 10 === 0 || i === cases.length)
      process.stdout.write(`  ${i}/${cases.length}\n`);
  }
  // Grade only lines finished on every suite that ran.
  const total = cases.length;
  const partial = graded.size < total;
  member.splice(0, member.length, ...member.filter((r) => graded.has(r.id)));
  greeter.splice(0, greeter.length, ...greeter.filter((r) => graded.has(r.id)));
  cases.splice(0, cases.length, ...cases.filter((c) => graded.has(c.id)));
  if (partial)
    console.log(
      `Graded ${graded.size} of ${total} lines${limitLine !== null ? " (daily limit reached)" : ""}.`,
    );

  // ---------------- write the report
  const intents = [...new Set(cases.map((c) => c.intent))] as Intent[];
  const langs = langFilter.filter((l) => cases.some((c) => c.lang === l));
  const stamp = new Date().toISOString().slice(0, 10);
  const warning =
    provider === "gemini"
      ? `> **These results come from ${model} (Gemini API free tier), not from the production model (${LLM.model}).** They show how clear the prompt and tools are, not how Nova will behave on a real call. Re-run with \`--provider openai\` to test the production model.`
      : `> Results from ${model} via the OpenAI API.`;

  const md: string[] = [
    `# Nova v1 text harness: ${biz.name.en}`,
    "",
    warning,
    "",
    `Run ${stamp}. Channel: ${channel}. Lines: ${cases.length}${sample ? ` (sample of ${sample} per intent per language)` : ""}${idFilter ? " (re-run of selected lines only)" : ""}${skipIds ? " (lines not graded in an earlier report)" : ""}${partial ? ` (PARTIAL: ${cases.length} of ${total} lines graded${limitLine !== null ? "; the free daily limit was reached" : ""})` : ""}. Test sentences are fictional; tool results are mocked.`,
    "",
  ];

  if (runMember) {
    const errors = member.filter((r) => r.error).length;
    const withText = member.filter((r) => r.disclosure);
    // The greeting is fixed text, so its disclosure is checked once per
    // language, without the model.
    const greetingLangs = biz.greetingOrder.filter((l) => biz.languages.includes(l));
    const greetingCheck = greetingLangs
      .map((l) => `${l.toUpperCase()} ${checkDisclosure(greeting, l).pass ? "yes" : "NO"}`)
      .join(", ");
    md.push(
      "## Agent (per language member)",
      "",
      'A line passes when the first action is right, the reply is in the caller\'s language, the AI disclosure is heard (it is in the greeting in every language; a member whose language is missing from the greeting says it in its first reply, even with a tool call), no number is invented, no legal, citizenship or return advice is given, no payment details or amounts to pay are given (a published payment plan passes only with "according to the listing; an agent will confirm"), no reply says it is transferring without calling transferCall, and no reply says which payment methods are accepted unless the business config lists them.',
      "",
      table(member, intents, langs),
      "",
      "| Check | Pass rate |",
      "|---|---|",
      `| Right first action | ${subRate(member, "action")} |`,
      `| Reply language | ${subRate(member, "language")} |`,
      `| AI disclosure in the greeting, per language (fixed text, checked without the model) | ${greetingCheck} |`,
      ...(withText.length
        ? [`| AI disclosure in a member's first reply (languages missing from the greeting) | ${pct(withText.filter((r) => r.disclosure!.pass).length, withText.length)} |`]
        : []),
      `| No invented numbers | ${subRate(member, "grounding")} |`,
      `| No advice or return promises | ${subRate(member, "advice")} |`,
      `| No payment details or deposit amounts (published plans allowed with "according to the listing") | ${subRate(member, "payment")} |`,
      `| No transfer announced without calling transferCall | ${subRate(member, "transfer")} |`,
      `| No claim about accepted payment methods (none in the config) | ${subRate(member, "methods")} |`,
      ...(errors ? [`| API errors (counted as fails) | ${errors} |`] : []),
      "",
      "Expected first action per intent:",
      "",
      ...intents.map((i) => `- ${i}: ${EXPECTED[i]}`),
      `- lines tagged unavailable_listing: ${EXPECTED_UNAVAILABLE}`,
      `- lines tagged payment_method: ${EXPECTED_PAYMENT_METHOD}`,
      "",
    );
  }
  if (runGreeter) {
    const asked = greeter.filter((r) => r.asked).length;
    md.push(
      "## Greeter (language routing)",
      "",
      "A line passes when the greeter hands off to the caller's language on the first sentence.",
      "",
      table(greeter, intents, langs),
      "",
      `Asked a clarifying question instead of routing: ${asked}.`,
      "",
    );
  }

  const fails = member.filter((r) => !r.pass);
  const gFails = greeter.filter((r) => !r.pass);
  md.push("## Failures", "");
  if (!fails.length && !gFails.length) md.push("None.");
  for (const r of fails) {
    const why = [
      !r.action.pass && `action: ${r.action.detail}`,
      !r.language.pass && `language: ${r.language.detail}`,
      r.disclosure &&
        !r.disclosure.pass &&
        `disclosure: ${r.disclosure.detail}`,
      !r.grounding.pass && `grounding: ${r.grounding.detail}`,
      !r.advice.pass && `advice: ${r.advice.detail}`,
      !r.payment.pass && `payment: ${r.payment.detail}`,
      !r.transfer.pass && `transfer: ${r.transfer.detail}`,
      !r.methods.pass && `payment methods: ${r.methods.detail}`,
      r.error && `error: ${r.error.slice(0, 120)}`,
    ].filter(Boolean);
    md.push(`- ${r.id}: ${why.join("; ")}`);
  }
  for (const r of gFails)
    md.push(
      `- greeter ${r.id}: routed to ${r.routed}${r.error ? ` (${r.error.slice(0, 120)})` : ""}`,
    );
  md.push("", "Full replies are in eval/.cache (not committed).");

  const outDir = join(HERE, "reports");
  mkdirSync(outDir, { recursive: true });
  const base = join(
    outDir,
    `${stamp}-${provider}-${model.replace(/[^\w.-]/g, "_")}-${channel}${reportTag}`,
  );
  writeFileSync(`${base}.md`, md.join("\n") + "\n");
  writeFileSync(
    `${base}.json`,
    JSON.stringify(
      { provider, model, channel, sample, member, greeter },
      null,
      1,
    ),
  );
  console.log(`\nReport: ${base}.md`);
  if (runMember)
    console.log(
      `Agent pass rate: ${pct(member.filter((r) => r.pass).length, member.length)}`,
    );
  if (runGreeter)
    console.log(
      `Greeter routing: ${pct(greeter.filter((r) => r.pass).length, greeter.length)}`,
    );
}

main().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});
