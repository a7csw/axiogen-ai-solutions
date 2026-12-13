# Privacy and retention (KVKK)

Nova v1 keeps as little caller data as the summary needs. This page lists where call data goes and how long it stays. Review it with whoever handles KVKK before the first paying client, and put the final periods in the client's privacy notice (aydınlatma metni).

## What the caller is told

Every call starts with the disclosure that Nova is an AI assistant and that the call may be transcribed to improve service. Calls are not recorded (`recordingEnabled: false`).

## Where data goes

| Place | What | How long | Notes |
|---|---|---|---|
| Vapi | Transcript, call metadata, the structured lead fields | 14 days (Vapi's retention on the usage-only plan) | No audio recording. The summary email links to the call in the Vapi dashboard, which stops working after 14 days |
| Summary email (Gmail inbox) | Caller name and phone, qualification fields, booking, lead score, call info | Until deleted. **Proposed: delete after 6 months unless the caller became a client** (your decision) | The only lasting copy of the summary. No transcript in the email |
| Cal.com | Booking: time, meeting type, caller name and phone in the details, listing refs, one-line note | Until the booking is deleted | The attendee email is the agency inbox, so the caller gets no email from Cal.com |
| Vercel logs | Event type, business id, status codes, errors | 1 hour (Hobby plan) | The code logs no names, phone numbers or transcripts |
| OpenAI, Deepgram, ElevenLabs | Audio and text while the call runs (through Vapi) | Per each provider's API terms | Vapi's subprocessors |
| Gemini (text harness) | Fictional test sentences only | Per Google's free-tier terms (may be used to improve Google products) | Never send real caller data to the harness |

## Rules in the code

- No recording. Transcripts stay in Vapi only.
- The server stores nothing itself: no database. `request_callback` only passes the request into the end-of-call summary.
- Logs carry no personal data.
- Webhook calls are checked against the Vapi API (call id, business, age under 3 hours) before any tool runs.

## Open points

- Cross-border transfer: Vapi, OpenAI, Deepgram, ElevenLabs, Cal.com and Google process data outside Türkiye. A client's notice and consent wording must cover this.
- The demo page asks testers to use a made-up name and number.
