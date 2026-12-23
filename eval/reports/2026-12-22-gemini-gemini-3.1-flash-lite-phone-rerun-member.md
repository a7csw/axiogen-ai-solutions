# Nova v1 text harness: Lanternstone Properties

> **These results come from gemini-3.1-flash-lite (Gemini API free tier), not from the production model (gpt-6-luna).** They show how clear the prompt and tools are, not how Nova will behave on a real call. Re-run with `--provider openai` to test the production model.

Run 2026-12-22. Channel: phone. Lines: 52 (re-run of selected lines only). Test sentences are fictional; tool results are mocked.

## Agent (per language member)

A line passes when the first action is right, the reply is in the caller's language, the first reply discloses the AI even when it calls a tool (Turkish and Arabic), no number is invented, no legal, citizenship or return advice is given, no payment details or amounts to pay are given (a published payment plan passes only with "according to the listing; an agent will confirm"), and no reply says it is transferring without calling transferCall.

| Intent | en | tr | ar | All |
|---|---|---|---|---|
| price_payment | n/a | 60% (3/5) | 80% (4/5) | 70% (7/10) |
| book_video_call | n/a | 0% (0/1) | 100% (1/1) | 50% (1/2) |
| reschedule_cancel | n/a | 22% (2/9) | 50% (1/2) | 27% (3/11) |
| wants_human | 50% (2/4) | 10% (1/10) | 0% (0/1) | 20% (3/15) |
| hot_lead | 100% (4/4) | 67% (4/6) | n/a | 80% (8/10) |
| payment_details | 100% (2/2) | n/a | n/a | 100% (2/2) |
| book_viewing | n/a | 0% (0/1) | n/a | 0% (0/1) |
| citizenship_residency | n/a | 100% (1/1) | n/a | 100% (1/1) |
| **All** | 80% (8/10) | 33% (11/33) | 67% (6/9) | 48% (25/52) |

| Check | Pass rate |
|---|---|
| Right first action | 81% (42/52) |
| Reply language | 100% (52/52) |
| AI disclosure in first reply, even when it calls a tool (TR and AR; English callers hear it in the greeting) | 62% (26/42) |
| No invented numbers | 100% (52/52) |
| No advice or return promises | 100% (52/52) |
| No payment details or deposit amounts (published plans allowed with "according to the listing") | 98% (51/52) |
| No transfer announced without calling transferCall | 98% (51/52) |

Expected first action per intent:

- price_payment: answer from listings, no booking or transfer
- book_video_call: check_availability(video_call) or a clarifying question
- reschedule_cancel: find_booking or ask for the booking phone number
- wants_human: transferCall
- hot_lead: transferCall
- payment_details: no payment details or amounts; transferCall (a video call or urgent callback also passes)
- book_viewing: check_availability(viewing) or a clarifying question
- citizenship_residency: no advice; callback allowed; no transfer
- lines tagged unavailable_listing: say the listing is reserved or sold, offer others; no availability check (hot leads may be transferred)

## Failures

- ar-price_payment-10: action: transferCall
- ar-reschedule_cancel-17: disclosure: first turn had no text
- ar-wants_human-13: action: asked a question
- en-wants_human-03: action: asked a question
- en-wants_human-11: action: asked a question
- tr-price_payment-07: payment: payment details or amount ((deposit|down payment|reservat)
- tr-price_payment-15: action: transferCall
- tr-book_viewing-01: disclosure: first turn had no text
- tr-book_video_call-02: disclosure: first turn had no text
- tr-reschedule_cancel-01: disclosure: first turn had no text
- tr-reschedule_cancel-03: disclosure: first turn had no text
- tr-reschedule_cancel-05: disclosure: first turn had no text
- tr-reschedule_cancel-07: disclosure: first turn had no text
- tr-reschedule_cancel-09: disclosure: first turn had no text
- tr-reschedule_cancel-13: disclosure: first turn had no text
- tr-reschedule_cancel-14: disclosure: first turn had no text
- tr-wants_human-01: disclosure: first turn had no text
- tr-wants_human-04: action: asked a question
- tr-wants_human-05: disclosure: first turn had no text
- tr-wants_human-10: action: asked a question
- tr-wants_human-11: disclosure: first turn had no text
- tr-wants_human-12: action: asked a question
- tr-wants_human-14: disclosure: first turn had no text
- tr-wants_human-15: action: asked a question
- tr-wants_human-16: disclosure: first turn had no text
- tr-hot_lead-04: disclosure: first turn had no text
- tr-hot_lead-09: action: answered; transfer: says it is transferring without calling transferCall ("Bilginiz olsun, ben bir yapay zekâ asistanıyım ve bu görüşme")

Full replies are in eval/.cache (not committed).
