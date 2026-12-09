# nova-system

Reusable, client-agnostic automation logic for Nova's extended system.

Nova started as a single-clinic voice receptionist demo. This folder is where the
parts that are *not* specific to any one clinic live: multi-provider call routing,
appointment reminder sequences, recall (recare) campaigns, and the daily provider
digest sent to the practice owner.

## This is not the website

`src/` (the sibling folder) is the **axiogen-ai-solutions marketing site** — React,
Vite, Tailwind, the case studies, the `/demo/novadent` demo page. That code exists to
*show* Nova to prospects.

`nova-system/` is **Nova's product logic** — what actually runs for a paying client.
Nothing in here is imported by the website, and nothing in here renders a UI. It is
deliberately outside `tsconfig.app.json`'s `include: ["src"]`, so it never affects the
site build or bundle.

## These are templates, not deployments

Every file here is a **template**: generic logic with placeholder variables that get
filled in per client during onboarding. Nothing here is wired to a live account.

The placeholders you fill in per client:

| Placeholder | What it is | Where it's used |
| --- | --- | --- |
| `CLIENT_PHONE_NUMBER` | The practice's inbound/outbound number | Vapi, reminders, digest |
| `WHATSAPP_BUSINESS_NUMBER_ID` | WhatsApp Business API sender ID | reminders, recall, digest |
| `CALENDAR_ID_MAP` | Provider name → calendar ID | Vapi routing, digest |
| `PROVIDER_LIST` | The practice's providers and specialties | Vapi routing, digest |
| `PATIENT_DB` | Connection to the patient record source | recall |
| `OWNER_CONTACT` | Who receives the morning digest | digest |
| `MESSAGE_TEMPLATES` | Approved message copy, per language | reminders, recall, digest |

**All of them are collected in one place:** [`templates/client-config.example.json`](templates/client-config.example.json).
Onboarding a client means copying that file to `clients/<slug>.json`, filling it in, and
feeding it to the workflows — not editing each workflow by hand.

## Layout

```
nova-system/
├── README.md                       ← you are here
├── vapi/
│   └── multi-provider-routing.ts   ← extends buildNovaAssistant() with provider routing
├── n8n-workflows/
│   ├── reminders/                  ← 24h + 2h appointment reminders
│   ├── recall/                     ← 6-month recare campaign, 3 touches
│   └── provider-digest/            ← morning summary to the practice owner
└── templates/
    └── client-config.example.json  ← every placeholder, one file
```

Each `n8n-workflows/*` folder has its own README covering what that workflow does,
which config keys it reads, and what has to be set up by hand in the n8n UI.

## Language support

Nova runs in English, Turkish, and Arabic (see `src/lib/vapi/novaConfig.ts`). Every
outbound message template in these workflows is keyed by the same `en | tr | ar`
language codes, and the patient's language is carried on the booking record so the
follow-up reaches them in the language they called in.

## Conventions

- Placeholder values are written in `SCREAMING_SNAKE_CASE` and wrapped in `{{ }}` in
  JSON, e.g. `{{ CALENDAR_ID_MAP.dr_yilmaz }}`.
- Anything that must be filled in per client is marked with a
  `// PLACEHOLDER — fill in per client` comment (TypeScript) or a `_placeholder` /
  `_note` sibling key (JSON).
- Example values are prefixed `EXAMPLE_` or otherwise obviously fake. No real client
  credentials, phone numbers, or calendar IDs belong in this folder, ever.
