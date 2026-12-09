# Recall (Recare) Sequence

Finds patients whose last visit crossed the 6-month mark today, and runs a
three-touch campaign until they respond.

```
Daily cron (weekdays, business hours)
  └─ query patients crossing the threshold TODAY
     └─ for each patient (one at a time):
        ├─ touch 1  ──► log ──► wait ~7 days
        │                       └─ responded/booked/opted out? ──► stop
        ├─ touch 2  ──► log ──► wait ~14 days
        │                       └─ responded/booked/opted out? ──► stop
        └─ touch 3 (final) ──► log complete
```

Recall is the highest-revenue automation in this folder and the one most likely
to get a client's WhatsApp number banned. Read the guardrails section.

## Import

n8n → **Workflows** → **Import from File** → `recall-sequence.json`. Imports
inactive. **Do not activate before the query has been reviewed against the
client's real schema** (see below).

## What you must fill in per client

### The patient database — the part that always needs hand-work

The template ships a **Postgres** node with a query written against generic column
names. Very few dental practices run a plain Postgres you can query. Realistically:

| Client's system | What to do |
| --- | --- |
| Custom app on Postgres/MySQL | Fill in the column tokens, keep the node |
| Cal.com / Cliniko / similar with an API | Replace the node with an HTTP Request; keep all four guards |
| Dentrix, OpenDental, Eaglesoft | Replace with their API or a nightly export into a staging table you *can* query |
| Spreadsheets | Google Sheets node against a sheet the practice maintains; expect the phone column to be dirty |

Tokens in the query:

| Token | Example |
| --- | --- |
| `PATIENT_TABLE` | `patients` |
| `APPOINTMENT_TABLE` | `appointments` |
| `RECALL_LOG_TABLE` | `recall_log` |
| `COL_PATIENT_ID` | `id` |
| `COL_PATIENT_NAME` | `full_name` |
| `COL_PHONE` | `phone_e164` |
| `COL_LANGUAGE` | `preferred_language` |
| `COL_LAST_VISIT` | `last_visit_date` |
| `COL_LAST_PROVIDER` | `last_provider_id` |
| `COL_OPTED_OUT` | `marketing_opt_out` |
| `RECALL_DUE_AFTER_MONTHS` | `6` |
| `RECALL_COOLDOWN_MONTHS` | `4` |
| `RECALL_DAILY_CAP` | `40` |
| `PATIENT_DB_CREDENTIAL_ID` / `_NAME` | n8n Postgres credential |

### Timing

| Token | Example | Notes |
| --- | --- | --- |
| `RECALL_CRON` | `0 10 * * 1-5` | Weekdays 10:00. Never weekends or evenings |
| `RECALL_FOLLOWUP_1_AFTER_DAYS` | `7` | Shorter reads as nagging |
| `RECALL_FOLLOWUP_2_AFTER_DAYS` | `14` | |
| `CLINIC_TIMEZONE` | `Europe/Istanbul` | Set in workflow settings too |

### Messaging

| Token | Notes |
| --- | --- |
| `WHATSAPP_BUSINESS_NUMBER_ID` | Meta phone number ID |
| `WHATSAPP_CREDENTIAL_ID` / `_NAME` | Header Auth with the bearer token |
| `TEMPLATE_NAME_RECALL_1` | 3 vars: name, clinic, months since visit. + URL button carrying `patient_id` |
| `TEMPLATE_NAME_RECALL_2` | 2 vars: name, clinic. + URL button |
| `TEMPLATE_NAME_RECALL_3` | 3 vars: name, clinic, clinic phone. **No button** |
| `CLINIC_NAME`, `CLINIC_PHONE_NUMBER` | |

Recall templates are **marketing** category in Meta's classification, not utility.
They cost more per send, they are rejected more often, and in some markets they
require the recipient to have opted in. Budget extra time for approval.

### State API

| Token | Contract |
| --- | --- |
| `RECALL_LOG_URL` | `POST { patient_id, touch, channel, at }` → writes to `RECALL_LOG_TABLE` |
| `RECALL_RESPONSE_URL` | `GET {url}{patient_id}` → `{ responded, booked, opted_out }`, all booleans |
| `RECALL_API_CREDENTIAL_ID` / `_NAME` | Header Auth for both |

`RECALL_RESPONSE_URL` must count **any** inbound signal as a response — a WhatsApp
reply, a new booking, an inbound call matched to the number, a walk-in. A patient
who phoned the clinic the day after touch 1 and booked must never receive touch 2.
If the client has no way to detect inbound calls, say so explicitly at onboarding
rather than letting the sequence chase people who already booked.

## Guardrails — do not remove these

The SQL in `Query Due Patients` carries four guards. Each exists because of a
specific failure:

1. **Two-sided date window.** `last_visit` between "exactly N months ago" and "N
   months ago minus one day" — patients crossing the threshold *today*. A one-sided
   `<= 6 months ago` would, on first run, message every dormant patient in the
   database at once. That is how a number gets reported and banned on day one.
2. **`opted_out IS NOT TRUE`.** Legally required in most markets Nova targets
   (KVKK in Turkey, GDPR in the EU, PDPL in Saudi Arabia). Never make this optional.
3. **Cooldown against the recall log.** A patient inside a running campaign, or one
   that finished recently, must not be enrolled again.
4. **No future confirmed appointment.** Never recall someone already booked.

Plus:

- **`RECALL_DAILY_CAP`.** Caps enrollments per day. Keeps a schema mistake from
  becoming a mass-send, and keeps volume under Meta's tier limits. Start at 40 even
  for large practices; raise it after a week of clean sends.
- **Batch size 1** in the split node, so one bad phone number doesn't abort the run.

## First run on a real client

Do this in order, every time:

1. Run the query **read-only in a DB client first**. Look at the row count. If it's
   more than ~50, the date window is wrong for that schema — stop and fix it.
2. Point `RECALL_LOG_URL` and `RECALL_RESPONSE_URL` at staging.
3. Replace the patient phone column with your own number in a test copy of the
   table and run the full sequence with day-delays set to minutes.
4. Go live with `RECALL_DAILY_CAP` at 5 for the first three days. Read the replies.
5. Raise the cap once the practice confirms the messages are landing well.

## What this workflow deliberately does not do

- **No SMS fallback.** Unlike the reminder workflow. A reminder is time-critical and
  worth a second channel; a recall is not, and doubling the channels doubles the
  annoyance for someone who is simply not interested.
- **No reply handling.** Inbound "stop"/"iptal"/"إلغاء" must be handled by a separate
  inbound workflow that sets `opted_out`. **Build that before activating this one** —
  running recall with no opt-out path is the single fastest way to get a client's
  number banned.
- **No per-provider targeting.** `last_provider` is selected but unused; wire it into
  the message if the practice wants "book with Dr. X again".
