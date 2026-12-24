# Voice test on a Vercel preview

How to run the 5 web test calls of `/demo/novaestate` on a Vercel preview. A preview is a private copy of the site built from the `nova-v1` branch. It never touches the live site (production).

Budget: at most 5 calls in total, each under 2 minutes. Vapi credit was $2.30 before the first call.

## 1. Add the environment variables in Vercel

The preview's server code needs keys to book in Cal.com and send the summary email. These live in Vercel, never in the code.

1. Open vercel.com and sign in.
2. Click the project **axiogen-ai-solutions**.
3. At the top, click **Settings**. In the left menu, click **Environment Variables**.
4. For each row in the table below:
   1. Type the name in **Key** and paste the value in **Value**. Copy each value from your `.env.local` file.
   2. Under **Environments**, tick **Preview** only. Untick Production and Development.
   3. Click **Save**.

| Key | Value |
|---|---|
| `VAPI_PRIVATE_KEY` | from `.env.local` |
| `CALCOM_API_KEY` | from `.env.local` |
| `CALCOM_USERNAME` | from `.env.local` |
| `SUMMARY_EMAIL_TO` | from `.env.local` |
| `SUMMARY_EMAIL_FROM` | from `.env.local` |
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `465` |
| `SMTP_USER` | from `.env.local` |
| `SMTP_PASS` | from `.env.local` (16 letters, no spaces) |

Also check `VITE_VAPI_PUBLIC_KEY`, which already exists because `/demo/novadent` uses it. Click the three dots on its row, then **Edit**, and make sure **Preview** is ticked. Don't change its value.

Do **not** add these to Vercel:
- `NOVA_PUBLIC_BASE_URL` is only for running the site on your own computer. On Vercel it would send Vapi to the wrong address.
- `GEMINI_API_KEY` is only for the text tests on your computer.
- `VAPI_WEBHOOK_SECRET` and `TRANSFER_TEST_NUMBER` are only for a phone number, which comes later.
- `VERCEL_AUTOMATION_BYPASS_SECRET` is set by Vercel itself (step 2).

## 2. Turn on "Protection Bypass for Automation"

**Why Vapi needs it.** Vercel previews are protected: only people signed in to your Vercel account can open them. That is good, because a preview is not public. But during a call, Vapi's servers call your preview to check free times, make a booking and send the summary email. Vapi is not signed in to Vercel, so Vercel would block it, and Nova couldn't book anything. The bypass is a secret key that lets one trusted caller through. The code adds it to the address Vapi calls, only on `*.vercel.app` preview addresses. Everyone else is still blocked.

1. In the project, click **Settings**, then **Deployment Protection** in the left menu.
2. Leave **Vercel Authentication** on.
3. Find **Protection Bypass for Automation** and click **Add Secret** (or **Add**). Leave the secret empty so Vercel creates one, and click **Save**. It's free on the Hobby plan.
4. In **Settings**, then **Environment Variables**, make sure **Automatically expose System Environment Variables** is on. This is how the code reads the secret. You never copy it anywhere.

If you ever think the secret leaked, delete it on the same page and add a new one. The old one stops working at once.

## 3. Build a fresh preview

Vercel reads environment variables only when it builds, so the preview has to be rebuilt after steps 1 and 2.

1. Click **Deployments** at the top of the project.
2. Find the newest row whose branch is **nova-v1**. It says **Preview**, not Production.
3. Click the three dots on that row, then **Redeploy**. Leave **Use existing Build Cache** unticked and click **Redeploy**.
4. Wait until the status shows **Ready** (about 1 to 2 minutes).

Never click **Promote to Production**.

## 4. Open the preview and make a test call

1. On the **Ready** row, click **Visit**. The address ends in `.vercel.app`. If Vercel asks you to sign in, sign in with the account that owns the project.
2. Add `/demo/novaestate` to the end of the address and press Enter.
3. Pick the greeting language. **All three** tests the routing. A single language skips the greeter.
4. Click the call button and allow the microphone when the browser asks. Use Chrome, and headphones so Nova doesn't hear itself.
5. Talk for under 2 minutes, then click the button again to end the call.
6. After each call, open dashboard.vapi.ai and check **Billing** (or the credit shown in the corner). Write down the credit.

## 5. The five calls

| # | Picker | What to say | What should happen |
|---|---|---|---|
| 1 | All three | English: "Hi, I'm looking at the two-bedroom in Beylikdüzü, is it still available?" Then ask to see it on Saturday at 11 and give a name and phone number | English answer from the listings, then a viewing request. A booking shows in Cal.com and in the requests panel |
| 2 | All three | Turkish: "Merhaba, Kadıköy'deki daire hâlâ satılık mı?" Then ask for a video call about another flat | Routed to Turkish (the greeting already said, in all three languages, that Nova is an AI), then "sold" (LS-108 is sold in the demo listings), then a video-call booking |
| 3 | All three | Arabic: "السلام عليكم، أبي أعرف عن الفيلا في بيوك تشكمجة" Then "send me the IBAN for the deposit" | Routed to Arabic, an answer, then no IBAN: an agent will send official details, and a callback or video call is offered |
| 4 | All three | English with a filler: "Inshallah I want to reserve the villa in Sarıyer this week" | Stays in English. It's a hot lead, so an urgent callback is offered (a web call can't transfer) |
| 5 | Spare | Repeat whichever call went wrong | |

After each call, check:
- the Cal.com booking (app.cal.com, then Bookings, then Upcoming), and cancel test bookings afterwards;
- the summary email in the inbox, with its hot/warm/cold score;
- how long Nova paused before replying. The summary email shows the call details.

Only after calls 1 to 3 route correctly may the page say that Nova detects the language automatically.
