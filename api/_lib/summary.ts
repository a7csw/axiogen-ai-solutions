import type { BusinessConfig } from "../../nova/types.js";
import { LEAD_OUTPUT_NAME, scoreLead, type Lead } from "../../nova/lead.js";

/**
 * Turns Vapi's end-of-call report into the agency's summary email, and pulls
 * out the timing numbers we measure (reply delay, delay after language
 * detection). Pure functions: nothing is stored.
 */

type Json = Record<string, unknown>;
type Msg = {
  role?: string;
  message?: string;
  time?: number;
  endTime?: number;
  name?: string;
  result?: string;
  toolCalls?: { id?: string; function?: { name?: string; arguments?: string | Json } }[];
};

const obj = (v: unknown): Json => (v && typeof v === "object" ? (v as Json) : {});
const parseArgs = (a: unknown): Json => {
  if (typeof a === "string") {
    try {
      return obj(JSON.parse(a));
    } catch {
      return {};
    }
  }
  return obj(a);
};

export interface ToolEvent {
  name: string;
  args: Json;
  result: Json;
}

export function toolEvents(messages: Msg[]): ToolEvent[] {
  const resultList = messages.filter((m) => m.role === "tool_call_result").map((m) => ({ name: m.name, result: parseArgs(m.result) }));
  const events: ToolEvent[] = [];
  for (const m of messages) {
    if (m.role !== "tool_calls") continue;
    for (const tc of m.toolCalls ?? []) {
      const name = tc.function?.name ?? "";
      const idx = resultList.findIndex((r) => r.name === name);
      const result = idx >= 0 ? resultList.splice(idx, 1)[0].result : {};
      events.push({ name, args: parseArgs(tc.function?.arguments), result });
    }
  }
  return events;
}

export function findLead(artifact: Json): Lead {
  const outputs = obj(artifact.structuredOutputs);
  for (const v of Object.values(outputs)) {
    const o = obj(v);
    if (o.name === LEAD_OUTPUT_NAME) return obj(o.result) as Lead;
  }
  return {};
}

export interface CallMetrics {
  /** Caller stops speaking → first word of Nova's first answer (includes language detection and handoff). */
  firstReplyDelayMs: number | null;
  /** Vapi's own per-turn averages. */
  turnLatencyAvgMs: number | null;
  modelLatencyAvgMs: number | null;
  voiceLatencyAvgMs: number | null;
  transcriberLatencyAvgMs: number | null;
  endpointingLatencyAvgMs: number | null;
  turns: number;
}

export function callMetrics(artifact: Json): CallMetrics {
  const messages = (artifact.messages as Msg[] | undefined) ?? [];
  const firstUser = messages.find((m) => m.role === "user");
  const firstUserIdx = firstUser ? messages.indexOf(firstUser) : -1;
  const reply = firstUserIdx >= 0 ? messages.slice(firstUserIdx + 1).find((m) => m.role === "bot") : undefined;
  const pm = obj(artifact.performanceMetrics);
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v) : null);
  return {
    firstReplyDelayMs:
      firstUser?.endTime && reply?.time ? Math.max(0, Math.round(reply.time - firstUser.endTime)) : null,
    turnLatencyAvgMs: num(pm.turnLatencyAverage),
    modelLatencyAvgMs: num(pm.modelLatencyAverage),
    voiceLatencyAvgMs: num(pm.voiceLatencyAverage),
    transcriberLatencyAvgMs: num(pm.transcriberLatencyAverage),
    endpointingLatencyAvgMs: num(pm.endpointingLatencyAverage),
    turns: Array.isArray(pm.turnLatencies) ? pm.turnLatencies.length : 0,
  };
}

const LANG_NAME: Record<string, string> = { en: "English", tr: "Turkish", ar: "Arabic" };

export function buildSummary(biz: BusinessConfig, report: Json): { subject: string; text: string; urgent: boolean } {
  const artifact = obj(report.artifact);
  const call = obj(report.call);
  const messages = (artifact.messages as Msg[] | undefined) ?? [];
  const events = toolEvents(messages);
  const lead = findLead(artifact);
  const booking = events.find((e) => e.name === "book_meeting" && e.result.booked === true);
  const changes = events.filter((e) => e.name === "change_booking" && e.result.ok === true);
  const callbacks = events.filter((e) => e.name === "request_callback");
  const endedReason = String(report.endedReason ?? "");
  const transferTried = /forward|transfer/i.test(endedReason) || events.some((e) => e.name === "transferCall");
  const transferFailed = /forwarding\.(operator-busy|no-answer)|transfer-failed/i.test(endedReason);
  const urgent = callbacks.some((c) => c.args.urgent === true) || transferFailed;
  const { score, adjusted } = scoreLead(lead, Boolean(booking));
  const metrics = callMetrics(artifact);

  const name = String(lead.caller_name || booking?.args.caller_name || callbacks[0]?.args.caller_name || "Unknown caller");
  const phone = String(lead.caller_phone || booking?.args.caller_phone || callbacks[0]?.args.caller_phone || "");
  const callerId = String(obj(report.customer).number ?? obj(call.customer).number ?? "");
  const started = String(report.startedAt ?? call.startedAt ?? "");
  const ended = String(report.endedAt ?? call.endedAt ?? "");
  const seconds = started && ended ? Math.round((Date.parse(ended) - Date.parse(started)) / 1000) : null;

  const line = (label: string, v: unknown) =>
    v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length) ? null : `- ${label}: ${Array.isArray(v) ? v.join(", ") : v}`;
  const budget =
    lead.budget_max || lead.budget_min
      ? `${lead.budget_min ? lead.budget_min.toLocaleString("en-US") : "?"} to ${lead.budget_max ? lead.budget_max.toLocaleString("en-US") : "?"} ${lead.budget_currency ?? ""}`.trim()
      : "";

  const parts: (string | null)[] = [
    `Nova call summary for ${biz.name.en}${biz.fictional ? " (fictional demo business)" : ""}`,
    "",
    urgent ? "URGENT: the caller is waiting for a callback." : null,
    `Lead score: ${score.toUpperCase()}${adjusted ? " (adjusted by rule)" : ""}${lead.lead_score_reason ? `. ${lead.lead_score_reason}` : ""}`,
    "",
    "Caller",
    line("Name", name),
    line("Phone / WhatsApp (as given)", phone),
    line("Caller ID", callerId),
    line("Language", LANG_NAME[String(lead.language)] ?? lead.language),
    "",
    "Qualification",
    line("Budget", budget),
    line("Districts", lead.districts),
    line("Property", [lead.property_type, lead.rooms].filter(Boolean).join(" ")),
    line("Purpose", lead.purpose),
    line("Citizenship or residency interest", lead.citizenship_or_residency_interest ? "yes (an agent should explain the current rules)" : ""),
    line("Payment", lead.payment),
    line("Timeline", lead.timeline),
    line("Listings discussed", lead.listing_refs),
    "",
    "Booking",
    booking
      ? `- ${String(booking.result.meeting ?? booking.args.meeting_type)}: ${String(booking.result.say ?? booking.args.start)} (Cal.com booking ${String(booking.result.booking_id ?? "")})`
      : "- No meeting booked",
    ...changes.map((c) => `- Booking ${String(c.args.booking_id)}: ${c.result.cancelled ? "cancelled" : `moved to ${String(c.result.say ?? c.args.new_start)}`}`),
    ...(callbacks.length
      ? ["", "Callback requests", ...callbacks.map((c) => `- ${c.args.urgent === true ? "URGENT " : ""}${String(c.args.reason ?? "")} (${String(c.args.caller_phone ?? "")})`)]
      : []),
    transferTried ? `\nTransfer: ${transferFailed ? "attempted, not answered" : "attempted"} (${endedReason})` : null,
    "",
    "Call",
    line("Started", started),
    line("Length", seconds !== null ? `${seconds} s` : ""),
    line("Ended because", endedReason),
    line("Vapi summary", obj(report.analysis).summary),
    line(
      "Transcript",
      call.id ? `https://dashboard.vapi.ai/calls/${String(call.id)} (Vapi login needed; Vapi keeps it for its retention period, 14 days on the current plan)` : "",
    ),
    "",
    "Timing",
    line("First reply after the caller spoke (includes language detection)", metrics.firstReplyDelayMs !== null ? `${metrics.firstReplyDelayMs} ms` : ""),
    line(
      "Average reply delay",
      metrics.turnLatencyAvgMs !== null
        ? `${metrics.turnLatencyAvgMs} ms (model ${metrics.modelLatencyAvgMs ?? "?"}, voice ${metrics.voiceLatencyAvgMs ?? "?"}, speech-to-text ${metrics.transcriberLatencyAvgMs ?? "?"}, end-of-speech wait ${metrics.endpointingLatencyAvgMs ?? "?"} ms)`
        : "",
    ),
    "",
    "Privacy: Nova does not record audio. Axiogen's server stores nothing from this call; this email is the only copy it sends. Delete it according to your retention policy.",
  ];
  const text = parts.filter((p) => p !== null).join("\n").replace(/\n{3,}/g, "\n\n");
  const subject = `${urgent ? "URGENT " : ""}Nova: ${score.toUpperCase()} lead, ${name}${booking ? `, ${String(booking.result.meeting ?? "meeting")} booked` : ""}`;
  return { subject, text, urgent };
}
