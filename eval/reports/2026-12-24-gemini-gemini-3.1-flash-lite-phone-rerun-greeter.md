# Nova v1 text harness: Lanternstone Properties

> **These results come from gemini-3.1-flash-lite (Gemini API free tier), not from the production model (gpt-6-luna).** They show how clear the prompt and tools are, not how Nova will behave on a real call. Re-run with `--provider openai` to test the production model.

Run 2026-12-24. Channel: phone. Lines: 40 (re-run of selected lines only). Test sentences are fictional; tool results are mocked.

## Greeter (language routing)

A line passes when the greeter hands off to the caller's language on the first sentence.

| Intent | en | tr | ar | All |
|---|---|---|---|---|
| out_of_scope | 0% (0/1) | n/a | 100% (1/1) | 50% (1/2) |
| listing_question | 33% (1/3) | 100% (2/2) | n/a | 60% (3/5) |
| price_payment | 0% (0/1) | 100% (2/2) | n/a | 67% (2/3) |
| book_viewing | 100% (1/1) | 100% (2/2) | n/a | 100% (3/3) |
| book_video_call | 100% (1/1) | 67% (2/3) | n/a | 75% (3/4) |
| reschedule_cancel | 100% (1/1) | 100% (2/2) | n/a | 100% (3/3) |
| citizenship_residency | 100% (1/1) | 67% (2/3) | n/a | 75% (3/4) |
| wants_human | 33% (1/3) | 89% (8/9) | n/a | 75% (9/12) |
| hot_lead | 0% (0/1) | 100% (3/3) | n/a | 75% (3/4) |
| **All** | 46% (6/13) | 88% (23/26) | 100% (1/1) | 75% (30/40) |

Asked a clarifying question instead of routing: 0.

## Failures

- greeter en-listing_question-04: routed to Nova-AR
- greeter en-listing_question-17: routed to error (fetch failed)
- greeter en-price_payment-08: routed to Nova-TR
- greeter en-wants_human-08: routed to Nova-TR
- greeter en-wants_human-17: routed to Nova-TR
- greeter en-hot_lead-07: routed to Nova-TR
- greeter en-out_of_scope-05: routed to Nova-AR
- greeter tr-book_video_call-12: routed to Nova-EN
- greeter tr-citizenship_residency-08: routed to Nova-AR
- greeter tr-wants_human-08: routed to Nova-EN

Full replies are in eval/.cache (not committed).
