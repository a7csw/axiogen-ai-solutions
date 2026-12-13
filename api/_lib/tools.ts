import type { BusinessConfig, Lang, MeetingType } from "../../nova/types.js";
import {
  CalcomError,
  cancelBooking,
  createBooking,
  eventTypeIdForSlug,
  getSlots,
  listUpcomingBookings,
  rescheduleBooking,
} from "./calcom.js";
import { addDays, isDay, localDate, localHour, spokenTime, startOfLocalDay } from "./time.js";

/**
 * Server side of Nova's function tools. Each handler returns the string the
 * model reads as the tool result. Results are short JSON so the model can pass
 * exact values (slot starts, booking ids) back in later calls.
 */

export interface ToolContext {
  biz: BusinessConfig;
  lang: Lang;
  callId: string;
  now?: Date;
}

type Args = Record<string, unknown>;

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const digits = (v: string) => v.replace(/\D/g, "");
const samePhone = (a: string, b: string) => {
  const x = digits(a);
  const y = digits(b);
  return x.length >= 7 && y.length >= 7 && x.slice(-9) === y.slice(-9);
};

function meetingType(biz: BusinessConfig, key: unknown): MeetingType | null {
  return biz.meetingTypes.find((m) => m.key === key) ?? null;
}

const MAX_RANGE_DAYS = 7;
const MIN_LEAD_MINUTES = 120;
const MAX_SLOTS = 6;

export async function checkAvailability(ctx: ToolContext, args: Args): Promise<string> {
  const { biz, lang } = ctx;
  const now = ctx.now ?? new Date();
  const mt = meetingType(biz, args.meeting_type);
  if (!mt) return JSON.stringify({ error: "unknown meeting_type", allowed: biz.meetingTypes.map((m) => m.key) });

  const today = localDate(biz.timezone, now);
  let from = isDay(args.date_from) ? args.date_from : today;
  if (from < today) from = today;
  let to = isDay(args.date_to) ? args.date_to : addDays(from, 2);
  if (to < from) to = from;
  if (to > addDays(from, MAX_RANGE_DAYS - 1)) to = addDays(from, MAX_RANGE_DAYS - 1);

  const starts = await getSlots({
    eventTypeSlug: mt.calcomSlug,
    start: startOfLocalDay(biz.timezone, from).toISOString(),
    end: startOfLocalDay(biz.timezone, addDays(to, 1)).toISOString(),
    timeZone: biz.timezone,
  });

  const part = str(args.part_of_day) || "any";
  const earliest = now.getTime() + MIN_LEAD_MINUTES * 60_000;
  const filtered = starts.filter((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime()) || d.getTime() < earliest) return false;
    const h = localHour(biz.timezone, d);
    if (part === "morning") return h < 12;
    if (part === "afternoon") return h >= 12 && h < 17;
    if (part === "evening") return h >= 17;
    return true;
  });

  // Spread the offer across days: at most two times per day.
  const perDay = new Map<string, number>();
  const picked: string[] = [];
  for (const s of filtered) {
    const day = localDate(biz.timezone, new Date(s));
    const n = perDay.get(day) ?? 0;
    if (n >= 2) continue;
    perDay.set(day, n + 1);
    picked.push(s);
    if (picked.length >= MAX_SLOTS) break;
  }

  if (!picked.length) {
    return JSON.stringify({
      slots: [],
      searched: { from, to, part_of_day: part },
      note: "No free times in this range. Offer to check other dates.",
    });
  }
  return JSON.stringify({
    meeting_type: mt.key,
    time_zone: biz.timezoneSpoken.en,
    slots: picked.map((s) => ({ start: s, say: spokenTime(biz.timezone, new Date(s), lang) })),
  });
}

export async function bookMeeting(ctx: ToolContext, args: Args): Promise<string> {
  const { biz, lang } = ctx;
  const mt = meetingType(biz, args.meeting_type);
  const start = str(args.start);
  const name = str(args.caller_name);
  const phone = str(args.caller_phone);
  if (!mt) return JSON.stringify({ booked: false, reason: "unknown meeting_type" });
  if (!start || Number.isNaN(new Date(start).getTime())) {
    return JSON.stringify({ booked: false, reason: "start must be a value returned by check_availability" });
  }
  if (!name || digits(phone).length < 7) {
    return JSON.stringify({ booked: false, reason: "caller_name and caller_phone are required" });
  }
  const inbox = process.env[biz.summary.emailToEnv];
  if (!inbox) return JSON.stringify({ booked: false, reason: "booking is not configured" });

  const refs = Array.isArray(args.listing_refs) ? args.listing_refs.map(String).slice(0, 5) : [];
  try {
    const b = await createBooking({
      eventTypeSlug: mt.calcomSlug,
      start,
      attendeeName: name.slice(0, 100),
      // Decision 5: the agency inbox is the attendee email; the caller's
      // phone goes in the booking details.
      attendeeEmail: inbox,
      timeZone: biz.timezone,
      language: lang,
      metadata: {
        caller_phone: phone.slice(0, 40),
        listing_refs: refs.join(", "),
        language: lang,
        source: "nova",
        call_id: ctx.callId.slice(0, 64),
        notes: str(args.notes).slice(0, 480),
      },
    });
    return JSON.stringify({
      booked: true,
      booking_id: b.uid,
      meeting: mt.label[lang],
      say: `${spokenTime(biz.timezone, new Date(b.start ?? start), lang)} (${biz.timezoneSpoken[lang]})`,
    });
  } catch (e) {
    if (e instanceof CalcomError && (e.status === 409 || e.status === 400)) {
      return JSON.stringify({ booked: false, reason: "that time is no longer free; call check_availability again" });
    }
    throw e;
  }
}

async function ourEventTypeIds(biz: BusinessConfig): Promise<Map<number, MeetingType>> {
  const map = new Map<number, MeetingType>();
  for (const mt of biz.meetingTypes) {
    const id = await eventTypeIdForSlug(mt.calcomSlug);
    if (id) map.set(id, mt);
  }
  return map;
}

export async function findBooking(ctx: ToolContext, args: Args): Promise<string> {
  const { biz, lang } = ctx;
  const phone = str(args.caller_phone);
  if (digits(phone).length < 7) return JSON.stringify({ bookings: [], reason: "need the phone number used for the booking" });
  const types = await ourEventTypeIds(biz);
  if (!types.size) return JSON.stringify({ bookings: [], reason: "booking is not configured" });
  const list = await listUpcomingBookings([...types.keys()]);
  const mine = list
    .filter((b) => b.metadata?.source === "nova" && samePhone(b.metadata?.caller_phone ?? "", phone))
    .slice(0, 3)
    .map((b) => ({
      booking_id: b.uid,
      meeting: b.eventTypeId && types.get(b.eventTypeId) ? types.get(b.eventTypeId)!.label[lang] : "",
      say: `${spokenTime(biz.timezone, new Date(b.start), lang)} (${biz.timezoneSpoken[lang]})`,
    }));
  return JSON.stringify({ bookings: mine });
}

export async function changeBooking(ctx: ToolContext, args: Args): Promise<string> {
  const { biz, lang } = ctx;
  const id = str(args.booking_id);
  const action = str(args.action);
  if (!id) return JSON.stringify({ ok: false, reason: "booking_id from find_booking is required" });
  if (action === "cancel") {
    await cancelBooking(id, str(args.reason) || "Cancelled by caller via Nova");
    return JSON.stringify({ ok: true, cancelled: true });
  }
  if (action === "reschedule") {
    const start = str(args.new_start);
    if (!start || Number.isNaN(new Date(start).getTime())) {
      return JSON.stringify({ ok: false, reason: "new_start must be a value returned by check_availability" });
    }
    try {
      const b = await rescheduleBooking(id, start, str(args.reason) || undefined);
      return JSON.stringify({
        ok: true,
        rescheduled: true,
        booking_id: b.uid,
        say: `${spokenTime(biz.timezone, new Date(b.start ?? start), lang)} (${biz.timezoneSpoken[lang]})`,
      });
    } catch (e) {
      if (e instanceof CalcomError && (e.status === 409 || e.status === 400)) {
        return JSON.stringify({ ok: false, reason: "that time is no longer free; call check_availability again" });
      }
      throw e;
    }
  }
  return JSON.stringify({ ok: false, reason: "action must be cancel or reschedule" });
}

/** Nothing is stored: the callback request reaches the agency in the summary email. */
export async function requestCallback(_ctx: ToolContext, args: Args): Promise<string> {
  if (digits(str(args.caller_phone)).length < 7) {
    return JSON.stringify({ noted: false, reason: "ask for a phone number first" });
  }
  return JSON.stringify({ noted: true, urgent: args.urgent === true });
}

export const TOOL_HANDLERS: Record<string, (ctx: ToolContext, args: Args) => Promise<string>> = {
  check_availability: checkAvailability,
  book_meeting: bookMeeting,
  find_booking: findBooking,
  change_booking: changeBooking,
  request_callback: requestCallback,
};
