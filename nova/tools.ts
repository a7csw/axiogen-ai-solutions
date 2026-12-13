import type {
  CreateEndCallToolDTO,
  CreateFunctionToolDTO,
  CreateTransferCallToolDTO,
  OpenAIFunctionParameters,
} from "@vapi-ai/web/dist/api";
import type { BusinessConfig, Channel, Lang, Localized } from "./types.js";

/**
 * Tool definitions for Nova v1 members. Function tools run on our server
 * (api/vapi/webhook.ts); `transferCall` and `endCall` are Vapi built-ins.
 *
 * The same definitions are used by the text test harness (eval/), so the
 * harness tests exactly the tools the caller's model sees.
 */

export interface ToolServer {
  url: string;
}

/** OpenAI-style function definition: the part the model sees. */
export interface FunctionDef {
  name: string;
  description: string;
  parameters: OpenAIFunctionParameters;
}

const FILLER: Record<string, Localized> = {
  check_availability: {
    en: "One moment, let me check the calendar.",
    tr: "Bir saniye, takvime bakıyorum.",
    ar: "لحظة، خليني أشوف المواعيد.",
  },
  book_meeting: {
    en: "Okay, booking that for you now.",
    tr: "Tamam, hemen kaydediyorum.",
    ar: "تمام، أحجز لك الحين.",
  },
  find_booking: {
    en: "Let me look that up.",
    tr: "Hemen bakıyorum.",
    ar: "خليني أدوّر على الحجز.",
  },
  change_booking: {
    en: "One moment.",
    tr: "Bir saniye.",
    ar: "لحظة من فضلك.",
  },
  request_callback: {
    en: "Let me note that for the team.",
    tr: "Bunu ekibe not ediyorum.",
    ar: "خليني أسجل هذا للفريق.",
  },
};

const FAILED: Localized = {
  en: "Sorry, I couldn't reach our system just now.",
  tr: "Kusura bakmayın, şu an sisteme ulaşamadım.",
  ar: "آسفة، ما قدرت أوصل للنظام الحين.",
};

export function functionDefs(biz: BusinessConfig): FunctionDef[] {
  const meetingKeys = biz.meetingTypes.map((m) => m.key);
  const defs: FunctionDef[] = [];
  if (meetingKeys.length) {
    defs.push(
      {
        name: "check_availability",
        description:
          "Get free meeting times from the agency calendar, only when the caller wants to book or move a viewing or video call. It does NOT tell you whether a property is still for sale: listing status (available, reserved, sold) is in LISTINGS. Returns free start times in the agency's local time zone.",
        parameters: {
          type: "object",
          properties: {
            meeting_type: { type: "string", enum: meetingKeys, description: "viewing = in person at the property; video_call = online with an agent" },
            date_from: { type: "string", description: "First day to search, YYYY-MM-DD, in the agency's time zone" },
            date_to: { type: "string", description: "Last day to search, YYYY-MM-DD. Optional; defaults to date_from + 2 days" },
            part_of_day: { type: "string", enum: ["any", "morning", "afternoon", "evening"], description: "Optional preference" },
          },
          required: ["meeting_type", "date_from"],
        },
      },
      {
        name: "book_meeting",
        description:
          "Book a meeting in the agency calendar. Only call after check_availability returned the time and the caller confirmed it, and after you have the caller's name and a phone or WhatsApp number that you read back.",
        parameters: {
          type: "object",
          properties: {
            meeting_type: { type: "string", enum: meetingKeys },
            start: { type: "string", description: "The exact 'start' value returned by check_availability" },
            caller_name: { type: "string", description: "Caller's full name" },
            caller_phone: { type: "string", description: "Caller's phone or WhatsApp number with country code if given" },
            listing_refs: { type: "array", items: { type: "string" }, description: "Listing references discussed, e.g. LS-104" },
            notes: { type: "string", description: "One short line for the agent: what the caller wants" },
          },
          required: ["meeting_type", "start", "caller_name", "caller_phone"],
        },
      },
      {
        name: "find_booking",
        description: "Find the caller's upcoming meetings by the phone number they booked with.",
        parameters: {
          type: "object",
          properties: { caller_phone: { type: "string" } },
          required: ["caller_phone"],
        },
      },
      {
        name: "change_booking",
        description:
          "Cancel or reschedule a booking found with find_booking. For reschedule, new_start must be a 'start' value returned by check_availability.",
        parameters: {
          type: "object",
          properties: {
            booking_id: { type: "string", description: "The id returned by find_booking" },
            action: { type: "string", enum: ["cancel", "reschedule"] },
            new_start: { type: "string" },
            reason: { type: "string" },
          },
          required: ["booking_id", "action"],
        },
      },
    );
  }
  defs.push({
    name: "request_callback",
    description:
      "Ask a human agent to call the caller back. Use when the caller wants a person and live transfer is unavailable or failed, when you don't know an answer and the caller wants follow-up, or for citizenship/residency questions.",
    parameters: {
      type: "object",
      properties: {
        caller_name: { type: "string" },
        caller_phone: { type: "string" },
        reason: { type: "string", description: "One short line: what the agent should call about" },
        urgent: { type: "boolean", description: "true for hot leads, upset callers, failed transfers and callers who asked for a person" },
      },
      required: ["caller_phone", "reason", "urgent"],
    },
  });
  return defs;
}

/** Vapi tool objects for one member. */
export type MemberTool = CreateFunctionToolDTO | CreateTransferCallToolDTO | CreateEndCallToolDTO;

export function vapiTools(
  biz: BusinessConfig,
  lang: Lang,
  channel: Channel,
  server: ToolServer,
): MemberTool[] {
  const tools: MemberTool[] = functionDefs(biz).map((fn): CreateFunctionToolDTO => ({
    type: "function",
    function: fn,
    server: { url: server.url, timeoutSeconds: 15 },
    messages: [
      ...(FILLER[fn.name]
        ? [{ type: "request-start" as const, content: FILLER[fn.name][lang], blocking: false }]
        : []),
      { type: "request-failed" as const, content: FAILED[lang] },
    ],
  }));
  if (channel === "phone" && biz.transfer.enabled) {
    // No destinations: Vapi sends `transfer-destination-request` to our server,
    // which answers with the number from the environment. The number never
    // appears in a prompt, in the browser or in the repository.
    tools.push({
      type: "transferCall",
      messages: [
        {
          type: "request-start",
          content: biz.transfer.message[lang],
          blocking: true,
        },
      ],
    });
  }
  tools.push({ type: "endCall" });
  return tools;
}
