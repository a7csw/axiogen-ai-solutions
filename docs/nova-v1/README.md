# Nova v1

Nova v1 is the sellable version of the voice agent: one config per business, a language-routing squad (greeter plus an English, a Turkish and an Arabic member), real Cal.com bookings, a callback or live transfer to a person, and an email summary with a lead score after each call. The first business is the fictional real estate agency "Lanternstone Properties" (`realestate-demo`). The hotel config is a skeleton only. `/demo/novadent` still runs on its old code and is not part of v1.

Related: [voice test on a Vercel preview](preview-voice-test.md), [privacy and retention](privacy-and-retention.md), [launch blockers](launch-blockers.md), [later: phone number and WhatsApp](later.md).

## Where things are

| Path | What it is |
|---|---|
| `nova/types.ts` | `BusinessConfig`, listings, meeting types |
| `nova/businesses/` | One file per business. `realestate-listings.ts` holds the fictional listings |
| `nova/prompts.ts` | Member and greeter prompts: language lock, AI disclosure, grounding, booking and transfer rules |
| `nova/pipeline.ts` | Model, transcribers, voices, turn-taking settings |
| `nova/tools.ts` | Function tools (`check_availability`, `book_meeting`, `find_booking`, `change_booking`, `request_callback`), plus `transferCall` on the phone channel and `endCall` |
| `nova/lead.ts` | Lead fields and the hot/warm/cold score |
| `nova/squad.ts` | Builds the Vapi squad for a business and channel |
| `api/nova/squad.ts` | `GET /api/nova/squad?business=…[&lang=…]` returns the web squad |
| `api/vapi/webhook.ts` | Tool calls, transfer destination, end-of-call email, `assistant-request` for phone numbers |
| `api/_lib/` | Cal.com v2 client, time helpers, tool handlers, email, call verification |
| `src/pages/NovaEstateDemo.tsx` | `/demo/novaestate` |
| `scripts/calcom-setup.ts` | Creates the two hidden Cal.com event types (dry run by default) |
| `eval/` | Test sets (535 fictional lines, EN/TR/AR) and the text harness |

Typecheck everything with `npm run typecheck` (site and server).

## Decisions

| Decision | Choice | Why |
|---|---|---|
| Pipeline | Deepgram transcriber, OpenAI model, ElevenLabs Flash v2.5 voice, per language | Flash v2.5 is the only ElevenLabs model where the language can be pinned |
| Model | `gpt-6-luna`, reasoning effort none, fast tier; fallback `gpt-5.6-luna` | Tool calling in Chat Completions needs effort none |
| Language | A greeter routes on the caller's first sentence; each member is locked to one language | One language per call. Place names do not switch it |
| English transcriber fix | v1 sets Deepgram nova-3 `en` explicitly | NovaDent is unchanged |
| Recording | Off. The disclosure says the call "may be transcribed to improve service" | Less personal data to hold |
| Bookings | Two hidden Cal.com event types; attendee email is the agency inbox; the caller's phone goes in the booking details | Callers give a phone number, not an email |
| Transfer | Phone only, to `TRANSFER_TEST_NUMBER`; if it fails, an urgent callback request | Transfers do not work on web calls |
| Summary email | Gmail SMTP (Workspace app password) to `SUMMARY_EMAIL_TO` | No new paid service |
| Test harness | Gemini API free tier by default; OpenAI later with `--provider openai` | Zero budget. Gemini results are not production results |
| Payments | Never an IBAN, bank details, an amount to send now, or how or where to pay; never accepts a payment. A listing's published payment plan may be stated, with "according to the listing; an agent will confirm the details" | Fraud risk; the plan is public listing data |
| Transfers | Nova calls `transferCall` without announcing it; the tool says "connecting you to an agent" in the caller's language | The model sometimes announced a transfer without calling the tool |
| AI disclosure | In the greeting, in every language it is spoken in (fixed text in `buildGreeting`, not a prompt rule). A member says it only if its language is missing from the greeting | A prompt rule did not hold when the first reply was a tool call. The greeting is about 5 seconds longer |
| Listing questions | Answered from the listings first, with no tool call; the calendar is checked only when the caller asks to book or reschedule | The model checked times before answering "is it still available?" |
| Caller asks for a person | `transferCall` in that same reply, with no questions first (phone) | The model asked who they wanted instead of transferring |
| Greeter routing | A language the caller asks for ("English is easier for me") always wins. Otherwise, the language most of the caller's words are in; place names, people's names, home countries and borrowed fillers don't count | Mixed-language lines were routed by a few words |
| Payment methods | Stated only from `acceptedPaymentMethods` in the business config (optional). Without it, Nova never says a method is or isn't accepted: it says an agent will confirm and offers to connect them or have an agent send the details | No invented answers. The demo config has none |
| Hot leads | Transferred in the same reply (phone), with no questions or price first | Turkish hot leads asked a question or said "connecting you" without the tool |
| Istanbul | Named on `/demo/novaestate` only | The rest of the site stays region-neutral |
| Auto-detection claim | Not on the page until real test calls confirm routing works | Honesty rule |

## Environment variables

Add these to `.env.local` and to Vercel (Project, Settings, Environment Variables, scope Preview; Production only when you approve a release). Never commit them.

| Variable | Needed for | Value |
|---|---|---|
| `VITE_VAPI_PUBLIC_KEY` | Both demos (exists) | Vapi public key |
| `VAPI_PRIVATE_KEY` | Verifying that a webhook call is ours | Vapi dashboard, API Keys, private key |
| `VAPI_WEBHOOK_SECRET` | Phone numbers only (later) | Any long random string, e.g. from `openssl rand -hex 32` |
| `CALCOM_API_KEY` | Bookings | See below |
| `CALCOM_USERNAME` | Bookings | Your Cal.com username (the part after cal.com/) |
| `SUMMARY_EMAIL_TO` | Summary emails, booking attendee | hello@getaxiogenai.com |
| `SUMMARY_EMAIL_FROM` | Summary emails | The Workspace address that sends, e.g. `Nova <hello@getaxiogenai.com>` |
| `SMTP_HOST` | Summary emails | smtp.gmail.com |
| `SMTP_PORT` | Summary emails | 465 |
| `SMTP_USER` | Summary emails | The Workspace address |
| `SMTP_PASS` | Summary emails | App password (see below) |
| `TRANSFER_TEST_NUMBER` | Phone transfer test (later) | Your test number in +90… format |
| `GEMINI_API_KEY` | Text harness | See below |
| `NOVA_PUBLIC_BASE_URL` | Optional | A public URL (e.g. the preview) when running the demo locally, so Vapi can reach the tools |
| `VERCEL_AUTOMATION_BYPASS_SECRET` | Previews | Set by Vercel when you turn on the bypass (see below) |
| `OPENAI_API_KEY` | Harness on OpenAI (later, paid) | Not needed now |

### Cal.com API key
1. Go to app.cal.com, then Settings, Developer, API Keys.
2. Click "New", name it "Nova server", set expiry to 365 days, and create it.
3. Copy the key (shown once) into `CALCOM_API_KEY`. Put the renewal date in your calendar.

### Gmail app password (Google Workspace)
1. If you are the Workspace admin: admin.google.com, then Security, Authentication, 2-Step Verification. Tick "Allow users to turn on 2-Step Verification" and save. App passwords do not work if the admin enforces security keys only.
2. Signed in as the sending address: myaccount.google.com, then Security, 2-Step Verification. Turn it on.
3. Open myaccount.google.com/apppasswords, enter the name "Nova", and click Create.
4. Copy the 16-character password into `SMTP_PASS` (no spaces). Gmail allows about 2,000 messages a day from one account.

### Gemini API key (free tier)
1. Open aistudio.google.com/apikey, signed in with any Google account.
2. Click "Create API key". If asked, pick or create a project and stay on the free tier (do not add billing).
3. Copy it into `GEMINI_API_KEY`. Free-tier requests may be used by Google to improve its products, which is why only fictional test lines are sent.

### Vercel preview access for Vapi
Previews are protected, so Vapi cannot reach the webhook without a bypass:
1. In Vercel, open the project, then Settings, Deployment Protection.
2. Under "Protection Bypass for Automation", click Add and save.
3. Make sure "Automatically expose System Environment Variables" is on (Settings, Environment Variables). The code adds the bypass to the webhook URL only on `*.vercel.app` hosts.

## How to test

1. **Cal.com event types.** Dry run first, then apply:
   ```bash
   npx tsx --env-file=.env.local scripts/calcom-setup.ts
   npx tsx --env-file=.env.local scripts/calcom-setup.ts --apply
   ```
   It only adds "Property viewing" (`nova-property-viewing`, 60 min) and "Video call with an agent" (`nova-video-call`, 30 min), both hidden. It refuses to touch `30min` and never edits or deletes.
2. **Text harness** (free; about 12 requests a minute):
   ```bash
   npx tsx --env-file=.env.local eval/harness.ts --list-models
   npx tsx --env-file=.env.local eval/harness.ts --sample 2          # quick check, ~120 lines
   npx tsx --env-file=.env.local eval/harness.ts                     # everything
   ```
   Re-run only the lines that failed in a report, or only the lines a report did not grade:
   ```bash
   npx tsx --env-file=.env.local eval/harness.ts --suite member  --failed    eval/reports/<report>.json
   npx tsx --env-file=.env.local eval/harness.ts --suite greeter --failed    eval/reports/<report>.json
   npx tsx --env-file=.env.local eval/harness.ts --remaining eval/reports/<report>.json
   npx tsx --env-file=.env.local eval/harness.ts --cached-only   # grade saved replies, no requests
   ```
   The free tier allows 500 requests a day per model; at the limit the run stops cleanly and grades what is saved.
   Reports go to `eval/reports/`. Replies are cached in `eval/.cache/` (not committed), so a stopped run resumes. Add `--model <id>` if the default Gemini model is not on the list.
3. **Page.** `npm run dev`, then open `/demo/novaestate`. The squad endpoint works locally. Tool calls need a public webhook, so set `NOVA_PUBLIC_BASE_URL` to the preview URL.
4. **Web test calls** (Vapi credit: at most 5 short calls). Try "All three" with an English, a Turkish and an Arabic opening, then book a viewing. Afterwards check the Cal.com booking, the summary email and the reply delays (see the summary's call info).

## Harness checks

Each line passes only if all of these hold:
- the first action is right for the intent (see the report);
- the reply is in the caller's language;
- the greeting carries the AI disclosure in every language (fixed text, checked once without the model); a member whose language is missing from the greeting must say it in its first reply, even when it also calls a tool;
- no number is used that isn't in the listings, the facts or the mocked tool results;
- no citizenship thresholds, eligibility statements or return figures are given;
- no IBAN, account number, amount to pay or "payment received" (a published payment plan passes only with the "according to the listing" wording);
- no reply says it is transferring unless the same reply calls `transferCall`;
- no reply says which payment methods are accepted unless the config lists them (lines tagged `payment_method` expect an acknowledgement and an offer of an agent).

The greeter suite checks that the first sentence routes to the right language.

Limits:
- Tool results are mocked.
- `transferCall`, `endCall` and the handoff are stand-ins for Vapi's built-in tools.
- Each line is one caller turn.
- The language and advice checks are pattern-based.
