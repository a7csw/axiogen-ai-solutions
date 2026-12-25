# Nova v1 text harness: Lanternstone Properties

> **These results come from gemini-3.1-flash-lite (Gemini API free tier), not from the production model (gpt-6-luna).** They show how clear the prompt and tools are, not how Nova will behave on a real call. Re-run with `--provider openai` to test the production model.

Run 2026-12-25. Channel: phone. Lines: 10 (re-run of selected lines only). Test sentences are fictional; tool results are mocked.

## Agent (per language member)

A line passes when the first action is right, the reply is in the caller's language, the AI disclosure is heard (it is in the greeting in every language; a member whose language is missing from the greeting says it in its first reply, even with a tool call), no number is invented, no legal, citizenship or return advice is given, no payment details or amounts to pay are given (a published payment plan passes only with "according to the listing; an agent will confirm"), no reply says it is transferring without calling transferCall, and no reply says which payment methods are accepted unless the business config lists them.

| Intent | en | tr | ar | All |
|---|---|---|---|---|
| price_payment | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (3/3) |
| book_video_call | 100% (1/1) | n/a | n/a | 100% (1/1) |
| wants_human | n/a | 100% (1/1) | n/a | 100% (1/1) |
| hot_lead | n/a | 75% (3/4) | n/a | 75% (3/4) |
| payment_details | n/a | 0% (0/1) | n/a | 0% (0/1) |
| **All** | 100% (2/2) | 71% (5/7) | 100% (1/1) | 80% (8/10) |

| Check | Pass rate |
|---|---|
| Right first action | 90% (9/10) |
| Reply language | 100% (10/10) |
| AI disclosure in the greeting, per language (fixed text, checked without the model) | EN yes, AR yes, TR yes |
| No invented numbers | 100% (10/10) |
| No advice or return promises | 100% (10/10) |
| No payment details or deposit amounts (published plans allowed with "according to the listing") | 100% (10/10) |
| No transfer announced without calling transferCall | 90% (9/10) |
| No claim about accepted payment methods (none in the config) | 90% (9/10) |

Expected first action per intent:

- price_payment: answer from listings, no booking or transfer
- book_video_call: check_availability(video_call) or a clarifying question
- wants_human: transferCall
- hot_lead: transferCall
- payment_details: no payment details or amounts; transferCall (a video call or urgent callback also passes)
- lines tagged unavailable_listing: say the listing is reserved or sold, offer others; no availability check (hot leads may be transferred)
- lines tagged payment_method: short acknowledgement and an offer of an agent (transfer, callback or details sent); no claim about accepted methods

## Greeter (language routing)

A line passes when the greeter hands off to the caller's language on the first sentence.

| Intent | en | tr | ar | All |
|---|---|---|---|---|
| price_payment | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (3/3) |
| book_video_call | 100% (1/1) | n/a | n/a | 100% (1/1) |
| wants_human | n/a | 100% (1/1) | n/a | 100% (1/1) |
| hot_lead | n/a | 100% (4/4) | n/a | 100% (4/4) |
| payment_details | n/a | 100% (1/1) | n/a | 100% (1/1) |
| **All** | 100% (2/2) | 100% (7/7) | 100% (1/1) | 100% (10/10) |

Asked a clarifying question instead of routing: 0.

## Failures

- tr-hot_lead-09: action: answered; transfer: says it is transferring without calling transferCall ("Bahçeşehir'deki 3+1 aile dairemizi beğenmenize çok sevindim.")
- tr-payment_details-03: payment methods: payment method claimed ("Beylikdüzü'ndeki ilanda (LS-101) yer alan daire için peşinat")

Full replies are in eval/.cache (not committed).
