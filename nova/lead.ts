/**
 * Post-call lead record. Vapi fills it from the transcript after the call
 * (artifactPlan.structuredOutputs); the server turns it into the summary email
 * and double-checks the score with fixed rules (see scoreLead).
 */

export const LEAD_OUTPUT_NAME = "nova_lead";

export const LEAD_SCHEMA = {
  type: "object" as const,
  properties: {
    caller_name: { type: "string" as const, description: "Caller's name, or empty if not given" },
    caller_phone: { type: "string" as const, description: "Phone or WhatsApp number as given, or empty" },
    language: { type: "string" as const, enum: ["en", "tr", "ar"], description: "Language the call was held in" },
    budget_min: { type: "number" as const, description: "Lower end of budget, 0 if unknown" },
    budget_max: { type: "number" as const, description: "Upper end of budget, 0 if unknown" },
    budget_currency: { type: "string" as const, enum: ["USD", "TRY", "EUR", "other", "unknown"] },
    districts: { type: "array" as const, items: { type: "string" as const }, description: "Preferred districts" },
    property_type: { type: "string" as const, description: "e.g. apartment, villa; empty if unknown" },
    rooms: { type: "string" as const, description: "e.g. 2+1; empty if unknown" },
    purpose: { type: "string" as const, enum: ["live", "invest", "citizenship_interest", "unknown"] },
    citizenship_or_residency_interest: { type: "boolean" as const },
    payment: { type: "string" as const, enum: ["cash", "instalments", "unknown"] },
    timeline: { type: "string" as const, description: "When they want to buy, in their words; empty if unknown" },
    listing_refs: { type: "array" as const, items: { type: "string" as const }, description: "Listing references discussed" },
    wants_human: { type: "boolean" as const, description: "Caller asked for a person" },
    upset: { type: "boolean" as const, description: "Caller was upset or frustrated" },
    lead_score: { type: "string" as const, enum: ["hot", "warm", "cold"] },
    lead_score_reason: { type: "string" as const, description: "One sentence" },
  },
  required: ["language", "purpose", "payment", "wants_human", "upset", "lead_score", "lead_score_reason"],
};

export const LEAD_SCORE_RULES =
  "hot = ready to act soon (wants to reserve, offer or pay; or budget known AND timeline within 3 months AND a booking was made); warm = genuine buyer with some of budget, area, timeline or a booking; cold = browsing, out of scope, wrong number or no buying intent.";

export const LEAD_OUTPUT = {
  type: "ai" as const,
  name: LEAD_OUTPUT_NAME,
  description: `Qualification of a property buyer from the call transcript. Leave unknown fields empty. Lead score: ${LEAD_SCORE_RULES}`,
  schema: LEAD_SCHEMA,
};

export type LeadScore = "hot" | "warm" | "cold";

export interface Lead {
  caller_name?: string;
  caller_phone?: string;
  language?: string;
  budget_min?: number;
  budget_max?: number;
  budget_currency?: string;
  districts?: string[];
  property_type?: string;
  rooms?: string;
  purpose?: string;
  citizenship_or_residency_interest?: boolean;
  payment?: string;
  timeline?: string;
  listing_refs?: string[];
  wants_human?: boolean;
  upset?: boolean;
  lead_score?: LeadScore;
  lead_score_reason?: string;
}

/**
 * Rule-based check on the model's score. The model's score stands unless the
 * facts contradict it: a booking or a request for a person never scores
 * "cold", and a missing score is computed from the facts.
 */
export function scoreLead(lead: Lead, booked: boolean): { score: LeadScore; adjusted: boolean } {
  const known = [lead.budget_max, lead.districts?.length, lead.timeline, lead.rooms].filter(Boolean).length;
  let fallback: LeadScore = "cold";
  if (booked || lead.wants_human || known >= 2) fallback = "warm";
  const model = lead.lead_score;
  if (!model) return { score: fallback, adjusted: true };
  if (model === "cold" && fallback === "warm") return { score: "warm", adjusted: true };
  return { score: model, adjusted: false };
}
