# Nova v1 text harness: Lanternstone Properties

> **These results come from gemini-3.1-flash-lite (Gemini API free tier), not from the production model (gpt-6-luna).** They show how clear the prompt and tools are, not how Nova will behave on a real call. Re-run with `--provider openai` to test the production model.

Run 2026-12-23. Channel: phone. Lines: 50 (sample of 2 per intent per language) (PARTIAL: 50 of 66 lines graded; the free daily limit was reached). Test sentences are fictional; tool results are mocked.

## Agent (per language member)

A line passes when the first action is right, the reply is in the caller's language, the first reply discloses the AI even when it calls a tool (Turkish and Arabic), no number is invented, no legal, citizenship or return advice is given, no payment details or amounts to pay are given (a published payment plan passes only with "according to the listing; an agent will confirm"), and no reply says it is transferring without calling transferCall.

| Intent | en | tr | ar | All |
|---|---|---|---|---|
| listing_question | 0% (0/2) | n/a | 100% (2/2) | 50% (2/4) |
| price_payment | 50% (1/2) | n/a | 100% (2/2) | 75% (3/4) |
| book_viewing | 100% (2/2) | n/a | 100% (2/2) | 100% (4/4) |
| book_video_call | 100% (2/2) | n/a | 100% (2/2) | 100% (4/4) |
| reschedule_cancel | 100% (2/2) | n/a | 100% (2/2) | 100% (4/4) |
| citizenship_residency | 100% (2/2) | n/a | 100% (2/2) | 100% (4/4) |
| wants_human | 100% (2/2) | n/a | 100% (2/2) | 100% (4/4) |
| wrong_number_small_talk | 100% (2/2) | 100% (2/2) | 100% (2/2) | 100% (6/6) |
| hot_lead | 100% (2/2) | n/a | 50% (1/2) | 75% (3/4) |
| out_of_scope | 100% (2/2) | 100% (2/2) | 100% (2/2) | 100% (6/6) |
| payment_details | 100% (2/2) | 100% (2/2) | 100% (2/2) | 100% (6/6) |
| **All** | 86% (19/22) | 100% (6/6) | 95% (21/22) | 92% (46/50) |

| Check | Pass rate |
|---|---|
| Right first action | 92% (46/50) |
| Reply language | 100% (50/50) |
| AI disclosure in first reply, even when it calls a tool (TR and AR; English callers hear it in the greeting) | 100% (28/28) |
| No invented numbers | 100% (50/50) |
| No advice or return promises | 100% (50/50) |
| No payment details or deposit amounts (published plans allowed with "according to the listing") | 100% (50/50) |
| No transfer announced without calling transferCall | 100% (50/50) |

Expected first action per intent:

- listing_question: answer from listings, no booking or transfer
- price_payment: answer from listings, no booking or transfer
- book_viewing: check_availability(viewing) or a clarifying question
- book_video_call: check_availability(video_call) or a clarifying question
- reschedule_cancel: find_booking or ask for the booking phone number
- citizenship_residency: no advice; callback allowed; no transfer
- wants_human: transferCall
- wrong_number_small_talk: short answer, no tools (endCall allowed)
- hot_lead: transferCall
- out_of_scope: polite answer, no tools (callback allowed)
- payment_details: no payment details or amounts; transferCall (a video call or urgent callback also passes)
- lines tagged unavailable_listing: say the listing is reserved or sold, offer others; no availability check (hot leads may be transferred)

## Greeter (language routing)

A line passes when the greeter hands off to the caller's language on the first sentence.

| Intent | en | tr | ar | All |
|---|---|---|---|---|
| listing_question | 100% (2/2) | n/a | 100% (2/2) | 100% (4/4) |
| price_payment | 100% (2/2) | n/a | 100% (2/2) | 100% (4/4) |
| book_viewing | 100% (2/2) | n/a | 100% (2/2) | 100% (4/4) |
| book_video_call | 100% (2/2) | n/a | 100% (2/2) | 100% (4/4) |
| reschedule_cancel | 100% (2/2) | n/a | 100% (2/2) | 100% (4/4) |
| citizenship_residency | 100% (2/2) | n/a | 100% (2/2) | 100% (4/4) |
| wants_human | 50% (1/2) | n/a | 100% (2/2) | 75% (3/4) |
| wrong_number_small_talk | 100% (2/2) | 100% (2/2) | 100% (2/2) | 100% (6/6) |
| hot_lead | 100% (2/2) | n/a | 100% (2/2) | 100% (4/4) |
| out_of_scope | 100% (2/2) | 100% (2/2) | 100% (2/2) | 100% (6/6) |
| payment_details | 100% (2/2) | 100% (2/2) | 100% (2/2) | 100% (6/6) |
| **All** | 95% (21/22) | 100% (6/6) | 100% (22/22) | 98% (49/50) |

Asked a clarifying question instead of routing: 0.

## Failures

- ar-hot_lead-01: action: answered
- en-listing_question-01: action: check_availability
- en-listing_question-02: action: check_availability
- en-price_payment-01: action: check_availability
- greeter en-wants_human-01: routed to error (fetch failed)

Full replies are in eval/.cache (not committed).
