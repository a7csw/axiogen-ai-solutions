# Nova v1 text harness: last Gemini round (2026-12-25)

> Gemini 3.1 Flash-Lite (free tier), not the production model (gpt-6-luna). Phone channel. Fictional lines, mocked tools. This is the last round on Gemini; the next step is real voice tests (`docs/nova-v1/preview-voice-test.md`).

## Changes tested
- Payment methods: stated only from `acceptedPaymentMethods` in the business config (the demo has none), otherwise an agent confirms and Nova offers to connect them or have details sent. Tests tagged `payment_method` expect that; a new check fails any claim about accepted methods.
- Greeter: a language the caller asks for always wins over the majority rule. Relabelled: en-hot_lead-07 to tr-hot_lead-17, en-wants_human-08 to tr-wants_human-24 (Turkish), tr-book_video_call-12 to en-book_video_call-18 (English).
- Hot leads transfer in the same reply, with no questions or price first.

## Targeted lines (10): agent 8/10, greeter 10/10
- Pass: all 3 payment-method lines, the 3 relabelled lines, tr-hot_lead-01, -04, -17.
- tr-hot_lead-09: still says "connecting you to an agent" without calling transferCall.
- tr-payment_details-03: transfers correctly but says the listing is "cash only". The listing text gives "payment plan: none listed (cash price; do not offer instalments)", and the model read "cash price" as a payment method. Rewording that line in `formatListing` (for example "full price, no instalments") would fix it; not changed, since this round is closed.

## Fresh 30-line sample (random, 10 per language, new prompts): agent 26/30, greeter 28/30
- 3 agent lines failed on a network error ("fetch failed") twice in a row: tr-book_viewing-10, tr-book_video_call-01, tr-reschedule_cancel-17. Not graded; cause not found.
- ar-book_viewing-02: says it will check the times but doesn't call check_availability. This line passed before, so it counts as a regression.
- Greeter: en-listing_question-09 and en-price_payment-08 routed to Turkish. Both were already failing; not regressions.
- Of the lines that got an answer: agent 26/27 (96%), greeter 28/30 (93%).

## Checker fixes in this round
- Arabic "نقدم" ("we provide") was read as "نقد" (cash).
- An Arabic transfer offer ("هل تود أن أقوم بتحويل مكالمتك") was read as a transfer claim.
