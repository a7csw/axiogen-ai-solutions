# Later: phone number and WhatsApp

Neither is set up. Nothing here was bought or started.

## Phone number

- The phone path is built. The webhook answers Vapi's `assistant-request` with the phone squad, which includes `transferCall`. The transfer number comes from the environment.
- To connect a number in Vapi:
  1. Set its Server URL to `https://<host>/api/vapi/webhook?business=realestate-demo`.
  2. Add a credential that sends `VAPI_WEBHOOK_SECRET` as a Bearer token.
  3. Leave the number's assistant empty, so Vapi asks the server.
- Free Vapi numbers are US-only, inbound-only, and cannot transfer to numbers abroad. They are fine for testing the greeting and bookings, but not transfers to Türkiye. Don't claim one until you ask.
- Test the failure path first: with a wrong or unreachable `TRANSFER_TEST_NUMBER`, Nova should apologise, take the caller's name and number, and send an urgent callback request in the summary.

## WhatsApp (sending booking details to the team)

Requirements found so far:
- a Meta business portfolio;
- a phone number that is not already on WhatsApp;
- a display name;
- one approved "utility" message template.

Business verification isn't needed at low volume. Meta will likely ask for a payment method. Approximate cost per utility message from October 2026: Türkiye $0.0009, Saudi Arabia $0.0107, UAE $0.0157. Until then, the summary email is the channel.
