# Launch blockers

Fix these before the first paying client goes live.

1. **Move to Vercel Pro or another host before the first paying client.** The Hobby plan is for non-commercial use only, and its function limits and 1-hour logs are too tight for production calls.
2. **Real phone number.** Nothing is connected yet. Transfers only work on phone calls, and free Vapi numbers are US-only and can't transfer abroad (see [later.md](later.md)).
3. **Paid model credit.** Production runs on OpenAI through Vapi. Vapi credit must cover the expected minutes.
4. **Production model test.** The current pass rates come from Gemini. Run `eval/harness.ts --provider openai` once there is budget, and make real test calls in all three languages.
5. **Confirm language routing on real calls** before any page claims automatic language detection.
6. **KVKK.** Retention periods and the client's privacy notice agreed (see [privacy-and-retention.md](privacy-and-retention.md)).
7. **Cal.com API key renewal.** Keys expire; note the date.
8. **Native review** of the Arabic and Turkish prompts, greetings and page copy (`_TODO-REVIEW` in the locale files).
