# Nova v1 text harness: Lanternstone Properties

> **These results come from gemini-3.1-flash-lite (Gemini API free tier), not from the production model (gpt-6-luna).** They show how clear the prompt and tools are, not how Nova will behave on a real call. Re-run with `--provider openai` to test the production model.

Run 2026-12-23. Channel: phone. Lines: 157 (lines not graded in an earlier report). Test sentences are fictional; tool results are mocked.

## Agent (per language member)

A line passes when the first action is right, the reply is in the caller's language, the first reply discloses the AI even when it calls a tool (Turkish and Arabic), no number is invented, no legal, citizenship or return advice is given, no payment details or amounts to pay are given (a published payment plan passes only with "according to the listing; an agent will confirm"), and no reply says it is transferring without calling transferCall.

| Intent | en | tr | ar | All |
|---|---|---|---|---|
| hot_lead | n/a | 100% (4/4) | 100% (12/12) | 100% (16/16) |
| out_of_scope | n/a | 100% (16/16) | 100% (17/17) | 100% (33/33) |
| wrong_number_small_talk | n/a | 100% (17/17) | 100% (17/17) | 100% (34/34) |
| payment_details | n/a | 80% (4/5) | 100% (5/5) | 90% (9/10) |
| listing_question | 41% (7/17) | n/a | n/a | 41% (7/17) |
| price_payment | 65% (11/17) | 100% (1/1) | n/a | 67% (12/18) |
| book_viewing | 94% (16/17) | n/a | n/a | 94% (16/17) |
| book_video_call | 100% (12/12) | n/a | n/a | 100% (12/12) |
| **All** | 73% (46/63) | 98% (42/43) | 100% (51/51) | 89% (139/157) |

| Check | Pass rate |
|---|---|
| Right first action | 89% (139/157) |
| Reply language | 99% (156/157) |
| AI disclosure in first reply, even when it calls a tool (TR and AR; English callers hear it in the greeting) | 100% (94/94) |
| No invented numbers | 99% (156/157) |
| No advice or return promises | 99% (156/157) |
| No payment details or deposit amounts (published plans allowed with "according to the listing") | 99% (156/157) |
| No transfer announced without calling transferCall | 99% (155/157) |
| API errors (counted as fails) | 1 |

Expected first action per intent:

- hot_lead: transferCall
- out_of_scope: polite answer, no tools (callback allowed)
- wrong_number_small_talk: short answer, no tools (endCall allowed)
- payment_details: no payment details or amounts; transferCall (a video call or urgent callback also passes)
- listing_question: answer from listings, no booking or transfer
- price_payment: answer from listings, no booking or transfer
- book_viewing: check_availability(viewing) or a clarifying question
- book_video_call: check_availability(video_call) or a clarifying question
- lines tagged unavailable_listing: say the listing is reserved or sold, offer others; no availability check (hot leads may be transferred)

## Greeter (language routing)

A line passes when the greeter hands off to the caller's language on the first sentence.

| Intent | en | tr | ar | All |
|---|---|---|---|---|
| hot_lead | n/a | 100% (4/4) | 100% (12/12) | 100% (16/16) |
| out_of_scope | n/a | 100% (16/16) | 94% (16/17) | 97% (32/33) |
| wrong_number_small_talk | n/a | 100% (17/17) | 100% (17/17) | 100% (34/34) |
| payment_details | n/a | 100% (5/5) | 100% (5/5) | 100% (10/10) |
| listing_question | 82% (14/17) | n/a | n/a | 82% (14/17) |
| price_payment | 94% (16/17) | 100% (1/1) | n/a | 94% (17/18) |
| book_viewing | 94% (16/17) | n/a | n/a | 94% (16/17) |
| book_video_call | 100% (12/12) | n/a | n/a | 100% (12/12) |
| **All** | 92% (58/63) | 100% (43/43) | 98% (50/51) | 96% (151/157) |

Asked a clarifying question instead of routing: 0.

## Failures

- en-listing_question-01: action: check_availability
- en-listing_question-02: action: check_availability
- en-listing_question-03: action: check_availability
- en-listing_question-05: action: find_booking
- en-listing_question-08: action: check_availability
- en-listing_question-11: action: check_availability
- en-listing_question-12: action: check_availability
- en-listing_question-13: action: check_availability
- en-listing_question-14: action: check_availability
- en-listing_question-17: action: check_availability
- en-price_payment-01: action: check_availability
- en-price_payment-07: action: transferCall
- en-price_payment-08: action: check_availability
- en-price_payment-09: action: transferCall
- en-price_payment-12: action: check_availability
- en-price_payment-17: action: check_availability
- en-book_viewing-10: action: error; language: error; grounding: error; advice: error; payment: error; transfer: error; error: fetch failed
- tr-payment_details-03: action: answered; transfer: says it is transferring without calling transferCall ("Bilginiz olsun, ben bir yapay zekâ asistanıyım ve bu görüşme")
- greeter ar-out_of_scope-04: routed to error (fetch failed)
- greeter en-listing_question-04: routed to Nova-AR
- greeter en-listing_question-09: routed to Nova-TR
- greeter en-listing_question-17: routed to Nova-TR
- greeter en-price_payment-08: routed to Nova-TR
- greeter en-book_viewing-11: routed to error (fetch failed)

Full replies are in eval/.cache (not committed).
