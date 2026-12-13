import { getBusiness } from "../../nova/businesses/index.js";
import { buildSquad } from "../../nova/squad.js";
import type { BusinessConfig, Lang } from "../../nova/types.js";
import { TOOL_HANDLERS } from "../_lib/tools.js";
import { authorize, hasWebhookSecret } from "../_lib/vapi.js";
import { webhookUrl } from "../_lib/urls.js";
import { buildSummary } from "../_lib/summary.js";
import { sendEmail } from "../_lib/email.js";

/**
 * POST /api/vapi/webhook?business=<id>
 * One endpoint for everything Vapi sends a Nova v1 call:
 *  - assistant-request (phone numbers): returns the phone-channel squad
 *  - tool-calls: runs our function tools (Cal.com, callbacks)
 *  - transfer-destination-request: returns the transfer number from env
 *  - end-of-call-report: emails the summary to the agency
 *
 * Logs carry only the message type, call id and outcome: never names, phone
 * numbers, transcripts or secrets.
 */

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (v && typeof v === "object" ? (v as Json) : {});

function langOf(message: Json, biz: BusinessConfig): Lang {
  const name = String(obj(message.assistant).name ?? "");
  const m = name.match(/^Nova-(EN|TR|AR)$/);
  return m ? (m[1].toLowerCase() as Lang) : biz.defaultLanguage;
}

function log(event: string, data: Json) {
  console.log(JSON.stringify({ at: "vapi-webhook", event, ...data }));
}

async function onToolCalls(message: Json, biz: BusinessConfig, callId: string): Promise<Response> {
  const lang = langOf(message, biz);
  const list = (message.toolCallList as Json[] | undefined) ?? [];
  const results = await Promise.all(
    list.map(async (tc) => {
      const fn = obj(tc.function);
      const name = String(fn.name ?? tc.name ?? "");
      const raw = fn.arguments ?? tc.arguments ?? {};
      let args: Json = {};
      try {
        args = typeof raw === "string" ? obj(JSON.parse(raw)) : obj(raw);
      } catch {
        args = {};
      }
      const handler = TOOL_HANDLERS[name];
      const toolCallId = String(tc.id ?? "");
      if (!handler) return { toolCallId, error: `Unknown tool ${name}` };
      try {
        const result = await handler({ biz, lang, callId }, args);
        log("tool", { callId, tool: name, ok: true });
        return { toolCallId, result };
      } catch (e) {
        log("tool", { callId, tool: name, ok: false, error: e instanceof Error ? e.message.slice(0, 120) : "error" });
        return { toolCallId, result: JSON.stringify({ error: "The system could not complete this. Offer a callback from an agent." }) };
      }
    }),
  );
  return Response.json({ results });
}

function onTransferRequest(message: Json, biz: BusinessConfig, callId: string): Response {
  const lang = langOf(message, biz);
  const number = biz.transfer.enabled ? process.env[biz.transfer.numberEnv] : undefined;
  if (!number) {
    log("transfer", { callId, ok: false, reason: "no number configured" });
    return Response.json({ error: "No transfer number is configured." });
  }
  log("transfer", { callId, ok: true });
  return Response.json({
    destination: {
      type: "number",
      number,
      message: biz.transfer.message[lang],
      transferPlan: {
        mode: "blind-transfer",
        // Spoken if nobody answers; the call stays with Nova, who then takes
        // an urgent callback request (see the prompt's LIVE TRANSFER rules).
        fallbackPlan: { message: biz.transfer.fallbackMessage[lang], endCallEnabled: false },
      },
    },
  });
}

async function onEndOfCall(message: Json, biz: BusinessConfig, callId: string): Promise<Response> {
  const to = process.env[biz.summary.emailToEnv];
  if (!to) {
    log("summary", { callId, sent: false, reason: "no recipient configured" });
    return Response.json({ ok: true });
  }
  const { subject, text, urgent } = buildSummary(biz, message);
  try {
    await sendEmail(to, subject, text);
    log("summary", { callId, sent: true, urgent });
  } catch (e) {
    log("summary", { callId, sent: false, error: e instanceof Error ? e.message.slice(0, 120) : "error" });
  }
  return Response.json({ ok: true });
}

export default {
  async fetch(req: Request): Promise<Response> {
    if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
    const biz = getBusiness(new URL(req.url).searchParams.get("business"));
    if (!biz || biz.engine !== "v1") return Response.json({ error: "unknown business" }, { status: 404 });

    let body: Json;
    try {
      body = obj(await req.json());
    } catch {
      return Response.json({ error: "bad json" }, { status: 400 });
    }
    const message = obj(body.message);
    const type = String(message.type ?? "");
    const callId = String(obj(message.call).id ?? "");

    if (type === "assistant-request") {
      // Phone numbers only; the number's server URL must carry the secret.
      if (!hasWebhookSecret(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
      log("assistant-request", { callId });
      return Response.json({ squad: buildSquad(biz, { channel: "phone", serverUrl: webhookUrl(req, biz.id) }) });
    }

    if (!(await authorize(req, callId, biz.id))) {
      log("rejected", { type, callId });
      return Response.json({ error: "unauthorized" }, { status: 401 });
    }

    switch (type) {
      case "tool-calls":
        return onToolCalls(message, biz, callId);
      case "transfer-destination-request":
        return onTransferRequest(message, biz, callId);
      case "end-of-call-report":
        return onEndOfCall(message, biz, callId);
      default:
        return Response.json({ ok: true });
    }
  },
};
