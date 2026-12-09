# Reminder Sequence

Two-touch appointment reminder: one 24 hours before, one 2 hours before.

```
New booking (Vapi webhook)
  └─ ack immediately
     └─ compute reminder times
        ├─ appointment >24h away? ──► wait until T−24h
        │                              └─ re-check status ──► cancelled? stop
        │                                 └─ WhatsApp reminder + reschedule link
        │                                    └─ failed? ──► SMS fallback
        └─ appointment <24h away? ─────────────────────────┐
                                                            ▼
                                                  wait until T−2h
                                                     └─ re-check status ──► cancelled? stop
                                                        └─ WhatsApp final reminder
                                                           └─ log complete
```

## Import

n8n → **Workflows** → **Import from File** → `reminder-sequence.json`. It imports
inactive (`"active": false`). Do not activate before the fill-in below is done.

## What you must fill in per client

Everything below is a `{{ TOKEN }}` in the JSON. Values come from
[`../../templates/client-config.example.json`](../../templates/client-config.example.json).

### Identity and timing

| Token | Example | Notes |
| --- | --- | --- |
| `CLINIC_NAME` | `NovaDent Clinic` | Appears in message body |
| `CLINIC_ADDRESS` | `123 Health Street, Şişli` | Only in the 2h message |
| `CLINIC_TIMEZONE` | `Europe/Istanbul` | Set in **workflow settings too**, not only the token — n8n formats all dates against it |
| `REMINDER_FIRST_OFFSET_HOURS` | `24` | Some practices want 48 |
| `REMINDER_FINAL_OFFSET_HOURS` | `2` | Under ~1h the message arrives after they've left home; not useful |
| `RESCHEDULE_BASE_URL` | `https://clinic.example.com/r/` | `booking_id` is appended |

### WhatsApp

| Token | Notes |
| --- | --- |
| `WHATSAPP_BUSINESS_NUMBER_ID` | The **phone number ID** from Meta Business Manager — a numeric string, *not* the phone number itself |
| `WHATSAPP_CREDENTIAL_ID` / `_NAME` | An n8n **Header Auth** credential holding `Authorization: Bearer <permanent access token>` |
| `TEMPLATE_NAME_REMINDER_24H` | Name of the approved template in Meta |
| `TEMPLATE_NAME_REMINDER_2H` | Name of the approved template in Meta |

### SMS fallback

| Token | Notes |
| --- | --- |
| `SMS_SENDER_ID` | Registered alphanumeric sender or number |
| `SMS_CREDENTIAL_ID` / `_NAME` | Twilio credential in the template; replace the node entirely if the client uses Netgsm, İletimerkezi, or Unifonic |
| `SMS_TEXT_REMINDER_24H_{EN,TR,AR}` | Full message text per language. SMS needs no pre-approval, so the copy lives inline here |

### Booking state API

| Token | Notes |
| --- | --- |
| `BOOKING_STATUS_URL` | `GET {url}{booking_id}` must return `{ "status": "confirmed" \| "cancelled" \| "rescheduled" }` |
| `BOOKING_EVENT_LOG_URL` | `POST` sink for completion events. Point at a no-op if the client has nowhere to log |
| `BOOKING_API_CREDENTIAL_ID` / `_NAME` | Header Auth credential for both of the above |

### n8n internals

| Token | Notes |
| --- | --- |
| `REMINDER_WEBHOOK_PATH` / `_ID` | Path segment for the inbound webhook. **Give each client a distinct, unguessable path** — this endpoint creates scheduled outbound messages |
| `WAIT_24H_WEBHOOK_ID` / `WAIT_2H_WEBHOOK_ID` | n8n regenerates these on import; leave as-is |
| `ERROR_WORKFLOW_ID` | Workflow that gets called on failure. Clear the setting if the client has none |

## The WhatsApp template gotcha

This is the thing that breaks most first deployments, so read it before you build.

A business-initiated WhatsApp message sent outside the 24-hour customer service
window **must** use a template pre-approved by Meta. That means:

1. **The message copy does not live in this JSON.** It lives in Meta Business
   Manager. What the JSON sends is a template *name* plus positional variables.
2. **Approval takes hours to days**, and templates get rejected for sounding
   promotional. Submit them on day one of onboarding, not the day before launch.
3. **One template per language.** A template approved with `language: en` cannot
   be sent with `language: tr`. Three languages = three submissions per template,
   six total for this workflow.
4. **Variable order is positional and load-bearing.** The `components[].parameters`
   array in the JSON maps to `{{1}}`, `{{2}}`, `{{3}}`… in the approved body, in
   order. Reordering the approved template silently sends the patient's name where
   the time should be.

The 24h template body needs four variables in this order:

```
Hi {{1}}, this is a reminder of your appointment at {{2}} tomorrow at {{3}} with {{4}}.
```

plus a **URL button** with one variable — the workflow passes `booking_id` into it,
so configure the button URL in Meta as `https://clinic.example.com/r/{{1}}`.

The 2h template body needs three:

```
Hi {{1}}, your appointment is at {{3}} today. We're at {{3}}. See you soon!
```

(That is: name, time, address.)

## What this workflow deliberately does not do

- **It does not read the calendar.** It trusts `appointment_start_iso` from the
  booking payload. If the practice moves an appointment directly in their calendar
  without going through the booking API, the status re-check will not catch it.
  Practices that edit calendars by hand need a calendar-watch trigger added.
- **It does not handle replies.** A patient answering "can't make it" on WhatsApp
  goes nowhere. Inbound handling is a separate workflow.
- **It does not deduplicate.** Two bookings for the same patient on the same day
  produce two reminder sequences.

## Testing before go-live

Set `REMINDER_FIRST_OFFSET_HOURS` and `REMINDER_FINAL_OFFSET_HOURS` to small
fractional values (`0.05` ≈ 3 minutes) and fire the webhook manually with a booking
20 minutes out. The whole sequence then runs in under five minutes against your own
number. Reset both to real values before activating.

**Self-hosted n8n needs a persistent database (Postgres) for this workflow.** The
Wait nodes offload to n8n's scheduler and resume hours later; on the default SQLite
setup a container restart drops every pending reminder silently.
