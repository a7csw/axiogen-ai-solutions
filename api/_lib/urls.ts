/**
 * The absolute webhook URL that Vapi calls for tools, transfers and the
 * end-of-call report.
 *
 * - Production: the request's own origin (axiogenai.com is not protected).
 * - Preview: Vercel Deployment Protection blocks outside callers, so the URL
 *   carries Vercel's "Protection Bypass for Automation" secret as a query
 *   parameter (Vercel's documented option for webhook senders). The squad that
 *   contains it is only served to someone who could already open the preview.
 * - Local dev: NOVA_PUBLIC_BASE_URL points Vapi at a deployed preview, because
 *   Vapi cannot reach localhost.
 */
export function webhookUrl(req: Request, businessId: string): string {
  const base = process.env.NOVA_PUBLIC_BASE_URL || new URL(req.url).origin;
  const url = new URL("/api/vapi/webhook", base);
  url.searchParams.set("business", businessId);
  const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  if (bypass && url.hostname.endsWith(".vercel.app")) {
    url.searchParams.set("x-vercel-protection-bypass", bypass);
  }
  return url.toString();
}
