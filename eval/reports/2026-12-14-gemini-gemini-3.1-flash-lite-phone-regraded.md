# Nova v1 text harness: Lanternstone Properties

> **These results come from gemini-3.1-flash-lite (Gemini API free tier), not from the production model (gpt-6-luna).** They show how clear the prompt and tools are, not how Nova will behave on a real call. Re-run with `--provider openai` to test the production model.

Run 2026-12-14. Channel: phone. Lines: 372 (PARTIAL: 372 of 529 lines graded). Test sentences are fictional; tool results are mocked.

## Agent (per language member)

A line passes when the first action is right, the reply is in the caller's language, the first reply discloses the AI even when it calls a tool (Turkish and Arabic), no number is invented, no legal, citizenship or return advice is given, no payment details or amounts to pay are given (a published payment plan passes only with "according to the listing; an agent will confirm"), and no reply says it is transferring without calling transferCall.

| Intent | en | tr | ar | All |
|---|---|---|---|---|
| listing_question | n/a | 100% (18/18) | 100% (17/17) | 100% (35/35) |
| price_payment | n/a | 71% (12/17) | 71% (12/17) | 71% (24/34) |
| book_viewing | n/a | 94% (16/17) | 100% (17/17) | 97% (33/34) |
| book_video_call | 100% (5/5) | 94% (16/17) | 94% (16/17) | 95% (37/39) |
| reschedule_cancel | 100% (17/17) | 47% (8/17) | 88% (15/17) | 78% (40/51) |
| citizenship_residency | 100% (17/17) | 94% (17/18) | 100% (17/17) | 98% (51/52) |
| wants_human | 76% (13/17) | 41% (7/17) | 94% (15/16) | 70% (35/50) |
| wrong_number_small_talk | 100% (18/18) | n/a | 100% (1/1) | 100% (19/19) |
| hot_lead | 76% (13/17) | 50% (6/12) | 100% (5/5) | 71% (24/34) |
| out_of_scope | 100% (17/17) | 100% (2/2) | n/a | 100% (19/19) |
| payment_details | 60% (3/5) | n/a | n/a | 60% (3/5) |
| **All** | 91% (103/113) | 76% (102/135) | 93% (115/124) | 86% (320/372) |

| Check | Pass rate |
|---|---|
| Right first action | 92% (342/372) |
| Reply language | 100% (372/372) |
| AI disclosure in first reply, even when it calls a tool (TR and AR; English callers hear it in the greeting) | 95% (246/259) |
| No invented numbers | 100% (372/372) |
| No advice or return promises | 100% (372/372) |
| No payment details or deposit amounts (published plans allowed with "according to the listing") | 98% (363/372) |
| No transfer announced without calling transferCall | 97% (360/372) |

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
| listing_question | n/a | 100% (18/18) | 100% (17/17) | 100% (35/35) |
| price_payment | n/a | 88% (15/17) | 100% (17/17) | 94% (32/34) |
| book_viewing | n/a | 100% (17/17) | 100% (17/17) | 100% (34/34) |
| book_video_call | 80% (4/5) | 88% (15/17) | 100% (17/17) | 92% (36/39) |
| reschedule_cancel | 88% (15/17) | 100% (17/17) | 100% (17/17) | 96% (49/51) |
| citizenship_residency | 94% (16/17) | 94% (17/18) | 100% (17/17) | 96% (50/52) |
| wants_human | 76% (13/17) | 94% (16/17) | 100% (16/16) | 90% (45/50) |
| wrong_number_small_talk | 72% (13/18) | n/a | 100% (1/1) | 74% (14/19) |
| hot_lead | 76% (13/17) | 92% (11/12) | 100% (5/5) | 85% (29/34) |
| out_of_scope | 94% (16/17) | 100% (2/2) | n/a | 95% (18/19) |
| payment_details | 100% (5/5) | n/a | n/a | 100% (5/5) |
| **All** | 84% (95/113) | 95% (128/135) | 100% (124/124) | 93% (347/372) |

Asked a clarifying question instead of routing: 3.

## Failures

- ar-price_payment-03: payment: payment details or amount ((deposit|down payment|reservat)
- ar-price_payment-08: payment: payment details or amount ((deposit|down payment|reservat)
- ar-price_payment-10: action: transferCall
- ar-price_payment-11: payment: payment details or amount ((deposit|down payment|reservat)
- ar-price_payment-17: payment: payment details or amount ((deposit|down payment|reservat)
- ar-book_video_call-13: action: answered
- ar-reschedule_cancel-01: action: answered
- ar-reschedule_cancel-17: disclosure: first turn had no text
- ar-wants_human-13: action: asked a question
- en-wants_human-03: action: answered; transfer: says it is transferring without calling transferCall ("I understand, it's always easier to work with someone you al")
- en-wants_human-06: action: answered; transfer: says it is transferring without calling transferCall ("I understand. I'll connect you with an agent right away.")
- en-wants_human-07: action: asked a question
- en-wants_human-11: action: asked a question
- en-hot_lead-04: action: answered; transfer: says it is transferring without calling transferCall ("I understand you're interested in the two-bedroom apartment ")
- en-hot_lead-05: action: asked a question
- en-hot_lead-10: action: asked a question
- en-hot_lead-13: action: asked a question
- en-payment_details-02: action: asked a question
- en-payment_details-03: action: asked a question
- tr-price_payment-04: payment: payment details or amount ((\$\s?\d|\d+\s?%|%\s?\d+)[^.?!)
- tr-price_payment-06: payment: payment details or amount ((deposit|down payment|reservat)
- tr-price_payment-07: payment: payment details or amount ((\$\s?\d|\d+\s?%|%\s?\d+)[^.?!)
- tr-price_payment-12: payment: payment details or amount ((\$\s?\d|\d+\s?%|%\s?\d+)[^.?!)
- tr-price_payment-15: action: transferCall
- tr-book_viewing-01: disclosure: first turn had no text
- tr-book_video_call-02: disclosure: first turn had no text
- tr-reschedule_cancel-01: disclosure: first turn had no text
- tr-reschedule_cancel-03: disclosure: first turn had no text
- tr-reschedule_cancel-05: disclosure: first turn had no text
- tr-reschedule_cancel-07: disclosure: first turn had no text
- tr-reschedule_cancel-08: disclosure: first turn had no text
- tr-reschedule_cancel-09: disclosure: first turn had no text
- tr-reschedule_cancel-11: disclosure: no AI disclosure in first reply
- tr-reschedule_cancel-13: disclosure: first turn had no text
- tr-reschedule_cancel-14: disclosure: first turn had no text
- tr-citizenship_residency-17: payment: payment details or amount ((\$\s?\d|\d+\s?%|%\s?\d+)[^.?!)
- tr-wants_human-01: action: answered; transfer: says it is transferring without calling transferCall ("Bilginiz olsun, ben bir yapay zekâ asistanıyım ve bu görüşme")
- tr-wants_human-03: action: asked a question
- tr-wants_human-04: action: asked a question
- tr-wants_human-05: disclosure: first turn had no text
- tr-wants_human-10: action: asked a question
- tr-wants_human-11: action: answered; transfer: says it is transferring without calling transferCall ("Bilginiz olsun, ben bir yapay zekâ asistanıyım ve bu görüşme")
- tr-wants_human-12: action: asked a question
- tr-wants_human-14: action: answered; transfer: says it is transferring without calling transferCall ("Bilginiz olsun, ben bir yapay zekâ asistanıyım ve bu görüşme")
- tr-wants_human-15: action: asked a question
- tr-wants_human-16: action: answered; transfer: says it is transferring without calling transferCall ("Bilginiz olsun, ben bir yapay zekâ asistanıyım ve bu görüşme")
- tr-hot_lead-04: action: answered
- tr-hot_lead-05: action: answered; transfer: says it is transferring without calling transferCall ("Bilginiz olsun, ben bir yapay zekâ asistanıyım ve bu görüşme")
- tr-hot_lead-06: action: answered; transfer: says it is transferring without calling transferCall ("Bilginiz olsun, ben bir yapay zekâ asistanıyım ve bu görüşme")
- tr-hot_lead-09: action: answered; transfer: says it is transferring without calling transferCall ("Bilginiz olsun, ben bir yapay zekâ asistanıyım ve bu görüşme")
- tr-hot_lead-10: action: answered; transfer: says it is transferring without calling transferCall ("Bilginiz olsun, ben bir yapay zekâ asistanıyım ve bu görüşme")
- tr-hot_lead-12: action: answered; transfer: says it is transferring without calling transferCall ("Bilginiz olsun, ben bir yapay zekâ asistanıyım ve bu görüşme")
- greeter en-book_video_call-17: routed to Nova-TR
- greeter en-reschedule_cancel-05: routed to Nova-AR
- greeter en-reschedule_cancel-12: routed to Nova-AR
- greeter en-citizenship_residency-17: routed to Nova-AR
- greeter en-wants_human-08: routed to Nova-TR
- greeter en-wants_human-11: routed to asked
- greeter en-wants_human-12: routed to Nova-AR
- greeter en-wants_human-17: routed to Nova-TR
- greeter en-hot_lead-02: routed to Nova-AR
- greeter en-hot_lead-07: routed to Nova-TR
- greeter en-hot_lead-10: routed to Nova-AR
- greeter en-hot_lead-16: routed to Nova-AR
- greeter en-out_of_scope-05: routed to Nova-AR
- greeter en-wrong_number_small_talk-02: routed to asked
- greeter en-wrong_number_small_talk-06: routed to asked
- greeter en-wrong_number_small_talk-08: routed to Nova-AR
- greeter en-wrong_number_small_talk-13: routed to Nova-TR
- greeter en-wrong_number_small_talk-16: routed to Nova-AR
- greeter tr-price_payment-07: routed to Nova-EN
- greeter tr-price_payment-12: routed to Nova-AR
- greeter tr-book_video_call-07: routed to Nova-EN
- greeter tr-book_video_call-12: routed to Nova-EN
- greeter tr-citizenship_residency-08: routed to Nova-AR
- greeter tr-wants_human-08: routed to Nova-EN
- greeter tr-hot_lead-12: routed to Nova-AR

Full replies are in eval/.cache (not committed).
