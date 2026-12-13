import { timingSafeEqual } from "node:crypto";

/**
 * Who is allowed to call our webhook.
 *
 * 1. Phone calls: the Vapi phone number's server URL carries a Vapi credential
 *    (Bearer VAPI_WEBHOOK_SECRET, set up in the Vapi dashboard).
 * 2. Web calls: the squad is built for the browser, so it cannot hold a
 *    secret, and Vapi does not attach org credentials to server URLs supplied
 *    at call time (orgs created after 2026-09-23). Instead we look the call up
 *    in Vapi with our private key: it must exist in our org, be recent, and be
 *    a Nova v1 call for this business.
 */

const VAPI_API = "https://api.vapi.ai";
const MAX_CALL_AGE_MS = 3 * 60 * 60_000;

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function hasWebhookSecret(req: Request): boolean {
  const secret = process.env.VAPI_WEBHOOK_SECRET;
  if (!secret) return false;
  const auth = req.headers.get("authorization") ?? "";
  const header = req.headers.get("x-vapi-secret") ?? "";
  return safeEqual(auth, `Bearer ${secret}`) || safeEqual(header, secret);
}

const verified = new Map<string, number>();

export async function fetchCall(callId: string): Promise<Record<string, unknown> | null> {
  const key = process.env.VAPI_PRIVATE_KEY;
  if (!key || !/^[\w-]{8,80}$/.test(callId)) return null;
  const res = await fetch(`${VAPI_API}/call/${callId}`, {
    headers: { Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(5_000),
  });
  if (!res.ok) return null;
  return (await res.json()) as Record<string, unknown>;
}

export async function isOurCall(callId: string | undefined, businessId: string): Promise<boolean> {
  if (!callId) return false;
  const seen = verified.get(callId);
  if (seen && Date.now() - seen < MAX_CALL_AGE_MS) return true;
  const call = await fetchCall(callId);
  if (!call) return false;
  const created = Date.parse(String(call.createdAt ?? ""));
  if (!Number.isFinite(created) || Date.now() - created > MAX_CALL_AGE_MS) return false;
  const config = JSON.stringify([call.squad, call.assistant, call.assistantOverrides]);
  if (!config.includes(`"novaBusiness":"${businessId}"`)) return false;
  verified.set(callId, Date.now());
  return true;
}

export async function authorize(req: Request, callId: string | undefined, businessId: string): Promise<boolean> {
  if (hasWebhookSecret(req)) return true;
  return isOurCall(callId, businessId);
}
