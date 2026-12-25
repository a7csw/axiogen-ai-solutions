/**
 * Nova v1 business configuration.
 *
 * Everything that differs between one business and the next lives in a
 * `BusinessConfig`: name, greeting, facts, catalogue (listings or services),
 * booking event types, transfer and summary settings. A new client or vertical
 * is a new config file in `nova/businesses/`, not new code.
 *
 * Secrets never live here. Where a config needs a secret or a personal value
 * (an API key, a phone number, an email address), it names the environment
 * variable that holds it (`*Env` fields) and the server reads it at runtime.
 *
 * This folder is imported by the Vercel functions in `api/` and by tooling in
 * `eval/` and `scripts/`. Imports use `.js` specifiers so they run as Node ESM
 * after Vercel compiles them.
 */

export type Lang = "en" | "tr" | "ar";
export const LANGS: readonly Lang[] = ["en", "tr", "ar"] as const;

export type Localized<T = string> = Record<Lang, T>;

/** Where a call comes from. Web calls cannot be transferred to a phone. */
export type Channel = "web" | "phone";

export type Vertical = "realestate" | "hotel" | "clinic";

export interface Listing {
  /** Short reference read out to callers, e.g. "LS-104". */
  ref: string;
  title: Localized;
  district: string;
  neighbourhood: string;
  type: "apartment" | "residence" | "villa" | "penthouse" | "duplex";
  /** Turkish room notation: "2+1" = two bedrooms + one living room. */
  rooms: string;
  grossM2: number;
  netM2: number;
  floor: string;
  status: "available" | "reserved" | "sold";
  /** "ready" or a delivery date for off-plan projects. */
  completion: Localized;
  priceUSD: number;
  priceTRY: number;
  /** Payment terms the agency offers on this listing, or null for cash only. */
  paymentPlan: Localized | null;
  features: Localized<string[]>;
}

export interface MeetingType {
  /** The value the model passes as `meeting_type`. */
  key: "viewing" | "video_call";
  label: Localized;
  lengthMinutes: number;
  /** Cal.com event type slug (event type is hidden on the public profile). */
  calcomSlug: string;
}

export interface QualificationField {
  key: string;
  label: string;
}

export interface BusinessConfig {
  id: string;
  vertical: Vertical;
  /** Fictional demo businesses are labelled as such everywhere. */
  fictional: boolean;
  /**
   * `legacy-novadent` keeps the business on the original, unchanged builder in
   * `src/lib/vapi/novaConfig.ts`. Nova v1 code never builds an assistant for it.
   */
  engine: "v1" | "legacy-novadent";
  name: Localized;
  timezone: string;
  /** How the time zone is said to callers, e.g. "Istanbul time (GMT+3)". */
  timezoneSpoken: Localized;
  languages: Lang[];
  defaultLanguage: Lang;
  /** Order of the languages in the greeter's opening line. */
  greetingOrder: Lang[];
  /** Facts Nova may state (address, hours, office languages...). Complete list. */
  facts: Localized<string[]>;
  listings?: Listing[];
  /** Hotel and service skeletons use free-form FAQ facts for now. */
  faqs?: Localized<{ q: string; a: string }[]>;
  /**
   * Payment methods the business has published (for example "bank transfer
   * in USD, EUR or TRY"). Nova states them only if present; without them it
   * says an agent will confirm. Never bank details: those stay with a person.
   */
  acceptedPaymentMethods?: Localized;
  meetingTypes: MeetingType[];
  qualification: QualificationField[];
  transfer: {
    enabled: boolean;
    /** Env var holding the E.164 number to transfer to. Never the number itself. */
    numberEnv: string;
    /** Spoken right before the transfer, in the call's language. */
    message: Localized;
    /** Spoken when the transfer fails; Nova then takes an urgent callback. */
    fallbackMessage: Localized;
  };
  summary: {
    /** Env var holding the recipient address. */
    emailToEnv: string;
  };
  /**
   * Vertical-specific rules for the model, appended to the shared rules.
   * Written in English for every language: the model reads English rules
   * reliably, and the per-language LANGUAGE LOCK decides the reply language.
   */
  instructions: string[];
}
