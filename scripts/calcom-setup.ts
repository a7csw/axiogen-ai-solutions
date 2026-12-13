/**
 * Creates Nova's two HIDDEN Cal.com event types, and nothing else.
 *
 *   npx tsx --env-file=.env.local scripts/calcom-setup.ts           # dry run (default)
 *   npx tsx --env-file=.env.local scripts/calcom-setup.ts --apply   # create missing ones
 *
 * Needs CALCOM_API_KEY (and CALCOM_USERNAME for the booking links shown).
 * Safety: it only ever CREATES the two event types below, and only if their
 * slug does not exist yet. It never edits or deletes anything, so the public
 * "30min" event type is untouched. It never prints the API key.
 */
import { createEventType, listOwnEventTypes } from "../api/_lib/calcom.js";
import { realestateDemo } from "../nova/businesses/realestate-demo.js";

const PROTECTED_SLUGS = new Set(["30min"]);

const wanted = realestateDemo.meetingTypes.map((m) => ({
  title: m.label.en,
  slug: m.calcomSlug,
  lengthInMinutes: m.lengthMinutes,
  hidden: true,
  description:
    m.key === "viewing"
      ? "In-person property viewing booked by Nova, the AI phone assistant (Lanternstone Properties demo). The agent confirms the property address with the caller before the viewing."
      : "Video call with an agent, booked by Nova, the AI phone assistant (Lanternstone Properties demo).",
  locations:
    m.key === "viewing"
      ? [{ type: "address", address: "At the property (the agent confirms the address)", public: true }]
      : [{ type: "integration", integration: "cal-video" }],
}));

async function main() {
  const apply = process.argv.includes("--apply");
  if (!process.env.CALCOM_API_KEY) {
    console.error("CALCOM_API_KEY is not set (add it to .env.local).");
    process.exit(1);
  }
  const existing = await listOwnEventTypes();
  console.log(`Your event types now (${existing.length}):`);
  for (const e of existing) console.log(`  - ${e.title} | slug ${e.slug} | ${e.lengthInMinutes} min | ${e.hidden ? "hidden" : "public"}`);

  for (const w of wanted) {
    if (PROTECTED_SLUGS.has(w.slug)) throw new Error(`refusing to touch ${w.slug}`);
    const found = existing.find((e) => e.slug === w.slug);
    if (found) {
      console.log(`\n"${w.title}" already exists (slug ${w.slug}, ${found.hidden ? "hidden" : "PUBLIC"}). Not changed.`);
      continue;
    }
    console.log(`\nWill create: "${w.title}" | slug ${w.slug} | ${w.lengthInMinutes} min | hidden | ${w.locations[0].type}`);
    if (!apply) continue;
    const created = await createEventType(w);
    console.log(`Created: "${created.title}" | slug ${created.slug} | ${created.hidden ? "hidden" : "PUBLIC (check!)"}`);
  }
  if (!apply) console.log("\nDry run only. Re-run with --apply to create the missing event types.");
}

main().catch((e) => {
  console.error(`Failed: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
});
