import type { Lang } from "../../nova/types.js";

const LOCALE: Record<Lang, string> = { en: "en-GB", tr: "tr-TR", ar: "ar" };

/** "+03:00" for a time zone at a given instant. */
export function offsetFor(timeZone: string, at: Date): string {
  const part = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" })
    .formatToParts(at)
    .find((p) => p.type === "timeZoneName")?.value;
  const m = part?.match(/GMT([+-]\d{2}):?(\d{2})?/);
  if (!m) return "+00:00";
  return `${m[1]}:${m[2] ?? "00"}`;
}

/** YYYY-MM-DD of an instant in a time zone. */
export function localDate(timeZone: string, at: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
}

/** Local hour (0–23) of an instant in a time zone. */
export function localHour(timeZone: string, at: Date): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", hour12: false }).format(at)) % 24;
}

/** Instant of local midnight at the start of `day` (YYYY-MM-DD) in a time zone. */
export function startOfLocalDay(timeZone: string, day: string): Date {
  const guess = new Date(`${day}T00:00:00Z`);
  return new Date(`${day}T00:00:00${offsetFor(timeZone, guess)}`);
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** How a time is read to the caller, e.g. "Tuesday 15 December, 10:00". */
export function spokenTime(timeZone: string, at: Date, lang: Lang): string {
  return new Intl.DateTimeFormat(LOCALE[lang], {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(at);
}

export const isDay = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
