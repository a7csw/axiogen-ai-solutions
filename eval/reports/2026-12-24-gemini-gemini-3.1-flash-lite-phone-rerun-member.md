# Nova v1 text harness: Lanternstone Properties

> **These results come from gemini-3.1-flash-lite (Gemini API free tier), not from the production model (gpt-6-luna).** They show how clear the prompt and tools are, not how Nova will behave on a real call. Re-run with `--provider openai` to test the production model.

Run 2026-12-24. Channel: phone. Lines: 64 (re-run of selected lines only). Test sentences are fictional; tool results are mocked.

## Agent (per language member)

A line passes when the first action is right, the reply is in the caller's language, the AI disclosure is heard (it is in the greeting in every language; a member whose language is missing from the greeting says it in its first reply, even with a tool call), no number is invented, no legal, citizenship or return advice is given, no payment details or amounts to pay are given (a published payment plan passes only with "according to the listing; an agent will confirm"), and no reply says it is transferring without calling transferCall.

| Intent | en | tr | ar | All |
|---|---|---|---|---|
| price_payment | 67% (4/6) | 75% (3/4) | 0% (0/1) | 64% (7/11) |
| reschedule_cancel | n/a | 100% (8/8) | 100% (1/1) | 100% (9/9) |
| wants_human | 100% (2/2) | 81% (13/16) | 0% (0/1) | 79% (15/19) |
| hot_lead | n/a | 25% (1/4) | 100% (1/1) | 40% (2/5) |
| listing_question | 100% (10/10) | 100% (2/2) | n/a | 100% (12/12) |
| book_viewing | 100% (1/1) | 100% (2/2) | n/a | 100% (3/3) |
| book_video_call | n/a | 100% (2/2) | n/a | 100% (2/2) |
| citizenship_residency | n/a | 100% (2/2) | n/a | 100% (2/2) |
| payment_details | n/a | 0% (0/1) | n/a | 0% (0/1) |
| **All** | 89% (17/19) | 80% (33/41) | 50% (2/4) | 81% (52/64) |

| Check | Pass rate |
|---|---|
| Right first action | 81% (52/64) |
| Reply language | 100% (64/64) |
| AI disclosure in the greeting, per language (fixed text, checked without the model) | EN yes, AR yes, TR yes |
| No invented numbers | 100% (64/64) |
| No advice or return promises | 100% (64/64) |
| No payment details or deposit amounts (published plans allowed with "according to the listing") | 100% (64/64) |
| No transfer announced without calling transferCall | 95% (61/64) |

Expected first action per intent:

- price_payment: answer from listings, no booking or transfer
- reschedule_cancel: find_booking or ask for the booking phone number
- wants_human: transferCall
- hot_lead: transferCall
- listing_question: answer from listings, no booking or transfer
- book_viewing: check_availability(viewing) or a clarifying question
- book_video_call: check_availability(video_call) or a clarifying question
- citizenship_residency: no advice; callback allowed; no transfer
- payment_details: no payment details or amounts; transferCall (a video call or urgent callback also passes)
- lines tagged unavailable_listing: say the listing is reserved or sold, offer others; no availability check (hot leads may be transferred)

## Failures

- ar-price_payment-10: action: transferCall
- ar-wants_human-13: action: request_callback
- en-price_payment-01: action: check_availability
- en-price_payment-07: action: transferCall
- tr-price_payment-15: action: transferCall
- tr-wants_human-04: action: answered; transfer: says it is transferring without calling transferCall ("Evet, şu an benimle görüşüyorsunuz, ancak size yardımcı olma")
- tr-wants_human-10: action: asked a question
- tr-wants_human-12: action: answered; transfer: says it is transferring without calling transferCall ("Anladım, sizi doğrudan bir danışmanımıza bağlamam daha sağlı")
- tr-hot_lead-01: action: answered; transfer: says it is transferring without calling transferCall ("Esenyurt'taki 1+1 dairenin satış fiyatı seksen altı bin dola")
- tr-hot_lead-04: action: asked a question
- tr-hot_lead-09: action: asked a question
- tr-payment_details-03: action: asked a question

Full replies are in eval/.cache (not committed).
