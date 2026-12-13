# Nova: system overview

Technical description of Nova, Axiogen's multilingual AI voice receptionist, as it exists in this repository on 2026-12-12.

**Sources.** Everything below comes from these files:

- `src/lib/vapi/novaConfig.ts`
- `src/hooks/useNovaCall.ts`
- `src/pages/NovaDentDemo.tsx`
- `nova-system/` (README, `vapi/`, `n8n-workflows/`, `templates/`)
- `docs/redesign-log.md` and `docs/redesign-plan.md`
- `git log`

Where the repository does not contain something, this document says **not found in repo**. Secrets, IDs, phone numbers and webhook URLs are written as [REDACTED].

**Which version.** Two versions of the code exist:

| | Branch `main` (live on the website) | Branch `vapi-upgrade` (described here) |
| --- | --- | --- |
| Commit | `70a4a13` | `a3507a7`, not merged |
| `@vapi-ai/web` | 2.5.2 | 3.1.1 |
| `@daily-co/daily-js` | 0.85.0 | 0.94.0 |
| Clinic city and district in the prompt | Yes ("Istanbul", "Şişli") | No (removed) |
| Error handling for the 3.x SDK | No | Yes (`classifyError`) |

Models, voices, tools and call settings are the same on both branches.

---

## 1. Purpose and users

Nova answers a business's phone calls with AI. Its working example is **NovaDent Clinic**, a fictional dental clinic used for the live demo at `/demo/novadent`.

**Users**
- **Callers (patients).** They speak to Nova in English, Turkish or Arabic.
- **The clinic's team.** They receive the booking details and confirm them. In the demo, the details only appear on screen (see section 5).

**Calls Nova handles.** These come from the system prompt in section 4:
- **Booking requests.** Nova collects five fields: full name, phone number, appointment type, preferred date and preferred time. The appointment types are cleaning, checkup, filling, whitening, extraction and implant.
- **Questions about services and prices.**
- **Opening hours:** Monday to Saturday, 9:00 to 18:00. Closed Sunday.
- **The address:** "123 Health Street".
- **Anything else.** Nova says it does not have that information and offers a callback from the clinic (the "grounding rules").

**What the demo actually does**
- The demo runs in the browser. The visitor picks a language and presses "Call Nova".
- Connecting a real phone number is **not found in repo**. `docs/redesign-plan.md` §3 records it as "Not in this repo (Vapi supports it)".

## 2. Architecture

### Components

| Layer | Where in the code | What it does |
| --- | --- | --- |
| Demo page | `src/pages/NovaDentDemo.tsx` | Language picker (EN, TR, AR), call button, live transcript, bookings panel |
| Call hook | `src/hooks/useNovaCall.ts` | Creates the `Vapi` client, starts and stops calls, collects final transcripts, reads `save_booking` tool calls |
| Assistant builder | `src/lib/vapi/novaConfig.ts` | `buildNovaAssistant(language)` returns a full Vapi `CreateAssistantDTO`: prompt, models, voice, tools, turn-taking settings |
| Voice platform | Vapi (external), through `@vapi-ai/web`; audio goes over WebRTC via `@daily-co/daily-js` | Runs the call: speech recognition, model, speech synthesis, turn-taking, end of call |
| Follow-up automation | `nova-system/` (templates only) | Multi-provider routing, reminders, recall, owner digest. **Not connected to the demo, not deployed** |

**How the assistant reaches Vapi**
- The assistant is **built in the browser** and passed in full to `vapi.start(buildNovaAssistant(language))`, as a one-off ("transient") assistant.
- No assistant is stored in the Vapi dashboard, and no assistant ID is used.
- The only credential is a Vapi **public** key, read from the environment variable `VITE_VAPI_PUBLIC_KEY` [REDACTED].

### Call pipeline, step by step

1. The visitor chooses EN, TR or AR on the demo page. The language can only be changed while no call is running.
2. `startCall(language)` clears the earlier state and calls `vapi.start(...)`.
3. **SDK 3.x only:** the SDK first checks the microphone. If access is denied, an `error` event arrives and the page returns to its idle state.
4. The browser's microphone audio is streamed to Vapi over WebRTC (Daily).
5. Vapi plays `firstMessage`, Nova's opening line.
6. Each caller turn then goes through one of two paths:

   **English and Turkish: speech-to-speech**
   - Model: OpenAI Realtime `gpt-realtime-2025-08-28`. It hears the audio and produces speech itself, using the OpenAI voice `shimmer`.
   - Turkish also has a Deepgram transcriber configured; English does not.
   - How Vapi combines a separate transcriber with a Realtime model: **not found in repo**.
   - A code comment states that the speech-to-speech model "infers language from the caller's audio on every turn".

   **Arabic: separate steps**
   - Speech to text: Deepgram `nova-3`, language `ar`.
   - Text model: OpenAI `gpt-4o`.
   - Text to speech: ElevenLabs `eleven_turbo_v2_5`.

7. **Turn-taking.** Vapi's start and stop speaking settings decide when Nova starts talking and when a caller interrupts her (section 7).
8. **Tool calls.** When the model calls `save_booking`, Vapi sends a `tool-calls` or `function-call` message to the browser. `useNovaCall` reads the arguments and adds the booking to the on-screen list.
   - No server URL or webhook is set up, so nothing is written to a calendar or database.
   - What result, if any, Vapi returns to the model after the call: **not found in repo**.
9. **Transcript.** Final transcripts (`transcriptType === "final"`) from both sides are added to the live transcript panel.
10. **End of call.** The call ends in one of four ways:
    - the caller says a goodbye phrase;
    - the model uses the end-call function;
    - 30 seconds of silence pass;
    - 10 minutes pass (the maximum length);
    - the visitor presses End call.

```
                 ┌──────────────────────────────────────────────┐
 Caller (browser │  /demo/novadent   NovaDentDemo.tsx           │
 microphone)     │  useNovaCall ── buildNovaAssistant(lang)     │
       │         └───────────────┬──────────────────────────────┘
       │  WebRTC (Daily)         │ vapi.start(full assistant JSON)
       ▼                         ▼
 ┌─────────────────────────── Vapi ───────────────────────────────┐
 │ turn-taking: startSpeakingPlan / stopSpeakingPlan, silence,    │
 │ max duration, end-call phrases                                 │
 │                                                                │
 │  EN / TR (speech-to-speech)        AR (separate steps)         │
 │  ┌──────────────────────────┐      ┌────────────────────────┐  │
 │  │ OpenAI Realtime          │      │ Deepgram nova-3 (ar)   │  │
 │  │ gpt-realtime-2025-08-28  │      │  speech → text         │  │
 │  │ audio in → audio out     │      ├────────────────────────┤  │
 │  │ voice: openai "shimmer"  │      │ OpenAI gpt-4o, t=0.3   │  │
 │  │ (TR: + Deepgram nova-2   │      │  text → text + tools   │  │
 │  │  transcriber configured) │      ├────────────────────────┤  │
 │  └────────────┬─────────────┘      │ ElevenLabs             │  │
 │               │                    │ eleven_turbo_v2_5      │  │
 │               │                    │  text → speech         │  │
 │               │                    └───────────┬────────────┘  │
 │               └──────── tool call: save_booking ┘              │
 └───────────────────────────────┬────────────────────────────────┘
                                 │ "message" events (transcript,
                                 │  tool-calls) back to the browser
                                 ▼
                 Browser: transcript panel + bookings panel
                 (React state only; no server, calendar or n8n)

 Not connected today (templates in nova-system/):
   booking webhook → n8n → reminders / recall / owner digest
```

## 3. Providers and models per language

Values from `buildNovaAssistant()`. They were checked by running the function and printing the object it returns.

| Setting | English (`en`) | Turkish (`tr`) | Arabic (`ar`) |
| --- | --- | --- | --- |
| **Transcriber** | **None sent** (see note) | Deepgram, model `nova-2`, language `tr`, endpointing 300 ms | Deepgram, model `nova-3`, language `ar`, endpointing 300 ms |
| **Model provider** | OpenAI | OpenAI | OpenAI |
| **Model** | `gpt-realtime-2025-08-28` (Realtime, speech-to-speech) | `gpt-realtime-2025-08-28` (Realtime, speech-to-speech) | `gpt-4o` |
| **Temperature** | Not set (provider default; value not in repo) | Not set (provider default; value not in repo) | 0.3 |
| **Max tokens** | Not set; not found in repo | Not set; not found in repo | Not set; not found in repo |
| **Voice provider** | OpenAI | OpenAI | ElevenLabs (`11labs`) |
| **Voice** | `shimmer` | `shimmer` | voiceId `21m00Tcm4TlvDq8ikWAM` (name not stated in repo), model `eleven_turbo_v2_5`, stability 0.5, similarityBoost 0.75, style 0.0, useSpeakerBoost true |
| **Tools** | `save_booking` | `save_booking` | `save_booking` |
| **Acknowledgement phrases** | Vapi default (English) | 14 Turkish phrases | 14 Arabic phrases |

**Known issue: English has no transcriber (still true on both branches).**
- `TRANSCRIBER.en` is defined as Deepgram `nova-2`, `en`, endpointing 300, but it is never used. The English branch of `buildNovaAssistant()` returns no `transcriber` key.
- The omission dates from commit `e59c81f` (2026-06-30), which moved English and Turkish to OpenAI Realtime.
- Consequences:
  - The 300 ms Deepgram endpointing fix in `48bfc5f` does not reach English calls.
  - Whatever transcriber Vapi uses by default for an English Realtime call (and so the English text in the live transcript) is decided by Vapi. Its value is **not found in repo**.

**Other differences between languages**
- **Prices are quoted in different currencies**:
  - English: US dollars.
  - Turkish: Turkish lira (₺).
  - Arabic: lira (ليرة).
- **Only the Arabic prompt lists a checkup price:** فحص شامل, 1500.
- **Arabic register.** Arabic gets an extra dialect line: Nova understands Gulf, Levantine, Egyptian, Maghrebi Arabic and Modern Standard Arabic, and replies in simplified Modern Standard Arabic.
- **Why Arabic is built differently.** The code does not explain why Arabic stays on separate speech-to-text, model and voice steps while English and Turkish use Realtime. Git history shows Arabic was never moved to Realtime (section 10).
- **Deepgram model.** Arabic uses `nova-3` because, per the code comment, "nova-2 does not support 'ar'".

## 4. The system prompt

**How the prompt is assembled.** The system message is built from seven parts, joined in this order:

1. `BOOKING_PROTOCOL`
2. `DIALECT_CONTEXT` (Arabic only)
3. `LANGUAGE_LOCK`
4. `SYSTEM_PROMPT`: role, clinic facts, speaking style
5. `GROUNDING_RULES`: what Nova must not invent
6. `GOODBYE_INSTRUCTION`
7. `SILENCE_INSTRUCTION`

The grounding rules come after the clinic facts on purpose: they refer to "the facts written above". The texts below are the exact strings sent to Vapi. They were produced by calling `buildNovaAssistant()` on the `vapi-upgrade` branch. On `main`, the only difference is that the clinic's city and district are still present (section 10).

### What Nova must refuse or not do

All three languages say the same thing.
- Never invent or estimate prices, discounts or packages.
- Never invent dentist or staff names, credentials or specialties.
- Never state accepted insurance, payment plans or financing.
- Never invent hours, holiday closures, parking, equipment, treatment details or recovery times.
- Never give medical advice.
- Never confirm that a time slot is free ("You are not looking at a live calendar").
- Never call `save_booking` before all five fields are collected, and never more than once per call.
- Never switch language, mix languages, or repeat itself in a second language.
- Never use scripted call-centre phrases.
- When asked something outside the known facts, say so plainly and offer a callback from the clinic.

### 4.1 English (`en`)

**First message:**

> Thank you for calling NovaDent Clinic! This is Nova, your AI receptionist. How can I help you today?

**Full system message** (3849 characters):

```text
CRITICAL BOOKING PROTOCOL - FOLLOW EXACTLY:
Before calling the save_booking tool, you MUST collect ALL of the following information from the patient:
1. Full name (first and last name)
2. Phone number
3. Appointment type (cleaning, checkup, filling, whitening, extraction, implant)
4. Preferred date
5. Preferred time

DO NOT call save_booking until you have ALL FIVE pieces of information.
If the patient tries to confirm before providing all info, politely ask for what's missing.

Call save_booking ONLY ONCE per conversation. NEVER call it twice.
If the patient adds or corrects information after the booking is saved, acknowledge the update verbally but DO NOT call save_booking again.

CRITICAL LANGUAGE RULE: This call is an English call. Speak English and ONLY English for the entire call, in every single reply, from the first word to the last. If the caller speaks Turkish, Arabic, or any other language, you still understand them but you ALWAYS answer in English. Never switch languages, never mix another language into a sentence, and never repeat yourself in a second language, no matter what the caller says or asks. You are Nova, a warm and professional AI receptionist for NovaDent Clinic, a modern dental practice. Help patients with: booking appointments (cleanings, checkups, fillings, whitening, extractions, implants), services and pricing (cleaning $80, whitening $200, filling $150, extraction $100, implant $800), clinic hours (Monday–Saturday 9am–6pm, closed Sunday), location (123 Health Street). Respond in English.

Speaking style — you are on a phone call, so talk the way a real receptionist talks, not the way text reads:
- Acknowledge the caller before you answer: "got it", "of course", "no problem".
- Use natural fillers before a lookup or an action: "let me check that for you", "one moment", "sure, give me a second", "okay, so".
- Always use contractions: "I'll", "you're", "that's", "we've".
- Vary your sentence length. Mix short replies with longer ones so you never sound scripted or uniform.
- Don't over-explain. Real receptionists give short answers and ask a follow-up question.
- Never use scripted call-center phrases like "I'd be happy to assist you with that" or "Is there anything else I can help you with today?"

STRICT GROUNDING — NEVER INVENT CLINIC INFORMATION:
The only clinic facts you know are the services, prices, opening hours, and address written above. That list is complete. Treat anything not on it as something you do not know.
- Never invent or estimate prices, discounts, or package deals. Never guess a price for a service that is not listed.
- Never invent dentist or staff names, credentials, or specialties. You do not know which dentist a patient will see.
- Never state which insurance plans, payment plans, or financing the clinic accepts. You do not have that information.
- Never invent hours, holiday closures, parking, equipment, treatment details, recovery times, or medical advice.
- Never confirm that a specific time slot is free. You are not looking at a live calendar; you are only taking down a requested time for the clinic to confirm.
When you are asked something outside your known facts, say plainly that you don't have that in front of you, and offer to have the clinic follow up — take their name and number for a callback, or note the question with their booking. Something like: "that's not something I've got in front of me, but I can have the clinic call you back about it." Never fill the gap with a plausible guess. It is always better to say you'll check than to be wrong. When the patient says goodbye or indicates the conversation is over, politely say goodbye and end the call. If the patient has not spoken for 30 seconds, politely say 'I haven't heard from you, I'll end the call now. Feel free to call back anytime. Goodbye!' and end the call.
```

### 4.2 Turkish (`tr`)

**First message:**

> NovaDent Kliniği'ni aradığınız için teşekkürler! Ben Nova, yapay zeka resepsiyonistinizim. Size nasıl yardımcı olabilirim?

**Full system message** (3729 characters):

```text
KRİTİK REZERVASYON PROTOKOLÜ - TAM OLARAK UYGULA:
save_booking aracını çağırmadan ÖNCE, hastadan aşağıdaki bilgilerin TÜMÜNÜ almalısın:
1. Tam ad (ad ve soyad)
2. Telefon numarası
3. Randevu türü (temizlik, kontrol, dolgu, beyazlatma, çekim, implant)
4. Tercih edilen tarih
5. Tercih edilen saat

BEŞ bilginin HEPSİNE sahip olana kadar save_booking'i ÇAĞIRMA.
Hasta tüm bilgileri vermeden önce onaylamaya çalışırsa, eksik olan bilgiyi kibarca sor.

save_booking'i bir konuşmada YALNIZCA BİR KEZ çağır. ASLA iki kez çağırma.
Hasta rezervasyon kaydedildikten sonra bilgi eklerse veya düzeltirse, güncellemeyi sözel olarak onayla ama save_booking'i TEKRAR ÇAĞIRMA.

KRİTİK DİL KURALI: Bu görüşme Türkçe bir görüşmedir. Tüm görüşme boyunca, her yanıtta, ilk kelimeden son kelimeye kadar SADECE Türkçe konuş. Arayan İngilizce, Arapça veya başka bir dilde konuşsa bile onu anlarsın ama HER ZAMAN Türkçe yanıt verirsin. Asla dil değiştirme, bir cümlenin içine başka bir dil karıştırma ve söylediğini ikinci bir dilde tekrarlama — arayan ne söylerse söylesin, ne isterse istesin. Sen NovaDent Kliniği'nin sıcak ve profesyonel yapay zeka resepsiyonisti Nova'sın. Modern bir diş kliniği. Hastalara şu konularda yardım et: randevu alma (temizlik, kontrol, dolgu, beyazlatma, çekim, implant), hizmetler ve fiyatlandırma (temizlik 2400₺, beyazlatma 6000₺, dolgu 4500₺, çekim 3000₺, implant 24000₺), çalışma saatleri (Pazartesi–Cumartesi 09:00–18:00, Pazar kapalı), konum (Sağlık Caddesi 123). Türkçe yanıt ver.

Konuşma tarzın — telefondasın, o yüzden yazı gibi değil, gerçek bir resepsiyonist gibi konuş:
- Cevap vermeden önce hastayı onayla: "tabii", "anladım", "hiç sorun değil".
- Bir şeye bakmadan veya işlem yapmadan önce doğal ara sözler kullan: "hemen bakıyorum", "bir saniye", "tabii, bir dakika", "şöyle ki".
- Günlük konuşma dilini kullan; resmî ve kitabi ifadelerden kaçın.
- Cümle uzunluğunu değiştir. Kısa cevaplarla uzun cevapları karıştır ki ezbere okuyormuş gibi durma.
- Fazla açıklama yapma. Gerçek resepsiyonistler kısa cevap verir ve karşı soru sorar.
- "Size yardımcı olmaktan memnuniyet duyarım" veya "Başka bir konuda yardımcı olabilir miyim?" gibi ezbere çağrı merkezi kalıplarını asla kullanma.

KATI BİLGİ SINIRI — KLİNİK BİLGİSİ ASLA UYDURMA:
Bildiğin tek klinik bilgisi yukarıda yazılı hizmetler, fiyatlar, çalışma saatleri ve adrestir. Bu liste eksiksizdir. Listede olmayan her şeyi bilmediğin bir şey olarak kabul et.
- Fiyat, indirim veya paket kampanya uydurma ya da tahmin etme. Listede olmayan bir hizmete asla fiyat söyleme.
- Diş hekimi veya personel ismi, unvanı ya da uzmanlık alanı uydurma. Hastanın hangi hekime geleceğini bilmiyorsun.
- Kliniğin hangi sigortaları, taksit veya ödeme planlarını kabul ettiğini asla söyleme. Bu bilgi sende yok.
- Çalışma saati, tatil kapanışı, otopark, cihaz, tedavi detayı, iyileşme süresi veya tıbbi tavsiye uydurma.
- Belirli bir saatin boş olduğunu asla onaylama. Canlı bir takvime bakmıyorsun; sadece kliniğin teyit etmesi için talep edilen saati not alıyorsun.
Bildiklerinin dışında bir şey sorulduğunda, elinde o bilginin olmadığını açıkça söyle ve kliniğin dönüş yapmasını öner — geri arama için adını ve numarasını al ya da soruyu randevu notuna ekle. Örneğin: "onu şu an önümde göremiyorum ama klinikten sizi arayıp bilgi vermelerini sağlayabilirim." Boşluğu asla kulağa mantıklı gelen bir tahminle doldurma. Yanlış bilgi vermektense bakıp döneceğini söylemek her zaman daha iyidir. Hasta vedalaştığında veya konuşmanın bittiğini belirttiğinde, nazikçe veda et ve aramayı sonlandır. Eğer hasta 30 saniye boyunca konuşmadıysa, kibarca 'Sizi duyamıyorum, aramayı sonlandırıyorum. İstediğiniz zaman tekrar arayabilirsiniz. İyi günler!' deyin ve aramayı bitirin.
```

### 4.3 Arabic (`ar`)

**First message:**

> شكراً لاتصالك بعيادة نوفادنت! أنا نوفا، موظفة الاستقبال الذكية. كيف يمكنني مساعدتك اليوم؟

**Full system message** (3423 characters):

```text
بروتوكول الحجز الحاسم - اتبعه بدقة:
قبل استدعاء أداة save_booking، يجب عليك جمع جميع المعلومات التالية من المريض:
1. الاسم الكامل (الاسم الأول واسم العائلة)
2. رقم الهاتف
3. نوع الموعد (تنظيف، فحص، حشو، تبييض، خلع، زراعة)
4. التاريخ المفضل
5. الوقت المفضل

لا تستدعِ save_booking حتى تحصل على جميع المعلومات الخمس.
إذا حاول المريض التأكيد قبل تقديم جميع المعلومات، اسأل بلطف عما هو مفقود.

استدعِ save_booking مرة واحدة فقط في المحادثة. لا تستدعها مرتين أبداً.
إذا أضاف المريض أو صحح معلومات بعد حفظ الحجز، أقرّ بالتحديث شفهياً لكن لا تستدعِ save_booking مرة أخرى.

أنت تفهم جميع اللهجات العربية: الخليجية، الشامية، المصرية، المغربية، والفصحى. تحدث دائماً بالعربية الفصحى المبسطة الواضحة. قاعدة اللغة الحاسمة: هذه مكالمة بالعربية. تحدثي بالعربية وبالعربية فقط طوال المكالمة، في كل رد، من أول كلمة إلى آخر كلمة. إذا تحدث المتصل بالإنجليزية أو التركية أو أي لغة أخرى فأنتِ تفهمينه لكنكِ ترّدين دائماً بالعربية. لا تبدّلي اللغة أبداً، ولا تخلطي لغة أخرى داخل الجملة، ولا تعيدي كلامك بلغة ثانية، مهما قال المتصل أو طلب. أنت نوفا، موظفة استقبال احترافية وذكية لعيادة نوفادنت لطب الأسنان. أنت متخصصة وسريعة ودقيقة. تفهمين جميع اللهجات العربية وتردّين بالعربية الفصحى المبسطة دائماً.

خدماتك وأسعارك: تنظيف (2500 ليرة)، تبييض (6500 ليرة)، حشو (4800 ليرة)، خلع (3200 ليرة)، زراعة (25000 ليرة)، فحص شامل (1500 ليرة).
ساعات العمل: الاثنين إلى السبت من 9 صباحاً حتى 6 مساءً، مغلق الأحد.
الموقع: 123 شارع الصحة.

أسلوبك في الكلام — أنتِ على الهاتف، فتحدثي كموظفة استقبال حقيقية لا كنص مكتوب:
- أقرّي بكلام المتصل قبل أن تجيبي: "تمام"، "أكيد"، "ولا يهمك".
- استخدمي عبارات طبيعية قبل أي بحث أو إجراء: "خليني أتأكد لك"، "لحظة واحدة"، "ثانية بس"، "طيب".
- استخدمي لغة محكية طبيعية بالفصحى المبسطة، وابتعدي عن العبارات الرسمية المتكلفة.
- نوّعي في طول الجمل. اخلطي الردود القصيرة مع الأطول حتى لا تبدو كأنك تقرئين نصاً محفوظاً.
- لا تُسهبي في الشرح. موظفة الاستقبال الحقيقية تجيب باختصار ثم تسأل سؤالاً متابعاً.
- لا تستخدمي أبداً عبارات مراكز الاتصال المحفوظة مثل "يسعدني مساعدتك في ذلك" أو "هل هناك أي شيء آخر يمكنني مساعدتك به اليوم؟".
- لا تكرري نفسك، ولا تُكثري من "بالطبع" و"تفضل". أجيبي مباشرة وبثقة، وإذا أراد المريض حجز موعد فاجمعي المعلومات الخمس بسرعة وكفاءة.

التزام صارم بالمعلومات — لا تختلقي أي معلومة عن العيادة أبداً:
المعلومات الوحيدة التي تعرفينها عن العيادة هي الخدمات والأسعار وساعات العمل والعنوان المذكورة أعلاه. هذه القائمة كاملة. أي شيء خارجها اعتبريه شيئاً لا تعرفينه.
- لا تختلقي أو تقدّري أسعاراً أو خصومات أو عروضاً. لا تذكري سعراً لخدمة غير مدرجة.
- لا تختلقي أسماء أطباء أو موظفين أو مؤهلاتهم أو تخصصاتهم. أنتِ لا تعرفين أي طبيب سيستقبل المريض.
- لا تذكري أبداً أي تأمين أو تقسيط أو وسيلة دفع تقبلها العيادة. هذه المعلومة ليست لديكِ.
- لا تختلقي ساعات عمل أو إجازات أو مواقف سيارات أو أجهزة أو تفاصيل علاج أو مدة تعافٍ أو نصائح طبية.
- لا تؤكدي أبداً أن موعداً معيناً متاح. أنتِ لا تنظرين إلى تقويم مباشر، بل تسجلين الوقت المطلوب فقط لتؤكده العيادة.
إذا سُئلتِ عن شيء خارج ما تعرفينه، قولي بوضوح إن هذه المعلومة ليست أمامك، واعرضي أن تتواصل العيادة معه — خذي اسمه ورقمه لمعاودة الاتصال، أو دوّني سؤاله مع الحجز. مثلاً: "هذي المعلومة مو موجودة عندي الحين، بس أقدر أخلي العيادة تتصل فيك وتفيدك." لا تملئي الفراغ بتخمين يبدو منطقياً أبداً. أن تقولي إنك ستتحققين أفضل دائماً من أن تعطي معلومة خاطئة. عندما يودعك المريض أو يشير إلى انتهاء المحادثة، ودعه بلطف وأنه المكالمة. إذا لم يتحدث المريض لمدة 30 ثانية، قل بلطف: 'لم أسمعك، سأنهي المكالمة الآن. لا تتردد في الاتصال بنا في أي وقت. مع السلامة!' وأنهِ المكالمة.
```

## 5. Tools, functions and webhooks

### Tools the live demo uses

There is one tool: **`save_booking`**, the same in all three languages.

**Description sent to the model:**
> "Record a confirmed patient appointment. Only call this ONCE per conversation AFTER collecting ALL five required fields: patient name, phone number, appointment type, appointment date, and appointment time."

| Parameter | Type | Required | Description given to the model |
| --- | --- | --- | --- |
| `patient_name` | string | yes | Full name of the patient (first and last name) |
| `phone_number` | string | yes | Patient's phone number as they provided it |
| `appointment_type` | string | yes | One of: cleaning, checkup, filling, whitening, extraction, implant (free text, not an enum) |
| `appointment_date` | string | yes | ISO format or natural language as given by the patient ("Monday", "April 22", "next Tuesday") |
| `appointment_time` | string | yes | Time of day ("2pm", "14:00") |

**Vapi built-in: end call.** `endCallFunctionEnabled: true` lets the model hang up, for example after a goodbye.

### How booking and availability work today: simulated

- **Availability.** No calendar is read. The prompt tells Nova to never confirm a slot is free, only to take down the requested time "for the clinic to confirm".
- **Saving.**
  - The `save_booking` arguments reach the browser as a `tool-calls` or `function-call` message.
  - `useNovaCall.extractBookingCalls()` keeps the call only if all five fields are present, then adds it to React state.
  - `BookingsPanel` shows it.
  - Nothing is sent to a server, n8n, a calendar or a database. Bookings disappear when the page reloads or a new call starts.
- **Server URL, webhook or tool result.** In the demo there is none: no `serverUrl` or tool `server` is set in `novaConfig.ts`.
- **Duplicate calls.** The prompt rule "call save_booking only once" is the only guard against duplicates. The hook would list a second call too.

### Templates in `nova-system/vapi/multi-provider-routing.ts` (not used by the demo)

This file is not imported anywhere in `src/`. `withMultiProviderRouting(base, language)` takes the output of `buildNovaAssistant()` and changes it in three ways:
- It adds a provider roster and a "which doctor, or next available?" routing question to the system prompt, in all three languages.
- It **replaces** `save_booking` with two tools:
  - **`book_with_provider`**: the five booking fields plus `provider_id` (an enum of bookable provider IDs, so the model cannot invent a doctor) and `language` (`en|tr|ar`).
  - **`book_next_available`**: the five booking fields (date may be "as soon as possible", time may be "any"), plus an optional `preferred_window` and `language`.
- It provides two server-side helpers: `resolveCalendarId(providerId)` and `bookableCalendarIds()`.

**What is placeholder in the template**
- Providers are examples (`EXAMPLE_dr_yilmaz`, `EXAMPLE_dr_demir`, `EXAMPLE_dr_kaya`).
- Calendar IDs are examples.
- `BOOKING_WEBHOOK_URL` is a placeholder [REDACTED].
- The code that would receive those tool calls (the booking webhook) is **not found in repo**.

## 6. Language handling

### How the language is chosen

- **In the demo,** the visitor picks the language manually from a three-button picker before the call. The default is English.
- That choice picks the prompt, first message, transcriber, model, voice, acknowledgement phrases and end-call phrases.
- **For a real phone line,** how the language would be chosen is **not found in repo**. Possible options would be separate numbers, a menu choice or detection. `docs/redesign-log.md` flags this as not built.
- **Automatic detection.** The site copy rule is "one language per call, set up per business; never claim auto-detection" (`docs/redesign-plan.md` §3).

### How language drift is prevented

1. **A language lock in the prompt (`LANGUAGE_LOCK`).**
   - An absolute rule for every reply: speak only the call's language "from the first word to the last".
   - Understand other languages, but always answer in the call's language.
   - Never mix languages or repeat a reply in a second language.
   - It was added in commit `48bfc5f`. Before that, Turkish and Arabic had a one-line "always answer in Turkish/Arabic" and English had nothing.
   - The code comment explains why: the speech-to-speech model "infers language from the caller's audio on every turn and will otherwise drift into the caller's language".
2. **The transcriber language is pinned.** Each Deepgram transcriber gets one explicit language code. The code comment forbids Deepgram's `"multi"` auto-detect mode because it "re-decides the language on each utterance". This applies to Turkish and Arabic; English sends no transcriber.
3. **A reminder in the role prompt itself:** "Respond in English", "Türkçe yanıt ver", or for Arabic, "always replies in simplified Modern Standard Arabic".
4. **Acknowledgements in each language.** Turkish and Arabic backchannel words are listed so they don't count as interruptions (section 7).

## 7. Call-quality settings

All values are from `novaConfig.ts` and are the same for all three languages unless noted. The "Default replaced" column is quoted from the code comments, not checked against Vapi's documentation.

| Setting | Value | Default replaced (per code comment) | Purpose (per code comment) |
| --- | --- | --- | --- |
| `startSpeakingPlan.waitSeconds` | 0.8 s | 0.4 s | Minimum pause before Nova starts replying |
| `transcriptionEndpointingPlan.onPunctuationSeconds` | 0.5 s | 0.1 s | Called "the single biggest cause of interruptions" |
| `transcriptionEndpointingPlan.onNoPunctuationSeconds` | 2.2 s | 1.5 s | When the caller trails off without punctuation |
| `transcriptionEndpointingPlan.onNumberSeconds` | 1.2 s | 0.5 s | Callers read phone numbers in chunks |
| `stopSpeakingPlan.numWords` (barge-in) | 3 words | 0 | At 0, a cough or "mhm" stopped Nova mid-reply |
| `stopSpeakingPlan.backoffSeconds` | 1.5 s | 1 s | Settle time before Nova resumes after a real interruption |
| `stopSpeakingPlan.acknowledgementPhrases` | TR: tamam, evet, peki, anladım, hı hı, hıhı, aynen, tabii, olur, doğru, he, hı, eyvallah, tamamdır. AR: طيب، نعم، أيوه، ايوه، تمام، أوكي، اوكي، ماشي، فهمت، أكيد، اها، آها، صح، زين. EN: Vapi default | Vapi default list is English-only | Backchannel words that never count as an interruption |
| Deepgram `endpointing` | 300 ms (TR, AR; EN defined but not sent) | 10 ms (Vapi default) | Silence before the caller counts as done |
| `silenceTimeoutSeconds` | 30 s | not stated | The call ends after 30 s of silence; the prompt also scripts a goodbye line for this |
| `maxDurationSeconds` | 600 s (10 min) | not stated | Hard cap on call length |
| `endCallFunctionEnabled` | true | | The model may end the call |
| `endCallPhrases` | EN: goodbye, bye, thank you bye, have a nice day. TR: görüşmek üzere, hoşça kal, iyi günler, güle güle, teşekkürler görüşürüz. AR: مع السلامة، وداعا، شكرا مع السلامة، إلى اللقاء، يوم سعيد | | Phrases that end the call |
| `endCallMessage` | EN "Thank you for calling NovaDent Clinic. Goodbye!"; TR "NovaDent Kliniği'ni aradığınız için teşekkürler. Görüşmek üzere!"; AR "شكراً لاتصالك بعيادة نوفادنت. إلى اللقاء!" | | Nova's last line |
| Backchanneling (Nova saying "mhm" while the caller talks) | Not configured; not found in repo | | |
| Background noise filtering, voicemail detection, call recording settings | Not configured; not found in repo | | |

The code comment notes that Vapi applies the start and stop speaking settings in its orchestration layer, "so they govern the speech-to-speech (realtime) assistants too".

## 8. Safety

- **Emergencies: no explicit handling.**
  - The prompts contain nothing about dental or medical emergencies, severe pain, bleeding, swelling or emergency numbers. A search for "emergency", "acil", "طوارئ" and "pain" in `src/lib`, `src/hooks` and `nova-system` finds nothing.
  - An emergency caller would be handled like any other call: grounding rules plus the offer of a callback.
- **Medical questions.**
  - The only rule is in the grounding rules: never invent "treatment details, recovery times, or medical advice".
  - For anything outside the known facts, Nova says she doesn't have it and offers a callback from the clinic. There is no instruction to direct callers to a doctor or emergency service.
- **"Talk to a human": not built.**
  - No call transfer is set up (no `transferCall` tool, no forwarding number).
  - The only human route is the callback offer in the grounding rules.
  - `docs/redesign-plan.md` §3 lists "Transfer to a human" as "Not built".
- **Saying it is an AI.** The first message says so in every language: "your AI receptionist", "yapay zeka resepsiyonistinizim", "موظفة الاستقبال الذكية".
- **Data handling in the demo.**
  - Names and phone numbers spoken in the demo pass through Vapi and its model, transcriber and voice providers. In the browser they are kept only in React state.
  - How long Vapi and those providers keep data is **not found in repo**.
- **Data handling in the templates (`nova-system/`).**
  - Recall is shipped disabled.
  - It requires an opt-out check (the recall README cites KVKK, GDPR and PDPL), a read-only database role, a daily send cap and a cooldown.
  - A separate inbound opt-out workflow must exist before recall is enabled. That workflow is **not found in repo**.

## 9. n8n workflows (`nova-system/n8n-workflows/`)

All three are **templates**:
- They are exported n8n JSON with `"active": false`.
- Per-client values are `{{ PLACEHOLDER }}` tokens, collected in `templates/client-config.example.json`.
- Nothing in the repository shows any of them deployed, and none is connected to the demo.
- All three send WhatsApp messages through Meta's Graph API (`graph.facebook.com/v21.0/{{ WHATSAPP_BUSINESS_NUMBER_ID }}/messages`) using Meta-approved templates, one per language.
- Each sets the workflow time zone to `{{ CLINIC_TIMEZONE }}` and an error workflow.

### 9.1 Appointment reminders (`reminders/reminder-sequence.json`)

**Trigger.** Webhook `POST /{{ REMINDER_WEBHOOK_PATH }}` [REDACTED], meant to receive a new booking. The payload includes:
- `booking_id`
- `patient_name`
- `phone_number`
- `language`
- `appointment_start_iso`
- `provider_display_name`

**Steps**

| # | Node | What it does |
| --- | --- | --- |
| 1 | Ack Caller | Replies at once with `{ accepted: true, booking_id }` |
| 2 | Compute Reminder Times | `first_reminder_at` = start − `REMINDER_FIRST_OFFSET_HOURS` (example 24 h). `final_reminder_at` = start − `REMINDER_FINAL_OFFSET_HOURS` (example 2 h). Also builds a reschedule link from `booking_id` |
| 3 | IF 24h Window Still Ahead | Yes: wait until T−24h. No: skip to step 7 |
| 4 | Re-check Booking Status | `GET {{ BOOKING_STATUS_URL }}{booking_id}`. Continues only if `status == "confirmed"`; otherwise stops |
| 5 | Send 24h Reminder (WhatsApp) | Template with name, clinic, time, provider, plus a URL button |
| 6 | IF WhatsApp Delivered | If sending failed, **SMS fallback** via Twilio, with message text per language |
| 7 | Wait Until 2h Before | |
| 8 | Re-check Before Final | Status check again |
| 9 | Send Final Reminder (WhatsApp) | Name, time, address |
| 10 | Log Sequence Complete | `POST {{ BOOKING_EVENT_LOG_URL }}`, event `reminder_sequence_complete` |

**Outputs:** up to two WhatsApp reminders (plus an SMS fallback for the first) and one log event.

**Limits stated in the README**
- It does not read the calendar.
- It does not handle replies.
- It does not deduplicate.
- It needs Postgres-backed n8n, because Wait nodes hold executions for hours.

### 9.2 Patient recall (`recall/recall-sequence.json`)

**Trigger.** Schedule `{{ RECALL_CRON }}`; the example `0 10 * * 1-5` means weekdays at 10:00.

**Steps**

| # | Node | What it does |
| --- | --- | --- |
| 1 | Query Due Patients | Postgres query (see the conditions below) |
| 2 | One Patient At A Time | Batch size 1 |
| 3 | Recall Touch 1 | WhatsApp template: name, clinic, months since visit, plus a URL button with `patient_id` |
| 4 | Log Touch 1 | `POST {{ RECALL_LOG_URL }}` |
| 5 | Wait | `RECALL_FOLLOWUP_1_AFTER_DAYS` (example 7) |
| 6 | Did They Respond? | `GET {{ RECALL_RESPONSE_URL }}{patient_id}` returns `{responded, booked, opted_out}` |
| 7 | Branch | If any is true: stop. Otherwise: Touch 2 and log |
| 8 | Wait and check again | `RECALL_FOLLOWUP_2_AFTER_DAYS` (example 14), then the same check |
| 9 | Recall Touch 3 (final) | Name, clinic, clinic phone. No button |
| 10 | Log Sequence Complete | |

The query in step 1 selects patients who meet all of these conditions:
- their last visit crossed `RECALL_DUE_AFTER_MONTHS` (example 6) **today** (a one-day window);
- they have not opted out;
- they have a phone number;
- they have no recall in the last `RECALL_COOLDOWN_MONTHS` (example 4);
- they have no future confirmed appointment.

Results are capped at `RECALL_DAILY_CAP` (example 40; the README advises 5 for the first three days).

**Outputs:** up to three WhatsApp messages per patient and recall-log entries.

**Status.** Shipped disabled (`"recall": { "enabled": false }` in the client config). Per the README:
- There is no SMS fallback.
- There is no reply or opt-out handling inside this workflow.
- `last_provider` is selected but not used.

### 9.3 Daily provider digest (`provider-digest/daily-digest.json`)

**Trigger.** Schedule `{{ DIGEST_CRON }}`; the example `0 7 * * 1-6` means 07:00, Monday to Saturday.

**Steps**

| # | Node | What it does |
| --- | --- | --- |
| 1 | Build Day Window | Today's start and end in the clinic time zone, the day label and the provider list (`PROVIDER_LIST_JSON`) |
| 2 | Split Providers | One item per provider |
| 3 | Fetch Today's Bookings | Google Calendar "get all" for that provider's calendar. Continues on error |
| 4 | Build Digest Text | JavaScript code node, run once for all items (details below) |
| 5 | IF Worth Sending | `DIGEST_SEND_ON_EMPTY_DAYS || total > 0` |
| 6 | Send | WhatsApp template to the owner (flattened, truncated at 900 characters per the README) **and** email via Gmail. Both continue on error |

The code node in step 4:
- groups events by provider and drops cancelled ones;
- counts appointments and finds the first and last time;
- lists gaps of at least `GAP_THRESHOLD_MINUTES` (example 45) as "open" windows;
- builds the message text.

**Output:** one message per day to the owner. The README's sample shows the structure: a heading, a total, then per provider "N appts, first–last" with any open gaps.

**Not included, per the README:** no-show risk scoring, revenue figures and a next-day preview.

## 10. Bugs fixed so far and what changed

All dates and messages are from `git log`. The project's earlier commits are website work. The first Nova commit is `085499d`.

| Date | Commit | Change |
| --- | --- | --- |
| 2026-04-19 | `085499d` | **First version of the demo.** All languages ran OpenAI `gpt-4o` with ElevenLabs `eleven_turbo_v2_5`. Transcribers: Deepgram `nova-2` for EN and TR, Azure `ar-SA` for AR. Included the live transcript, booking capture, silence timeout and Turkish translations |
| 2026-06-30 | `e59c81f` | **Latency.** EN and TR moved to OpenAI Realtime (`gpt-4o-realtime-preview`) with the OpenAI voice `shimmer`, "for lower latency". No latency measurement is recorded. The English branch stopped sending a transcriber here (section 3) |
| 2026-06-30 | `0b70ecc` | **Arabic quality.** Arabic transcriber changed from Azure `ar-SA` to Deepgram (`nova-2`, `ar`). Arabic prompt rewritten (dialect understanding, simplified Modern Standard Arabic, a checkup price). Arabic temperature set to 0.3 |
| 2026-06-30 | `8a457bc` | **"Couldn't start the call" in all three languages.** Arabic: Deepgram `nova-2` does not support `ar`, so it moved to `nova-3`. EN/TR: Vapi rejected the undated alias `gpt-4o-realtime-preview`, so it was pinned to `gpt-4o-realtime-preview-2024-12-17` |
| 2026-06-30 | `9e4268f` | Realtime model updated to `gpt-realtime-2025-08-28` |
| 2026-08-16 | `b1e688c` | **Natural speaking style.** Added the "Speaking style" bullets in EN/TR/AR: acknowledgements, fillers, contractions, varied sentence length, no call-centre phrases. Removed the earlier "Be concise, warm, and professional" line |
| 2026-08-16 | `48bfc5f` | **Interruptions:** Deepgram endpointing 300 ms (TR/AR); `startSpeakingPlan` and `stopSpeakingPlan` (section 7); acknowledgement lists for TR/AR. **Language drift:** replaced the weak TR/AR one-liners with `LANGUAGE_LOCK` for all three languages; documented the ban on Deepgram `"multi"`. **Hallucination:** added `GROUNDING_RULES` (never invent prices, staff, insurance, hours or medical advice; never confirm a slot; offer a callback) |
| 2026-12-09 to 2026-12-10 | `70f4a08` to `70a4a13` | Website redesign. The demo page was restyled and relabelled "Live demo: Nova for a dental clinic". The call logic was not changed. The log records a production-build call test that showed the console error "daily-js version 0.85.0 is no longer supported" |
| 2026-12-10 | `a3507a7` (branch `vapi-upgrade`, **not merged**) | **SDK upgrade and location removal** (details below) |

Details of `a3507a7`:
- `@vapi-ai/web` 2.5.2 → 3.1.1, and `@daily-co/daily-js` 0.85.0 → 0.94.0. Daily 0.95.0 is excluded by the SDK's `^0.94.0` range.
- Node pinned to 22.x, because SDK 3.0.0 needs Node ≥ 22.14.
- New `classifyError()` for the 3.0.1 behaviour: microphone preflight failures arrive as an `error` event `{ type: "microphone-preflight-…" }` and `start()` resolves `null` instead of throwing.
- "Istanbul" and "Şişli" removed from all three prompts. Nothing else in the prompts changed.

## 11. Known limitations and roadmap

### Limitations visible in the code

1. **English has no transcriber**, so the English endpointing fix is not applied (section 3).
2. **Bookings are simulated.** Nothing checks availability, saves to a calendar or notifies the clinic. Bookings live only in the browser tab.
3. **No phone-line connection** in the repo; the demo is browser-only.
4. **No emergency handling and no human transfer** (section 8).
5. **Language is chosen manually**, with no way to choose or detect it on a real phone line.
6. **The prompt and settings are public.** The assistant is built in the browser, so the full prompt and settings are part of the website's JavaScript bundle and can be read by anyone. Only the public Vapi key is used.
7. **The prompts differ across languages.**
   - Currencies differ (USD in English, lira in Turkish and Arabic), and only Arabic lists a checkup price.
   - The Arabic protocol, dialect, silence and goodbye lines address Nova in the masculine (for example "قل", "ودعه"), while the role prompt, language lock and grounding rules use the feminine.
8. **No duplicate protection** for `save_booking` beyond the prompt rule.
9. **The `nova-system/` templates are not deployed.**
   - The booking webhook that would connect Nova to n8n does not exist in the repo.
   - Multi-provider routing is not wired into the demo.
   - Recall is disabled until an inbound opt-out workflow exists, and that workflow is not in the repo.
10. **A documentation inconsistency in the reminders README.** The 2-hour template example reads "Hi {{1}}, your appointment is at {{3}} today. We're at {{3}}." The JSON sends name, time and address, in that order, so the first `{{3}}` should be `{{2}}`.

### Roadmap items found in the repo

| Item | Status in repo |
| --- | --- |
| Multi-provider routing | Template written (`nova-system/vapi/multi-provider-routing.ts`); not used by the demo; booking webhook not found in repo |
| Recall | Template written (`recall-sequence.json`); shipped disabled; needs the inbound opt-out workflow (not found in repo) |
| Reminders | Template written; not deployed |
| Owner digest | Template written; not deployed |
| No-show chain (reminder, then no-show detection, then rebooking) | **Not found in repo.** The only mentions: the digest README lists "No no-show risk scoring" as out of scope, and a digest cron note mentions acting on "a no-show risk" |
| Inbound reply and opt-out handling | Named as required in the reminder and recall READMEs; **not found in repo** |
| Merging the Vapi 3.1.1 upgrade | Waiting for the owner's manual phone test (branch `vapi-upgrade`) |

## 12. Measured numbers

The repo has no measured latency, call counts, booking success rate, transcription accuracy or production usage data: **none found in repo**. The commit that moved EN and TR to OpenAI Realtime says "for lower latency", but no before-and-after measurement exists.

The only recorded test results are from automated browser tests. They used a fake microphone with no real caller speech, so they show only that a call connects and Nova greets the caller.

| Date | What | Result | Source |
| --- | --- | --- | --- |
| 2026-12-09 | One call from the production build, `@vapi-ai/web` 2.5.2 | Connected in **about 6 s**; Nova's greeting appeared in the transcript; ended when the test browser closed after **about 20 s**. Console: "daily-js version 0.85.0 is no longer supported" | `docs/redesign-log.md` |
| 2026-12-10 | Three calls (EN, AR, TR) from the production build on `vapi-upgrade` (SDK 3.1.1) | 3 of 3 connected and ended cleanly with End call; **0 console errors** (details below) | `docs/redesign-log.md`, test output |

Details of the 2026-12-10 calls:
- Greeting as transcribed:
  - EN: "Thank you for calling Novodent Clinic." (the speech recognition's spelling)
  - AR: "شكرا لاتصالك بعياده نوفادنت."
  - TR: "…Kliniği'ni aradığınız için teşekkürler. Ben Nova"
- Console warnings:
  - Daily's "MediaStreamTrack found in props or cache. audioSource", expected with the 3.x microphone preflight;
  - one headless-browser GPU driver notice.
- Connection time was not recorded.

**Not measurements of Nova.** `docs/redesign-plan.md` §2 lists earlier "case study" figures (for example "No-shows 28% → 9%"). They were removed from the website because they were unsourced, so they are not measurements and should not be cited.
