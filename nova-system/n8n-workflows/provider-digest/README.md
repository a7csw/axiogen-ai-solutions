# Daily Provider Digest

A morning message to the practice owner: everything booked today, across every
provider's calendar, with the idle gaps called out.

```
Cron (07:00, opening days)
  └─ build today's window in clinic timezone
     └─ for each provider ──► fetch that calendar's events for today
        └─ group by provider, count, find gaps ≥ threshold
           └─ any appointments (or send-on-empty enabled)?
              ├─ WhatsApp to owner (flattened, template-constrained)
              └─ Email to owner (full text)
```

Sample output:

```
NovaDent Clinic — Monday 8 September
11 appointments today

• Dr. Yılmaz: 5 appts, 09:00–15:30
   open: 11:00–12:15
• Dr. Demir: 4 appts, 09:30–16:00
• Dr. Kaya: 2 appts, 14:00–16:00
   open: 09:00–14:00
```

The gap lines are the point. A practice owner already knows they have patients
today; what they can act on before 9am is an empty two-hour window that a recall
patient could fill.

## Import

n8n → **Workflows** → **Import from File** → `daily-digest.json`. Imports inactive.

After import, open **Build Digest Text** and confirm the Code node's mode is set to
**Run Once for All Items**. The grouping logic reads every provider's events
together and produces one message; per-item mode would send one message per event.

## What you must fill in per client

### Providers and calendars

| Token | Notes |
| --- | --- |
| `PROVIDER_LIST_JSON` | A literal array injected into the Set node: `[{"id":"dr_yilmaz","display_name":"Dr. Yılmaz","calendar_id":"..."}, ...]` |
| `CALENDAR_CREDENTIAL_ID` / `_NAME` | Google Calendar OAuth2 credential |

**`PROVIDER_LIST_JSON` must stay in sync with `PROVIDER_LIST` in
[`../../vapi/multi-provider-routing.ts`](../../vapi/multi-provider-routing.ts).**
Generate both from the `providers[]` block of the client config. When they drift,
the symptom is a provider Nova happily books who never appears in the owner's
morning digest — which nobody notices until a patient shows up unexpected.

Unlike the other two workflows, the digest should include **non-bookable** providers
too (`bookable: false`): a visiting specialist Nova must not offer still occupies a
chair the owner needs to see.

### Schedule and formatting

| Token | Example | Notes |
| --- | --- | --- |
| `DIGEST_CRON` | `0 7 * * 1-6` | ~2h before first appointment. Match the practice's opening days — NovaDent is closed Sundays, hence `1-6` |
| `CLINIC_TIMEZONE` | `Europe/Istanbul` | Set in workflow settings too |
| `CLINIC_NAME` | `NovaDent Clinic` | |
| `GAP_THRESHOLD_MINUTES` | `45` | Below ~30 every lunch break gets flagged and the owner stops reading |
| `DIGEST_SEND_ON_EMPTY_DAYS` | `false` | `true` if the owner wants proof the system ran |

### Recipients

| Token | Notes |
| --- | --- |
| `OWNER_WHATSAPP_NUMBER` | E.164, e.g. `+905321234567` |
| `OWNER_EMAIL` | |
| `OWNER_LANGUAGE` | `en` \| `tr` \| `ar` — the owner's language, which is often not the patient-facing one |
| `WHATSAPP_BUSINESS_NUMBER_ID`, `WHATSAPP_CREDENTIAL_ID` / `_NAME` | Same as the other workflows |
| `TEMPLATE_NAME_DIGEST` | 3 vars: day label, total count, flattened provider lines |
| `EMAIL_CREDENTIAL_ID` / `_NAME` | Gmail OAuth2; swap the node for SMTP if not on Workspace |

For **multiple recipients** (owner plus office manager), add a Set node listing them
and a Split Out before the send nodes. The template ships single-recipient because
most practices start that way and the second recipient is usually requested in week
two, not at onboarding.

## Why both WhatsApp and email

Not redundancy — they carry different content.

WhatsApp templates cannot contain newlines in a variable, so the per-provider
breakdown gets flattened to `Dr. Yılmaz: 5 appts, 09:00–15:30 | Dr. Demir: ...` and
truncated at 900 characters. That is fine as a glance-at-it-in-bed summary and bad
as a working document.

The email carries the full multi-line text with the gap lines intact. Owners read
the WhatsApp; office managers work from the email.

If the client only wants one channel, disable the other node rather than deleting
it — `digest.channels` in the client config is the intended switch.

## Failure behavior

Both send nodes and the calendar fetch are set to **continue on error**:

- One provider's calendar failing (revoked OAuth, deleted calendar) still produces
  a digest for everyone else, with that provider showing as "no appointments".
- WhatsApp failing still sends the email, and vice versa.

That last one is a deliberate trade: a silently-wrong digest is worse than no
digest, and "no appointments" for a provider who actually has six is silently
wrong. Set `ERROR_WORKFLOW_ID` to something that actually alerts you, and check it —
this is the workflow where a quiet failure goes unnoticed longest, because a digest
that arrives looks like a digest that worked.

## What this workflow deliberately does not do

- **No no-show risk scoring.** "Which of today's patients is likely to no-show" needs
  attendance history the calendar doesn't carry.
- **No revenue figures.** Appointment type → price mapping lives in the PMS, not the
  calendar. Owners ask for this in week three; it needs the patient DB connection
  from the recall workflow.
- **No tomorrow-preview.** Some owners prefer an evening digest of the next day.
  That's a second copy of this workflow with a different cron and `startOf('day')`
  shifted by one — not a config flag.
