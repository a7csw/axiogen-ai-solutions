import { getBusiness } from "../../nova/businesses/index.js";
import { buildSquad } from "../../nova/squad.js";
import { webhookUrl } from "../_lib/urls.js";

/**
 * GET /api/nova/squad?business=realestate-demo
 * Returns the web-channel squad for a Nova v1 business. The demo page passes
 * it to vapi.start(). Built per request so today's date is current.
 */
export default {
  async fetch(req: Request): Promise<Response> {
    if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });
    const biz = getBusiness(new URL(req.url).searchParams.get("business"));
    if (!biz || biz.engine !== "v1" || !biz.meetingTypes.length) {
      return Response.json({ error: "unknown business" }, { status: 404 });
    }
    const squad = buildSquad(biz, { channel: "web", serverUrl: webhookUrl(req, biz.id) });
    return Response.json(squad, { headers: { "Cache-Control": "no-store" } });
  },
};
