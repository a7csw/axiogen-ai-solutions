import type { BusinessConfig } from "../types.js";

/**
 * The original NovaDent clinic demo. `engine: "legacy-novadent"` means this
 * business keeps running on `src/lib/vapi/novaConfig.ts` and
 * `src/hooks/useNovaCall.ts`, unchanged, at /demo/novadent. Nova v1 never
 * builds an assistant for it; this entry only registers the business so the
 * list of businesses is complete. Clinic facts stay in novaConfig.ts.
 */
export const novadent: BusinessConfig = {
  id: "novadent",
  vertical: "clinic",
  fictional: true,
  engine: "legacy-novadent",
  name: { en: "NovaDent Clinic", tr: "NovaDent Kliniği", ar: "عيادة نوفادنت" },
  timezone: "Europe/Istanbul",
  timezoneSpoken: { en: "", tr: "", ar: "" },
  languages: ["en", "tr", "ar"],
  defaultLanguage: "en",
  greetingOrder: ["en", "tr", "ar"],
  facts: { en: [], tr: [], ar: [] },
  meetingTypes: [],
  qualification: [],
  transfer: {
    enabled: false,
    numberEnv: "",
    message: { en: "", tr: "", ar: "" },
    fallbackMessage: { en: "", tr: "", ar: "" },
  },
  summary: { emailToEnv: "" },
  instructions: [],
};
