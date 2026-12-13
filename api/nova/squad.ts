import { getBusiness } from "../../nova/businesses/index.js";
import { buildSquad } from "../../nova/squad.js";
import type { Lang } from "../../nova/types.js";
import { webhookUrl } from "../_lib/urls.js";

/**
 * GET /api/nova/squad?business=realestate-demo[&lang=en|tr|ar]
 * Returns the web-channel squad for a Nova v1 business. The demo page passes
 * it to vapi.start(). Built per request so today's date is current.
 * With `lang`, the squad is a single member in that language (no greeter):
 * the fallback when the caller picks a language, and the way to measure each
 * language's reply delay on its own.
 */
export default {
  async fetch(req: Request): Promise<Response> {
    if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });
    const params = new URL(req.url).searchParams;
    const biz = getBusiness(params.get("business"));
    if (!biz || biz.engine !== "v1" || !biz.meetingTypes.length) {
      return Response.json({ error: "unknown business" }, { status: 404 });
    }
    const lang = params.get("lang") as Lang | null;
    if (lang && !biz.languages.includes(lang)) {
      return Response.json({ error: "unsupported language" }, { status: 400 });
    }
    const scoped = lang ? { ...biz, languages: [lang], defaultLanguage: lang } : biz;
    const squad = buildSquad(scoped, { channel: "web", serverUrl: webhookUrl(req, biz.id) });
    return Response.json(squad, { headers: { "Cache-Control": "no-store" } });
  },
};
