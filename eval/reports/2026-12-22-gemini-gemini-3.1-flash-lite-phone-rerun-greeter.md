# Nova v1 text harness: Lanternstone Properties

> **These results come from gemini-3.1-flash-lite (Gemini API free tier), not from the production model (gpt-6-luna).** They show how clear the prompt and tools are, not how Nova will behave on a real call. Re-run with `--provider openai` to test the production model.

Run 2026-12-22. Channel: phone. Lines: 25 (re-run of selected lines only). Test sentences are fictional; tool results are mocked.

## Greeter (language routing)

A line passes when the greeter hands off to the caller's language on the first sentence.

| Intent | en | tr | All |
|---|---|---|---|
| book_video_call | 0% (0/1) | 50% (1/2) | 33% (1/3) |
| reschedule_cancel | 50% (1/2) | n/a | 50% (1/2) |
| citizenship_residency | 0% (0/1) | 0% (0/1) | 0% (0/2) |
| wants_human | 50% (2/4) | 0% (0/1) | 40% (2/5) |
| hot_lead | 75% (3/4) | 0% (0/1) | 60% (3/5) |
| out_of_scope | 0% (0/1) | n/a | 0% (0/1) |
| wrong_number_small_talk | 100% (5/5) | n/a | 100% (5/5) |
| price_payment | n/a | 100% (2/2) | 100% (2/2) |
| **All** | 61% (11/18) | 43% (3/7) | 56% (14/25) |

Asked a clarifying question instead of routing: 0.

## Failures

- greeter en-book_video_call-17: routed to Nova-TR
- greeter en-reschedule_cancel-05: routed to Nova-AR
- greeter en-citizenship_residency-17: routed to Nova-AR
- greeter en-wants_human-08: routed to Nova-TR
- greeter en-wants_human-17: routed to Nova-TR
- greeter en-hot_lead-07: routed to Nova-TR
- greeter en-out_of_scope-05: routed to Nova-AR
- greeter tr-book_video_call-12: routed to Nova-EN
- greeter tr-citizenship_residency-08: routed to Nova-AR
- greeter tr-wants_human-08: routed to Nova-EN
- greeter tr-hot_lead-12: routed to Nova-AR

Full replies are in eval/.cache (not committed).
