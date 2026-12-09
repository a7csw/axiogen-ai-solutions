/**
 * Multi-provider routing for Nova.
 *
 * The shipped demo assistant (`src/lib/vapi/novaConfig.ts`) books a single
 * anonymous slot — Nova never asks *who* the patient wants to see, and
 * `save_booking` writes to one implicit calendar. That works for a solo
 * practice. It does not work for a clinic with four dentists and four
 * calendars.
 *
 * This module layers provider routing on top of that assistant without
 * modifying it:
 *
 *   1. A routing question step is inserted into the conversation flow
 *      ("which doctor, or next available?").
 *   2. `book_with_provider` books against one named provider's calendar.
 *   3. `book_next_available` is the fallback for callers with no preference —
 *      it searches every bookable provider's calendar at once.
 *
 * Structure deliberately mirrors novaConfig.ts: `Record<NovaLanguage, string>`
 * prompt fragments, a tool object per function, and one builder that
 * concatenates the fragments in a fixed order.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * NOTHING HERE IS WIRED TO A LIVE ACCOUNT. Every value in PROVIDER_LIST and
 * CALENDAR_ID_MAP below is an EXAMPLE. See templates/client-config.example.json.
 * ─────────────────────────────────────────────────────────────────────────
 */

import type { CreateAssistantDTO } from "@vapi-ai/web/dist/api";

/** Re-declared rather than imported: this folder is intentionally decoupled from src/. */
export type NovaLanguage = "en" | "tr" | "ar";

// ---------------------------------------------------------------------------
// PLACEHOLDER — fill in per client
// ---------------------------------------------------------------------------

/**
 * PLACEHOLDER — fill in per client.
 *
 * One entry per bookable provider at the practice. Populated at onboarding from
 * `providers[]` in the client config file.
 *
 * - `id`          stable slug; the value the model passes back in `provider_id`
 * - `calendarId`  the key into CALENDAR_ID_MAP (kept separate so calendars can
 *                 be re-pointed without changing the id the model was taught)
 * - `displayName` how Nova says the name out loud, per language. Arabic and
 *                 Turkish transliterations matter here — a Deepgram/Azure
 *                 transcript of "Dr. Yılmaz" spoken in Arabic will not match
 *                 the Latin spelling, so give Nova both.
 * - `specialties` used only to answer "which doctor does implants?"; Nova must
 *                 never invent a specialty that is not in this list (see the
 *                 grounding rules in novaConfig.ts).
 * - `bookable`    set false for providers who exist in the digest but must not
 *                 be offered to callers (e.g. a visiting specialist).
 */
export interface NovaProvider {
  id: string;
  calendarId: string;
  displayName: Record<NovaLanguage, string>;
  specialties: Record<NovaLanguage, string[]>;
  bookable: boolean;
}

export const PROVIDER_LIST: NovaProvider[] = [
  {
    id: "EXAMPLE_dr_yilmaz",
    calendarId: "EXAMPLE_dr_yilmaz",
    displayName: {
      en: "Dr. Yilmaz",
      tr: "Dr. Yılmaz",
      ar: "الدكتور يلماز",
    },
    specialties: {
      en: ["general dentistry", "cleanings", "checkups"],
      tr: ["genel diş hekimliği", "temizlik", "kontrol"],
      ar: ["طب الأسنان العام", "التنظيف", "الفحص"],
    },
    bookable: true,
  },
  {
    id: "EXAMPLE_dr_demir",
    calendarId: "EXAMPLE_dr_demir",
    displayName: {
      en: "Dr. Demir",
      tr: "Dr. Demir",
      ar: "الدكتورة دمير",
    },
    specialties: {
      en: ["implants", "extractions", "oral surgery"],
      tr: ["implant", "çekim", "ağız cerrahisi"],
      ar: ["الزراعة", "الخلع", "جراحة الفم"],
    },
    bookable: true,
  },
  {
    id: "EXAMPLE_dr_kaya",
    calendarId: "EXAMPLE_dr_kaya",
    displayName: {
      en: "Dr. Kaya",
      tr: "Dr. Kaya",
      ar: "الدكتور كايا",
    },
    specialties: {
      en: ["whitening", "cosmetic dentistry", "fillings"],
      tr: ["beyazlatma", "estetik diş hekimliği", "dolgu"],
      ar: ["التبييض", "تجميل الأسنان", "الحشو"],
    },
    bookable: true,
  },
];

/**
 * PLACEHOLDER — fill in per client.
 *
 * Maps `NovaProvider.calendarId` to the real calendar identifier in whatever
 * system the practice actually uses. The shape of the right-hand side depends
 * on the integration:
 *
 *   Google Calendar   "dr.yilmaz@examplecliniс.com" or a raw calendar ID
 *   Cal.com           the event-type ID as a string
 *   Dentrix / OpenDental  the provider code from the practice-management system
 *
 * Nova never sees these values — they are resolved server-side by the webhook
 * that receives the tool call. Keeping them out of the prompt is deliberate:
 * calendar IDs in a system prompt end up spoken aloud on a bad turn.
 */
export const CALENDAR_ID_MAP: Record<string, string> = {
  EXAMPLE_dr_yilmaz: "EXAMPLE_calendar_id_yilmaz@clinic.example.com",
  EXAMPLE_dr_demir: "EXAMPLE_calendar_id_demir@clinic.example.com",
  EXAMPLE_dr_kaya: "EXAMPLE_calendar_id_kaya@clinic.example.com",
};

/**
 * PLACEHOLDER — fill in per client.
 *
 * Where Vapi POSTs the tool calls. This must be the n8n webhook (or your own
 * endpoint) that owns calendar writes — CALENDAR_ID_MAP is resolved there.
 */
export const BOOKING_WEBHOOK_URL = "EXAMPLE_https://n8n.example.com/webhook/nova-booking";

// ---------------------------------------------------------------------------
// Prompt fragments
// ---------------------------------------------------------------------------

/**
 * The routing question. Inserted into the flow *after* the patient states what
 * they need and *before* any date/time is collected — asking for a provider
 * after a time has been agreed means re-negotiating the time when that provider
 * turns out to be booked.
 *
 * Phrased so "next available" is an equally weighted option, not an afterthought.
 * Callers who are asked "which doctor would you like?" alone will guess a name
 * rather than admit they have no preference, and a guessed name is a worse
 * booking than an honest next-available.
 */
const ROUTING_QUESTION: Record<NovaLanguage, string> = {
  en: `

PROVIDER ROUTING — ASK THIS BEFORE COLLECTING A DATE OR TIME:
Once you know what the patient is coming in for, ask which provider they want, and offer next-available in the same breath:
"Which doctor would you like to see, or would you like the next available appointment?"

Handle their answer as follows:
- They name a doctor from the provider list → use that provider.
- They say "next available", "whoever's free", "I don't mind", "first opening", or anything equivalent → use the next-available path. Do NOT push them to choose a name.
- They ask who does a particular treatment → answer ONLY from the specialties listed for each provider above. If the treatment is not listed against any provider, say you'll have the clinic confirm which dentist handles it, and offer next available in the meantime.
- They name someone who is not on the provider list → say plainly that you don't see that name on your list, read back the providers you do have, and offer next available.
- They ask which doctor is better, or who you'd recommend → you do not rank or recommend providers. Say the clinic can advise on that, and offer next available or a specific name they choose.

Ask this question ONCE. If the patient has already named a doctor unprompted, do not ask again — confirm the name back to them and move on.`,

  tr: `

HEKİM YÖNLENDİRME — TARİH VEYA SAAT ALMADAN ÖNCE BUNU SOR:
Hastanın hangi işlem için geldiğini öğrendikten sonra hangi hekimi istediğini sor ve aynı cümlede en yakın uygun randevuyu da öner:
"Hangi hekimimizden randevu almak istersiniz, yoksa en yakın uygun randevuyu mu tercih edersiniz?"

Cevabı şöyle değerlendir:
- Hekim listesindeki bir isim söylerse → o hekimi kullan.
- "En yakın", "kim müsaitse", "fark etmez", "ilk boş saat" veya benzeri bir şey derse → en yakın uygun randevu yolunu kullan. İsim seçmesi için ASLA ısrar etme.
- Belirli bir tedaviyi kimin yaptığını sorarsa → SADECE yukarıda her hekim için listelenen uzmanlıklardan cevap ver. Tedavi hiçbir hekimin listesinde yoksa, kliniğin hangi hekimin ilgilendiğini teyit edeceğini söyle ve bu arada en yakın uygun randevuyu öner.
- Listede olmayan bir isim söylerse → o ismi listende göremediğini açıkça söyle, elindeki hekimleri say ve en yakın uygun randevuyu öner.
- Hangi hekimin daha iyi olduğunu veya kimi önerdiğini sorarsa → hekimleri sıralamaz ve tavsiye etmezsin. Kliniğin bu konuda bilgi verebileceğini söyle, en yakın uygun randevuyu ya da seçeceği bir ismi öner.

Bu soruyu BİR KEZ sor. Hasta zaten kendiliğinden bir hekim adı söylediyse tekrar sorma — ismi teyit et ve devam et.`,

  ar: `

توجيه الطبيب — اسألي هذا قبل أخذ أي تاريخ أو وقت:
بعد أن تعرفي سبب زيارة المريض، اسأليه أي طبيب يفضل، واعرضي أقرب موعد متاح في الجملة نفسها:
"مع أي دكتور تحب تحجز، ولا تفضل أقرب موعد متاح؟"

تعاملي مع إجابته كالتالي:
- ذكر اسم طبيب من قائمة الأطباء → استخدمي ذلك الطبيب.
- قال "أقرب موعد" أو "أي دكتور متاح" أو "ما يفرق" أو "أول فرصة" أو ما شابه → استخدمي مسار أقرب موعد متاح. لا تضغطي عليه ليختار اسماً أبداً.
- سأل من يقوم بعلاج معين → أجيبي فقط من التخصصات المذكورة لكل طبيب أعلاه. إذا لم يكن العلاج مذكوراً لدى أي طبيب، قولي إن العيادة ستؤكد أي طبيب يختص به، واعرضي أقرب موعد متاح في هذه الأثناء.
- ذكر اسماً غير موجود في القائمة → قولي بوضوح إنك لا ترين هذا الاسم في قائمتك، اذكري الأطباء المتاحين لديك، واعرضي أقرب موعد متاح.
- سأل أي طبيب أفضل أو من تنصحين به → أنتِ لا تفاضلين بين الأطباء ولا تنصحين بأحدهم. قولي إن العيادة تستطيع إفادته بذلك، واعرضي أقرب موعد متاح أو أي اسم يختاره.

اسألي هذا السؤال مرة واحدة. إذا كان المريض قد ذكر اسم طبيب من تلقاء نفسه، لا تسألي مرة أخرى — أكدي الاسم له وتابعي.`,
};

/**
 * Builds the spoken provider roster that gets injected into the system prompt.
 * Only `bookable` providers are listed — anything Nova can read, Nova will
 * eventually offer.
 */
function buildProviderRoster(language: NovaLanguage, providers: NovaProvider[]): string {
  const heading: Record<NovaLanguage, string> = {
    en: "\n\nPROVIDERS AT THIS PRACTICE (this list is complete — never mention a dentist who is not on it):",
    tr: "\n\nBU KLİNİKTEKİ HEKİMLER (bu liste eksiksizdir — listede olmayan bir hekimden asla bahsetme):",
    ar: "\n\nأطباء هذه العيادة (هذه القائمة كاملة — لا تذكري أبداً طبيباً غير موجود فيها):",
  };

  const lines = providers
    .filter((p) => p.bookable)
    .map((p) => `- ${p.displayName[language]} — ${p.specialties[language].join(", ")}`);

  return `${heading[language]}\n${lines.join("\n")}`;
}

// ---------------------------------------------------------------------------
// Tools
// ---------------------------------------------------------------------------

/**
 * Book against one named provider's calendar.
 *
 * Same five required fields as `save_booking` in novaConfig.ts, plus
 * `provider_id`. The five-field booking protocol from the base config still
 * applies unchanged — this tool does not relax it.
 *
 * `provider_id` is an enum over the configured providers so the model cannot
 * invent a doctor: an unknown name fails validation at the webhook instead of
 * silently creating a booking against nobody.
 */
export function buildBookWithProviderTool(providers: NovaProvider[]) {
  const bookableIds = providers.filter((p) => p.bookable).map((p) => p.id);

  return {
    type: "function" as const,
    function: {
      name: "book_with_provider",
      description:
        "Record a confirmed patient appointment with a SPECIFIC named provider. Call this ONCE per conversation, only AFTER collecting all five required fields AND the patient has named a provider from the provider list. If the patient has no preference, call book_next_available instead.",
      parameters: {
        type: "object",
        properties: {
          provider_id: {
            type: "string",
            enum: bookableIds,
            description:
              "The id of the provider the patient asked for. Must be one of the listed values — never guess or invent one.",
          },
          patient_name: {
            type: "string",
            description: "Full name of the patient (first and last name)",
          },
          phone_number: {
            type: "string",
            description: "Patient's phone number as they provided it",
          },
          appointment_type: {
            type: "string",
            description: "One of: cleaning, checkup, filling, whitening, extraction, implant",
          },
          appointment_date: {
            type: "string",
            description:
              "The appointment date, either ISO format or natural language as given by the patient (e.g., 'Monday', 'April 22', 'next Tuesday')",
          },
          appointment_time: {
            type: "string",
            description: "The appointment time of day (e.g., '2pm', '14:00')",
          },
          language: {
            type: "string",
            enum: ["en", "tr", "ar"],
            description:
              "The language this call was conducted in. Downstream reminder and recall messages are sent in this language.",
          },
        },
        required: [
          "provider_id",
          "patient_name",
          "phone_number",
          "appointment_type",
          "appointment_date",
          "appointment_time",
          "language",
        ],
      },
    },
  };
}

/**
 * Fallback path: the patient has no provider preference.
 *
 * Deliberately a separate tool rather than a magic `provider_id: "any"` value.
 * Two reasons: the model routes on tool *names* far more reliably than on enum
 * values, and the webhook does genuinely different work — a single-calendar
 * write versus a cross-calendar availability search.
 *
 * `preferred_window` is optional and free-text ("mornings", "after 5", "this
 * week"). Most no-preference callers still have a rough constraint, and
 * capturing it avoids a callback to renegotiate.
 */
export const bookNextAvailableTool = {
  type: "function" as const,
  function: {
    name: "book_next_available",
    description:
      "Record a confirmed patient appointment with WHICHEVER provider is free soonest. Call this ONCE per conversation when the patient has no provider preference, or explicitly asks for the next available appointment. Do not call this and book_with_provider in the same conversation.",
    parameters: {
      type: "object",
      properties: {
        patient_name: {
          type: "string",
          description: "Full name of the patient (first and last name)",
        },
        phone_number: {
          type: "string",
          description: "Patient's phone number as they provided it",
        },
        appointment_type: {
          type: "string",
          description: "One of: cleaning, checkup, filling, whitening, extraction, implant",
        },
        appointment_date: {
          type: "string",
          description:
            "The date the patient asked for, or their general preference (e.g. 'as soon as possible', 'sometime next week') if they gave no specific date.",
        },
        appointment_time: {
          type: "string",
          description:
            "The time the patient asked for, or 'any' if they have no time preference.",
        },
        preferred_window: {
          type: "string",
          description:
            "Optional. Any looser constraint the patient mentioned, in their own words — e.g. 'mornings only', 'after 5pm', 'not Fridays'. Omit if they gave none.",
        },
        language: {
          type: "string",
          enum: ["en", "tr", "ar"],
          description:
            "The language this call was conducted in. Downstream reminder and recall messages are sent in this language.",
        },
      },
      required: [
        "patient_name",
        "phone_number",
        "appointment_type",
        "appointment_date",
        "appointment_time",
        "language",
      ],
    },
  },
};

// ---------------------------------------------------------------------------
// Builder
// ---------------------------------------------------------------------------

export interface MultiProviderOptions {
  /** Defaults to PROVIDER_LIST. Pass the client's real roster in production. */
  providers?: NovaProvider[];
}

/**
 * Wraps a base assistant (the output of `buildNovaAssistant(language)`) with
 * provider routing.
 *
 * Takes the base DTO as an argument rather than importing `buildNovaAssistant`
 * so that this folder stays free of imports from `src/` — the website and the
 * product logic are versioned independently, and this module is meant to be
 * liftable into a client repo as-is.
 *
 *   import { buildNovaAssistant } from "@/lib/vapi/novaConfig";
 *   import { withMultiProviderRouting } from "../../nova-system/vapi/multi-provider-routing";
 *
 *   const assistant = withMultiProviderRouting(buildNovaAssistant("en"), "en");
 *
 * The base assistant's `save_booking` tool is REPLACED, not supplemented.
 * Leaving it in place gives the model three booking tools and it will sometimes
 * pick the one that drops the provider on the floor.
 */
export function withMultiProviderRouting(
  base: CreateAssistantDTO,
  language: NovaLanguage,
  options: MultiProviderOptions = {},
): CreateAssistantDTO {
  const providers = options.providers ?? PROVIDER_LIST;

  const model = base.model as {
    messages?: Array<{ role: string; content: string }>;
    tools?: unknown[];
  };

  const baseSystem = model?.messages?.[0]?.content ?? "";

  // Roster before routing question: the question refers to "the provider list
  // above", mirroring how GROUNDING_RULES follows SYSTEM_PROMPT in novaConfig.
  const systemContent =
    baseSystem + buildProviderRoster(language, providers) + ROUTING_QUESTION[language];

  const routingTools = [buildBookWithProviderTool(providers), bookNextAvailableTool];

  // Cast through `unknown`: the base model is a union of every provider's model
  // shape, and TS cannot see that spreading it preserves the discriminants.
  return {
    ...base,
    model: {
      ...(base.model as object),
      messages: [{ role: "system", content: systemContent }],
      tools: routingTools,
    },
  } as unknown as CreateAssistantDTO;
}

/**
 * Server-side helper for the booking webhook. Resolves the `provider_id` the
 * model returned into a real calendar ID.
 *
 * Returns null for `book_next_available` (no single calendar) and for an
 * unknown id — callers should treat null as "do the cross-calendar search"
 * and "reject", respectively, so check which tool fired before calling this.
 */
export function resolveCalendarId(
  providerId: string,
  providers: NovaProvider[] = PROVIDER_LIST,
  calendarMap: Record<string, string> = CALENDAR_ID_MAP,
): string | null {
  const provider = providers.find((p) => p.id === providerId && p.bookable);
  if (!provider) return null;
  return calendarMap[provider.calendarId] ?? null;
}

/** Every calendar the next-available search should scan. */
export function bookableCalendarIds(
  providers: NovaProvider[] = PROVIDER_LIST,
  calendarMap: Record<string, string> = CALENDAR_ID_MAP,
): string[] {
  return providers
    .filter((p) => p.bookable)
    .map((p) => calendarMap[p.calendarId])
    .filter((id): id is string => Boolean(id));
}
