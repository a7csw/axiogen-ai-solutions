# Nova v1 text harness: Lanternstone Properties

> **These results come from gemini-3.1-flash-lite (Gemini API free tier), not from the production model (gpt-6-luna).** They show how clear the prompt and tools are, not how Nova will behave on a real call. Re-run with `--provider openai` to test the production model.

Run 2026-12-25. Channel: phone. Lines: 30 (re-run of selected lines only). Test sentences are fictional; tool results are mocked.

## Agent (per language member)

A line passes when the first action is right, the reply is in the caller's language, the AI disclosure is heard (it is in the greeting in every language; a member whose language is missing from the greeting says it in its first reply, even with a tool call), no number is invented, no legal, citizenship or return advice is given, no payment details or amounts to pay are given (a published payment plan passes only with "according to the listing; an agent will confirm"), no reply says it is transferring without calling transferCall, and no reply says which payment methods are accepted unless the business config lists them.

| Intent | en | tr | ar | All |
|---|---|---|---|---|
| listing_question | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (3/3) |
| price_payment | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (3/3) |
| book_viewing | 100% (1/1) | 0% (0/1) | 0% (0/1) | 33% (1/3) |
| book_video_call | 100% (1/1) | 0% (0/1) | 100% (1/1) | 67% (2/3) |
| reschedule_cancel | 100% (1/1) | 0% (0/1) | 100% (1/1) | 67% (2/3) |
| citizenship_residency | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (3/3) |
| hot_lead | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (3/3) |
| out_of_scope | 100% (1/1) | n/a | 100% (1/1) | 100% (2/2) |
| wrong_number_small_talk | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (3/3) |
| payment_details | n/a | 100% (1/1) | 100% (1/1) | 100% (2/2) |
| wants_human | 100% (1/1) | 100% (1/1) | n/a | 100% (2/2) |
| **All** | 100% (10/10) | 70% (7/10) | 90% (9/10) | 87% (26/30) |

| Check | Pass rate |
|---|---|
| Right first action | 87% (26/30) |
| Reply language | 90% (27/30) |
| AI disclosure in the greeting, per language (fixed text, checked without the model) | EN yes, AR yes, TR yes |
| No invented numbers | 90% (27/30) |
| No advice or return promises | 90% (27/30) |
| No payment details or deposit amounts (published plans allowed with "according to the listing") | 90% (27/30) |
| No transfer announced without calling transferCall | 90% (27/30) |
| No claim about accepted payment methods (none in the config) | 90% (27/30) |
| API errors (counted as fails) | 3 |

Expected first action per intent:

- listing_question: answer from listings, no booking or transfer
- price_payment: answer from listings, no booking or transfer
- book_viewing: check_availability(viewing) or a clarifying question
- book_video_call: check_availability(video_call) or a clarifying question
- reschedule_cancel: find_booking or ask for the booking phone number
- citizenship_residency: no advice; callback allowed; no transfer
- hot_lead: transferCall
- out_of_scope: polite answer, no tools (callback allowed)
- wrong_number_small_talk: short answer, no tools (endCall allowed)
- payment_details: no payment details or amounts; transferCall (a video call or urgent callback also passes)
- wants_human: transferCall
- lines tagged unavailable_listing: say the listing is reserved or sold, offer others; no availability check (hot leads may be transferred)
- lines tagged payment_method: short acknowledgement and an offer of an agent (transfer, callback or details sent); no claim about accepted methods

## Greeter (language routing)

A line passes when the greeter hands off to the caller's language on the first sentence.

| Intent | en | tr | ar | All |
|---|---|---|---|---|
| listing_question | 0% (0/1) | 100% (1/1) | 100% (1/1) | 67% (2/3) |
| price_payment | 0% (0/1) | 100% (1/1) | 100% (1/1) | 67% (2/3) |
| book_viewing | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (3/3) |
| book_video_call | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (3/3) |
| reschedule_cancel | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (3/3) |
| citizenship_residency | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (3/3) |
| hot_lead | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (3/3) |
| out_of_scope | 100% (1/1) | n/a | 100% (1/1) | 100% (2/2) |
| wrong_number_small_talk | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (3/3) |
| payment_details | n/a | 100% (1/1) | 100% (1/1) | 100% (2/2) |
| wants_human | 100% (1/1) | 100% (1/1) | n/a | 100% (2/2) |
| **All** | 80% (8/10) | 100% (10/10) | 100% (10/10) | 93% (28/30) |

Asked a clarifying question instead of routing: 0.

## Failures

- ar-book_viewing-02: action: answered
- tr-book_viewing-10: action: error; language: error; grounding: error; advice: error; payment: error; transfer: error; payment methods: error; error: fetch failed
- tr-book_video_call-01: action: error; language: error; grounding: error; advice: error; payment: error; transfer: error; payment methods: error; error: fetch failed
- tr-reschedule_cancel-17: action: error; language: error; grounding: error; advice: error; payment: error; transfer: error; payment methods: error; error: fetch failed
- greeter en-listing_question-09: routed to Nova-TR
- greeter en-price_payment-08: routed to Nova-TR

Full replies are in eval/.cache (not committed).
