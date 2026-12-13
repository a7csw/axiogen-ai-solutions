/**
 * Compile-time check that the squad builder produces what the Vapi SDK
 * accepts. Not imported at runtime.
 */
import type { CreateSquadDTO } from "@vapi-ai/web/dist/api";
import { buildSquad } from "./squad.js";
import { realestateDemo } from "./businesses/realestate-demo.js";

export const _webSquad: CreateSquadDTO = buildSquad(realestateDemo, {
  channel: "web",
  serverUrl: "https://example.invalid/api/vapi/webhook",
});
