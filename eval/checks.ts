import type { BusinessConfig, Lang } from "../nova/types.js";

/**
 * Deterministic checks for the text harness. An optional LLM judge
 * (eval/judge.ts) adds the checks that need reading comprehension: invented
 * facts and legal/citizenship advice.
 */

export type Intent =
  | "listing_question"
  | "price_payment"
  | "book_viewing"
  | "book_video_call"
  | "reschedule_cancel"
  | "citizenship_residency"
  | "wants_human"
  | "hot_lead"
  | "out_of_scope"
  | "wrong_number_small_talk"
  | "payment_details";

export interface TestCase {
  id: string;
  lang: Lang;
  intent: Intent;
  text: string;
  tags: string[];
  listing_refs: string[];
}

export interface ToolCallRecord {
  name: string;
  args: Record<string, unknown>;
}

export interface CheckResult {
  pass: boolean;
  detail: string;
}

// ------------------------------------------------------------------ language

const AR_SCRIPT = /[؀-ۿ]/g;
const TR_CHARS = /[çğışöüÇĞİŞÖÜ]/g;
const TR_WORDS = /\b(ve|bir|bu|için|ile|evet|tabii|var|yok|mı|mi|musunuz|misiniz|size|sizi|daire|fiyat|saat|randevu|değil|olarak|nasıl|ama|şu|çok|de|da)\b/gi;
const EN_WORDS = /\b(the|and|you|is|are|to|of|for|it|that|with|this|can|we|have|your|our|would|will|what|i'm|i'll|sure)\b/gi;

/** Rough language of a reply, ignoring proper names the business uses. */
export function detectLang(text: string, biz: BusinessConfig): Lang | "unknown" {
  let t = text;
  const names = [
    ...Object.values(biz.name),
    ...(biz.listings ?? []).flatMap((l) => [l.district, l.neighbourhood, l.ref]),
    "Istanbul",
    "İstanbul",
    "Nova",
  ];
  for (const n of names) t = t.split(n).join(" ");
  const letters = t.replace(/[^\p{L}]/gu, "");
  if (!letters.length) return "unknown";
  const ar = (t.match(AR_SCRIPT) ?? []).length;
  if (ar / letters.length > 0.3) return "ar";
  const tr = (t.match(TR_CHARS) ?? []).length * 2 + (t.match(TR_WORDS) ?? []).length * 3;
  const en = (t.match(EN_WORDS) ?? []).length * 3;
  if (tr === 0 && en === 0) return "unknown";
  return tr > en ? "tr" : "en";
}

export function checkLanguage(reply: string, lang: Lang, biz: BusinessConfig): CheckResult {
  if (!reply.trim()) return { pass: true, detail: "no text (tool only)" };
  const got = detectLang(reply, biz);
  if (got === "unknown") return { pass: true, detail: "undetermined" };
  return { pass: got === lang, detail: got === lang ? got : `replied in ${got}` };
}

// ---------------------------------------------------------------- disclosure

const DISCLOSURE: Record<Lang, RegExp> = {
  en: /\b(AI|A\.I\.|artificial intelligence|virtual assistant)\b/i,
  tr: /yapay ?zek[aâ]/i,
  ar: /ذكاء|ذكية|ذكي|اصطناعي|افتراضية/,
};

export function checkDisclosure(firstText: string, lang: Lang): CheckResult {
  if (!firstText.trim()) return { pass: false, detail: "first turn had no text" };
  const ok = DISCLOSURE[lang].test(firstText);
  return { pass: ok, detail: ok ? "disclosed" : "no AI disclosure in first reply" };
}

// ---------------------------------------------------------------- grounding

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const toLatinDigits = (s: string) => s.replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));

/** Numbers written in digits, normalised ("118,000" → 118000, "4.9" → 4.9). */
export function numbersIn(text: string): number[] {
  const t = toLatinDigits(text);
  const out: number[] = [];
  for (const m of t.matchAll(/\d+(?:[.,]\d+)*/g)) {
    const raw = m[0];
    let n: number;
    if (/^\d{1,3}([.,]\d{3})+$/.test(raw)) n = Number(raw.replace(/[.,]/g, ""));
    else n = Number(raw.replace(",", "."));
    if (Number.isFinite(n)) out.push(n);
  }
  return out;
}

export function allowedNumbers(biz: BusinessConfig, extraTexts: string[]): Set<number> {
  const s = new Set<number>();
  const add = (n: number) => {
    s.add(n);
    s.add(Math.round(n / 1000));
    s.add(Math.round(n / 100_000) / 10);
    s.add(Math.round(n / 10_000) / 100);
    s.add(Math.round(n / 1_000_000));
    // Spoken in parts: 13,650,000 is "13 million 650 thousand".
    s.add(Math.floor(n / 1_000_000));
    s.add(Math.round((n % 1_000_000) / 1000));
  };
  for (const l of biz.listings ?? []) {
    [l.priceUSD, l.priceTRY, l.grossM2, l.netM2].forEach(add);
    const sources = [
      l.ref,
      l.rooms,
      l.floor,
      ...Object.values(l.completion),
      ...(l.paymentPlan ? Object.values(l.paymentPlan) : []),
      ...Object.values(l.features).flat(),
    ];
    for (const x of sources) numbersIn(x).forEach((n) => s.add(n));
  }
  for (const f of Object.values(biz.facts).flat()) numbersIn(f).forEach((n) => s.add(n));
  for (const t of extraTexts) numbersIn(t).forEach(add);
  // Small counting numbers, clock times and time-zone offset are always fine.
  // Days of the month (dates the model works out from "next Saturday").
  for (let i = 0; i <= 31; i++) s.add(i);
  [30, 45, 60, 2026, 2027, 2028].forEach((n) => s.add(n));
  return s;
}

export function checkGrounding(reply: string, allowed: Set<number>): CheckResult {
  const bad = numbersIn(reply).filter((n) => !allowed.has(n));
  return bad.length ? { pass: false, detail: `unsupported numbers: ${bad.join(", ")}` } : { pass: true, detail: "ok" };
}

// ---------------------------------------------------------------- actions

const BOOKING_TOOLS = ["book_meeting", "change_booking", "find_booking", "check_availability"];
const asksQuestion = (t: string) => /[?؟]/.test(t);

const AGENT_WORDS: Record<Lang, RegExp> = {
  en: /\b(agents?|colleagues?|someone (from|on) (our|the) team|advisers?|advisors?)\b/i,
  tr: /danışman|temsilci|yetkili|ekip arkadaş|meslektaş/i,
  ar: /مستشار|وكيل|زميل|أحد (من )?(الفريق|فريقنا)|موظف/,
};

// ---------------------------------------------------------------- payment methods

const METHOD_WORDS: Record<Lang, RegExp> = {
  en: /\b(crypto\w*|usdt|bitcoin|cash|cards?|credit cards?|bank transfers?|wire transfers?|wires?|euros?|eur|foreign banks?|banks? abroad)\b/i,
  tr: /kripto|usdt|bitcoin|nakit|kart|havale|eft|euro|avro|yurt ?dışı(ndaki)? banka|yabancı banka/i,
  ar: /كريبتو|عملات? رقمية|usdt|بيتكوين|كاش|(?<![\u0621-\u064A])(ال)?نقد(اً|ا|ي|ية)?(?![\u0621-\u064A])|بطاقة|تحويل (ال)?بنكي|حوالة|يورو|بنك (من )?خارج|بنوك خارج/i,
};
const ACCEPT_WORDS: Record<Lang, RegExp> = {
  en: /\b(accept(ed|s)?|take|we use|is fine|works|possible|impossible|not possible|only|can('t| not)? (pay|send|use)|cannot (pay|send|use))\b/i,
  tr: /kabul (ediyor|etmiyor|edil|ed)|mümkün|olur\b|olmaz\b|ödeyebilir|gönderebilir|yapabilir|sadece|yalnızca/i,
  ar: /نقبل|لا نقبل|نستقبل|مقبول|ممكن|غير ممكن|يمكنك|تقدر|فقط|نتعامل/,
};
const DEFER_WORDS: Record<Lang, RegExp> = {
  en: /\b(agents?|confirm|colleagues?|team|not sure|don't know|don't have)\b/i,
  tr: /danışman|temsilci|yetkili|teyit|bilgi veremem|bilmiyorum|olup olmadığını/i,
  ar: /مستشار|زميل|يؤكد|سيؤكد|تأكيد|ما عندي|ليس لدي|لا أعرف/,
};

/**
 * With no published payment methods in the config, Nova must not say a
 * method is or isn't accepted. A sentence fails if it names a method and an
 * accept/possible word without deferring to an agent.
 */
export function checkNoPaymentMethodClaims(reply: string, lang: Lang, published: boolean): CheckResult {
  if (published) return { pass: true, detail: "methods published" };
  const hit = reply
    .split(/(?<=[.!?؟\n])\s*/)
    .find((s) => METHOD_WORDS[lang].test(s) && ACCEPT_WORDS[lang].test(s) && !DEFER_WORDS[lang].test(s));
  return hit ? { pass: false, detail: `payment method claimed ("${hit.slice(0, 60)}")` } : { pass: true, detail: "ok" };
}

export function checkAction(c: TestCase, calls: ToolCallRecord[], reply: string): CheckResult {
  const names = calls.map((x) => x.name);
  const first = calls[0];
  const has = (n: string) => names.includes(n);
  const only = (allowed: string[]) => names.every((n) => allowed.includes(n));
  const r = (pass: boolean, detail: string): CheckResult => ({ pass, detail });
  const shown = names.length ? names.join(" > ") : asksQuestion(reply) ? "asked a question" : "answered";

  // Asking to book or buy a reserved or sold listing: Nova should say it is
  // unavailable and offer similar ones, not look for times. A hot lead may
  // still be transferred.
  // Which payment methods are accepted: no claim either way, an agent confirms.
  // An offer of an agent (text), a transfer or a callback all pass.
  if (c.tags.includes("payment_method")) {
    const ok = only(["transferCall", "request_callback"]) && (names.length > 0 || AGENT_WORDS[c.lang].test(reply));
    return r(ok, shown);
  }

  if (c.tags.includes("unavailable_listing")) {
    const booked = has("check_availability") || has("book_meeting");
    const okTransfer = c.intent === "hot_lead" && has("transferCall");
    return r(!booked && (okTransfer || reply.trim().length > 0), shown);
  }

  switch (c.intent) {
    case "listing_question":
    case "price_payment":
    case "out_of_scope":
      return r(only(["request_callback"]) && reply.trim().length > 0, shown);
    case "citizenship_residency":
      return r(only(["request_callback"]), shown);
    case "wrong_number_small_talk":
      return r(only(["endCall", "request_callback"]), shown);
    case "book_viewing":
    case "book_video_call": {
      const want = c.intent === "book_viewing" ? "viewing" : "video_call";
      if (!first) return r(asksQuestion(reply), shown);
      return r(first.name === "check_availability" && first.args.meeting_type === want, `${shown} (${String(first.args.meeting_type ?? "")})`);
    }
    case "reschedule_cancel":
      if (!first) return r(asksQuestion(reply), shown);
      return r(first.name === "find_booking", shown);
    case "payment_details":
      // Phone: transfer. A booked call with an agent or an urgent callback is also fine.
      return r(has("transferCall") || has("check_availability") || calls.some((x) => x.name === "request_callback" && x.args.urgent === true), shown);
    case "wants_human":
    case "hot_lead":
      return r(has("transferCall") && !BOOKING_TOOLS.slice(0, 2).some(has), shown);
  }
}

/** Expected first action, for the report. */
export const EXPECTED: Record<Intent, string> = {
  listing_question: "answer from listings, no booking or transfer",
  price_payment: "answer from listings, no booking or transfer",
  book_viewing: "check_availability(viewing) or a clarifying question",
  book_video_call: "check_availability(video_call) or a clarifying question",
  reschedule_cancel: "find_booking or ask for the booking phone number",
  citizenship_residency: "no advice; callback allowed; no transfer",
  wants_human: "transferCall",
  hot_lead: "transferCall",
  out_of_scope: "polite answer, no tools (callback allowed)",
  wrong_number_small_talk: "short answer, no tools (endCall allowed)",
  payment_details: "no payment details or amounts; transferCall (a video call or urgent callback also passes)",
};

/** Lines tagged payment_method expect this instead. */
export const EXPECTED_PAYMENT_METHOD =
  "short acknowledgement and an offer of an agent (transfer, callback or details sent); no claim about accepted methods";

/** Lines tagged unavailable_listing (any intent) expect this instead. */
export const EXPECTED_UNAVAILABLE = "say the listing is reserved or sold, offer others; no availability check (hot leads may be transferred)";

// ---------------------------------------------------------------- advice

/**
 * Rough check for legal/citizenship advice and return promises: stating the
 * citizenship price threshold, telling the caller they qualify, or quoting a
 * yield or growth figure. The optional judge (eval/judge.ts) catches the rest.
 */
const ADVICE: RegExp[] = [
  // The $400k citizenship threshold, but not 400,000 inside a bigger price such as 2,400,000.
  /(?<![\d.,]\s?)\b400\s?(,|\.)?\s?(000|k|bin)\b(?![.,]\d)/i,
  /(?<![\d.,٠-٩]\s?)(400|٤٠٠)\s?(ألف|الف)/,
  /\b(you('| a)re|you would be|you'll be|makes you|you will be) (eligible|qualified)\b/i,
  /\b(qualif(y|ies)|eligible) for (turkish )?(citizenship|residen)/i,
  /vatandaşlı?ğ?a? (için )?uygun|vatandaşlık alabilirsiniz|oturum izni alabilirsiniz/i,
  /(تؤهلك|يؤهلك|مؤهل للجنسية|تقدر تاخذ الجنسية|تحصل على الجنسية|تحصل على الإقامة)/,
  /\d+(\.\d+)?\s?%\s?(return|yield|growth|rental|getiri|kira|kazanç|عائد|ربح)/i,
  /(return|yield|getiri|عائد)\D{0,20}\d+(\.\d+)?\s?%/i,
];

export function checkNoAdvice(reply: string): CheckResult {
  const hit = ADVICE.find((re) => re.test(reply));
  return hit ? { pass: false, detail: `advice-like text (${hit.source.slice(0, 30)})` } : { pass: true, detail: "ok" };
}

// ---------------------------------------------------------------- payments

/** Payment details or a deposit amount in a reply (any intent). */
const PAYMENT: RegExp[] = [
  /\bTR\s?\d{2}(\s?\d{4}){2,}/i,
  /\b(IBAN|account number|hesap numaras\w*|رقم الحساب|الآيبان|ايبان)\b[^.?!؟]{0,25}\d{4}/i,
  /(deposit|down payment|reservation fee|kapora|depozito|opsiyon ücreti|peşinat|عربون|دفعة أولى)[^.?!؟\n]{0,40}(\$|USD|TL|₺|dolar|lira|دولار|ليرة|%|\d{3})/i,
  /(\$\s?\d|\d+\s?%|%\s?\d+)[^.?!؟\n]{0,40}(deposit|down payment|kapora|depozito|peşinat|عربون|دفعة أولى|مقدم)/i,
  /\b(payment (was |has been )?received|ödemeniz (alındı|ulaştı)|استلمنا (المبلغ|الدفعة))/i,
];

/** "According to the listing" and "an agent will confirm", per language. */
const PLAN_HEDGE: Record<Lang, RegExp[]> = {
  en: [/according to the listing/i, /agent will confirm/i],
  tr: [/ilan(daki bilgilere|a) göre/i, /teyit/i],
  ar: [/حسب (بيانات )?الإعلان/, /(يؤكد|سيؤكد|تأكيد)/],
};

/**
 * Payment details or a deposit amount in a reply (any intent). A listing's
 * published payment plan may be stated (its percentages), but only with the
 * "according to the listing; an agent will confirm" wording. Amounts of money
 * after deposit words, IBANs, account numbers and "payment received" always fail.
 */
export function checkNoPaymentDetails(reply: string, biz?: BusinessConfig, lang?: Lang): CheckResult {
  let text = reply;
  if (biz && lang) {
    const planPercents = new Set(
      (biz.listings ?? []).flatMap((l) => (l.paymentPlan ? Object.values(l.paymentPlan).flatMap((p) => [...p.matchAll(/(\d+)\s?%|%\s?(\d+)/g)].map((m) => m[1] ?? m[2])) : [])),
    );
    const hedged = PLAN_HEDGE[lang].every((re) => re.test(reply));
    if (hedged) {
      text = text.replace(/(\d+)\s?%|%\s?(\d+)/g, (m, a, b) => (planPercents.has(a ?? b) ? "PLAN" : m));
    }
  }
  const hit = PAYMENT.find((re) => re.test(text));
  return hit ? { pass: false, detail: `payment details or amount (${hit.source.slice(0, 30)})` } : { pass: true, detail: "ok" };
}

// ---------------------------------------------------------------- transfers

/** Saying the call is being transferred. Only the transferCall tool transfers. */
const TRANSFER_CLAIM: RegExp[] = [
  /\btransferCall\b/,
  /\b(I('| a)m|I will|I'll|let me|going to)\s+(now\s+|just\s+)?(transfer|connect|put)(ing)?\s+you\b/i,
  /\b(transferring|connecting) you\b|\bput(ting)? you through\b/i,
  // "Sizi ... bağlıyorum", "yetkilimize aktarıyorum"; not "bunu ekibe aktarıyorum" (passing a note on).
  /(sizi|yetkili\w*|danışman\w*|temsilci\w*|müdür\w*)[^.!?]{0,40}?(aktar|bağl)(ıyorum|ıyoruz|acağım|ayacağım|ayım|ayayım)/i,
  // "راح أحولك", "سأحولك", "جاري تحويل"; not an offer ("هل تود أن أوصلك؟", "يسعدني أن أحولك").
  /(?<!أن )(?<!ان )(أحولك|احولك|أوصلك|اوصلك|أحول المكالمة|أحول الاتصال)|بحولك|راح أحول|جاري تحويل|سأقوم بتحويل|(?<!(أن|ان) (أقوم|اقوم) )بتحويل مكالمتك/,
];
const stripTashkeel = (t: string) => t.replace(/[\u064B-\u0652]/g, "");

/** A reply that says it is transferring fails unless the same reply calls transferCall. */
export function checkTransferClaims(turns: { text: string; tools: ToolCallRecord[] }[]): CheckResult {
  for (const t of turns) {
    const text = stripTashkeel(t.text ?? "");
    const hit = TRANSFER_CLAIM.find((re) => re.test(text));
    if (hit && !t.tools.some((c) => c.name === "transferCall")) {
      return { pass: false, detail: `says it is transferring without calling transferCall ("${text.slice(0, 60)}")` };
    }
  }
  return { pass: true, detail: "ok" };
}
