/**
 * Minimal Cal.com API v2 client (cloud, personal account).
 * Docs: https://cal.com/docs/api-reference/v2 — v1 was shut down on 2026-04-08.
 * Each endpoint has its own `cal-api-version` header value.
 *
 * Reads CALCOM_API_KEY and CALCOM_USERNAME from the environment. Never logs
 * the key, attendee details or booking contents.
 */

const BASE = "https://api.cal.com/v2";

export const CAL_API_VERSION = {
  eventTypes: "2026-06-12",
  slots: "2024-09-04",
  bookings: "2026-02-25",
  listBookings: "2026-05-01",
} as const;

export class CalcomError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message);
  }
}

function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new CalcomError(`${name} is not set`, 500, "config");
  return v;
}

async function call<T>(
  path: string,
  version: string,
  init: { method?: string; body?: unknown; query?: Record<string, string | undefined> } = {},
): Promise<T> {
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(init.query ?? {})) if (v !== undefined) url.searchParams.set(k, v);
  const res = await fetch(url, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${env("CALCOM_API_KEY")}`,
      "cal-api-version": version,
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    signal: AbortSignal.timeout(10_000),
  });
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    // keep null
  }
  if (!res.ok) {
    const err = (json as { error?: { code?: string; message?: string } } | null)?.error;
    throw new CalcomError(err?.message ?? `Cal.com ${res.status}`, res.status, err?.code);
  }
  return json as T;
}

// ---------------------------------------------------------------- event types

export interface EventTypeSummary {
  id: number;
  slug: string;
  title: string;
  lengthInMinutes: number;
  hidden: boolean;
}

export async function listOwnEventTypes(): Promise<EventTypeSummary[]> {
  const res = await call<{ data: EventTypeSummary[] }>("/event-types", CAL_API_VERSION.eventTypes);
  return (res.data ?? []).map(({ id, slug, title, lengthInMinutes, hidden }) => ({
    id,
    slug,
    title,
    lengthInMinutes,
    hidden,
  }));
}

export async function createEventType(body: Record<string, unknown>): Promise<EventTypeSummary> {
  const res = await call<{ data: EventTypeSummary }>("/event-types", CAL_API_VERSION.eventTypes, {
    method: "POST",
    body,
  });
  return res.data;
}

let eventTypeCache: { at: number; list: EventTypeSummary[] } | null = null;

export async function eventTypeIdForSlug(slug: string): Promise<number | null> {
  if (!eventTypeCache || Date.now() - eventTypeCache.at > 10 * 60_000) {
    eventTypeCache = { at: Date.now(), list: await listOwnEventTypes() };
  }
  return eventTypeCache.list.find((e) => e.slug === slug)?.id ?? null;
}

// ---------------------------------------------------------------------- slots

/** Returns free slot start times (ISO with offset), in the given time zone. */
export async function getSlots(opts: {
  eventTypeSlug: string;
  start: string;
  end: string;
  timeZone: string;
}): Promise<string[]> {
  const res = await call<{ data: Record<string, unknown[]> }>("/slots", CAL_API_VERSION.slots, {
    query: {
      eventTypeSlug: opts.eventTypeSlug,
      username: env("CALCOM_USERNAME"),
      start: opts.start,
      end: opts.end,
      timeZone: opts.timeZone,
    },
  });
  // The docs' schema and examples disagree on the slot shape: accept
  // { start }, { time } or a bare string.
  const out: string[] = [];
  for (const day of Object.values(res.data ?? {})) {
    for (const s of day ?? []) {
      if (typeof s === "string") out.push(s);
      else if (s && typeof s === "object") {
        const v = (s as { start?: string; time?: string }).start ?? (s as { time?: string }).time;
        if (v) out.push(v);
      }
    }
  }
  return out.sort();
}

// ------------------------------------------------------------------- bookings

export interface BookingResult {
  uid: string;
  start: string;
  status: string;
}

export async function createBooking(opts: {
  eventTypeSlug: string;
  start: string;
  attendeeName: string;
  attendeeEmail: string;
  timeZone: string;
  language: string;
  metadata: Record<string, string>;
}): Promise<BookingResult> {
  const res = await call<{ data: BookingResult }>("/bookings", CAL_API_VERSION.bookings, {
    method: "POST",
    body: {
      start: new Date(opts.start).toISOString(),
      eventTypeSlug: opts.eventTypeSlug,
      username: env("CALCOM_USERNAME"),
      attendee: {
        name: opts.attendeeName,
        email: opts.attendeeEmail,
        timeZone: opts.timeZone,
        language: opts.language,
      },
      metadata: opts.metadata,
    },
  });
  return res.data;
}

export interface BookingListItem {
  uid: string;
  start: string;
  status: string;
  eventTypeId?: number;
  metadata?: Record<string, string>;
}

export async function listUpcomingBookings(eventTypeIds: number[]): Promise<BookingListItem[]> {
  const res = await call<{ data: BookingListItem[] }>("/bookings", CAL_API_VERSION.listBookings, {
    query: {
      eventTypeIds: eventTypeIds.join(","),
      status: "upcoming",
      limit: "100",
    },
  });
  return res.data ?? [];
}

export async function rescheduleBooking(uid: string, start: string, reason?: string): Promise<BookingResult> {
  const res = await call<{ data: BookingResult }>(`/bookings/${encodeURIComponent(uid)}/reschedule`, CAL_API_VERSION.bookings, {
    method: "POST",
    body: { start: new Date(start).toISOString(), ...(reason ? { reschedulingReason: reason } : {}) },
  });
  return res.data;
}

export async function cancelBooking(uid: string, reason?: string): Promise<void> {
  await call(`/bookings/${encodeURIComponent(uid)}/cancel`, CAL_API_VERSION.bookings, {
    method: "POST",
    body: reason ? { cancellationReason: reason } : {},
  });
}
