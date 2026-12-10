# Redesign decision log

Newest entries at the bottom. Each entry: what was decided, why.

## Phase 0: safety
- 2026-12-09: Scanned `nova-system/` for secrets before committing: only placeholder UUIDs (`00000000-…`) in `templates/client-config.example.json`. Committed snapshot on `main` as `ff4b387 chore: snapshot before redesign` (not pushed).
- `dist` was already in `.gitignore`; added `.npm-cache/`.
- Created branch `redesign-mono`. `.env.local` is gitignored via `*.local` and is never read or printed.

## Phase 1: skills (project scope)
- `frontend-design@claude-plugins-official`: installed with `claude plugin install … --scope project` (the `/plugin` slash command is interactive; the CLI equivalent was used).
- GSAP: `claude plugin marketplace add greensock/gsap-skills --scope project`, then `claude plugin install gsap-skills@gsap-skills --scope project` (core, timeline, scrolltrigger, plugins, react, performance, utils, frameworks).
- Hallmark: `npx skills add nutlope/hallmark --agent claude-code` → `.claude/skills/hallmark`.
- Emil Kowalski: `npx skills@latest add emilkowalski/skills --agent claude-code` → 23 skills in `.claude/skills/` (emil-design-eng, animate, choreograph, review-animations, fix-layout-shift, …).
- shadcn: `pnpm` is not installed, so used `npx skills add shadcn/ui --agent claude-code` (same package, different runner) → `.claude/skills/shadcn`, `migrate-radix-to-base`.
- No install failed. Skills were installed mid-session, so their SKILL.md files were read directly and applied.

## Phase 2: audit
- **Case studies: removed** (not relabelled). All five showed invented numeric outcomes and cited "pilot data" that does not exist; relabelling would keep invented numbers on the page. Routes redirect to `/`. See plan §2.
- **Capability honesty** (plan §3): the Nova config locks one language per call and never confirms a slot. So the site never says "switches language mid-call", "detects language", "checks availability" or "books into your calendar". Booking = "takes the booking details for your team to confirm". Delivery of details to the business (WhatsApp/email/digest) exists only as templates in `nova-system/` → phrased "can be set up". Human transfer is not built → only "can be discussed" in the FAQ.
- **Flag:** step 2 of "How Nova works" says Nova answers "in the caller's language" (your brief). In the codebase the language is chosen when the call starts (the demo has a language picker). For a real phone line, how the language is chosen (separate numbers, an IVR choice, or detection) is not built here. Copy says "in Arabic, English or Turkish, the language your callers use" and the step body says it is set up per business. Needs your confirmation.
- **Flag:** this repo has no real phone-line connection (the demo runs in the browser). The positioning "answers calls" is kept, as it is the product being sold.
- `public/audit/` (clinic "Patient Revenue Audit" static pages) was first left untouched, then deleted on your approval (see Approved decisions).
- `/demo/novadent` "See it in action" section removed: it showed mockups of reactivation, review and intake products that are not part of the offer.

## Phase 3: design system
- Palette exactly as briefed (#0A0A0A / #111111 / #171717 / #262626 / #A3A3A3 / #E5E5E5 / #FAFAFA), stored as HSL triplets so shadcn components keep working. Inverted blocks via a `.theme-invert` class that redefines the same variables.
- **Accent: none.** The "Nova is speaking" indicator uses the heading white with an opacity pulse, so the optional colour exception was not used.
- **Fonts:** Clash Display (display) + General Sans (body) from Fontshare, self-hosted. Chose General Sans over Satoshi: its larger x-height and more open forms read better at body sizes next to Clash Display's condensed caps, and it has the same Turkish coverage. Turkish glyph coverage verified in the font files (fontTools cmap check): all present, so no fallback grotesk needed. Arabic: IBM Plex Sans Arabic (OFL), self-hosted in `public/fonts/` (licence file alongside), loaded only through an Arabic `unicode-range` (see Phase 4 note on why `@fontsource` was dropped).
- Fallback faces with `size-adjust`/`ascent-override`/`descent-override` computed from the real font files against Arial (Clash 600: 109.6 / 81.2 / 22.81 %; General Sans 400: 100.05 / 100.95 / 23.99 %) to prevent font-swap layout shift.
- Theme toggle removed (brief defines one dark system with inverted blocks). The ThemeProvider was later removed entirely (Phase 7).
- Language switcher shows language names, not flag emoji.
- Logo: the brand PNG is teal/blue; rendered monochrome white via CSS `filter` from a resized copy instead of redrawing the brand mark. Favicon redrawn monochrome from the same A + infinity geometry as the old favicon.

## Phase 4: pages and copy
- **Arabic font fix:** the first build rendered Arabic in Arial. The metric fallback faces (`local("Arial")`) contain Arabic glyphs and `@fontsource` ships no `unicode-range`, so the browser never reached Plex. Plex is now self-hosted with an Arabic-only `unicode-range` and listed before the fallbacks in every stack. Verified it loads.
- **Display spacing:** Clash at -0.035em tracking set words too tight. Tracking is now -0.025em plus `word-spacing: 0.06em`; Arabic gets 0 tracking and 1.2 leading.
- **WhatsApp:** kept in the final CTA, on Contact and in the footer. The hero has the two briefed CTAs only.
- **Demo labelling:** the demo page h1 is "Live demo: Nova for a dental clinic" in all three languages. The one-pager (`/novadent`) keeps its clinic headline (it is the clinic-specific page) and its meta title names it as a demo. False claims in the one-pager copy were fixed (no calendar integration, no language detection).
- **Translations:** every new string has AR and TR. Where a line is a creative adaptation rather than a literal translation, it is listed under `"_TODO-REVIEW"` at the top of `src/locales/ar/translation.json` and `src/locales/tr/translation.json` for a native speaker to check. Arabic uses feminine forms for Nova.

## Phase 5: motion
- GSAP 3.15 (SplitText is free since 3.13) + ScrollTrigger + Lenis, all loaded by dynamic import in `src/motion/runtime.ts`, so they never block first paint. `@gsap/react` was installed then removed: it imports gsap statically, which would pull it into the main bundle. A small `useGsap` hook does the same `gsap.context` + revert.
- The "How Nova works" pin only runs at 1024px+ wide **and** 760px+ tall; shorter screens get the stacked layout, so the pinned column can't overflow.
- `prefers-reduced-motion`: no Lenis, no pin, no SplitText, no magnetic or tilt; the hero shows all three greetings statically.

## Phase 7: QA and performance
- **Bundle:** main JS went from 151.7 KB gzip to 92.4 KB.
  - Removed unused global providers: TanStack Query, ThemeProvider, Sonner and Tooltip; the shadcn Toaster now mounts only on the demo page.
  - AR and TR translations load on demand (EN is bundled); `main.tsx` waits for the saved language before the first render, so there is no flash of English.
  - The Radix language dropdown was replaced with a small dependency-free disclosure (`LanguageMenu.tsx`).
  - The mobile menu (Radix Dialog) loads on first hover, focus or tap of the menu button.
  - Everything on Home below the hero loads as a separate chunk behind a full-screen placeholder, so nothing shifts.
- **Logo:** a 32 KB PNG was replaced by a 5.7 KB 2x WebP made from `src/assets/axiogen.png`.
- `.npmrc` has `legacy-peer-deps=true`: the repo already had an eslint/jiti peer conflict that made plain `npm install` fail. Vercel runs `npm install` and needs this. `bun.lockb` is pre-existing; Vercel prefers `package-lock.json` when both exist, but deleting `bun.lockb` is your call.
- Still in `package.json` but unused: `@tanstack/react-query`, `next-themes`, `sonner`. They are tree-shaken out, so nothing ships; left in place to keep the dependency diff small.
- **Lighthouse mobile, Home** (production build, `vite preview`, Lighthouse 12, three runs): Performance 95 to 96, Accessibility 100, Best Practices 100, SEO 100. LCP 2.4 to 2.6 s, TBT 0 to 10 ms, CLS 0. The JSON is in `docs/lighthouse-home-mobile.json`. Before this pass it was 82/96/100/100.
- **Hallmark audit, fixed:**
  - On the demo page the call button was below the fold at 1280×800; the header was tightened and the button now sits above the fold in all three languages at 375, 1280 and 1440.
  - On `/novadent` the hero had a dead band; it now has the voice panel.
  - `text-wrap: balance` on all headings fixes stubs like a lone "call.".
  - About: the thin section was recomposed as a statement plus an offset paragraph.
  - Services: "On every call." is now a real section head.
  - Section heads now end consistently with a full stop.
  - The footer no longer says "All rights reserved", and its hairline stays inside the column.
  - Disabled styling now uses `disabled:` variants.
  - The duplicate "English / English" label on the demo tiles is gone.
  - The demo page's closing band no longer says "Try the demo".
- **Hallmark audit, dismissed on the record:**
  - 49a: FAQ questions wrap on 320px. They are full questions in accordion rows, and `nowrap` would clip them.
  - 39b: accordion rows and the two-line language tiles are not CTA buttons.
  - 54: `RevealHeading` renders an `<h2>`.
  - 44c: Home's hero is full-height (the linter measured the h1 alone); the inner-page headers are short on purpose.
  - 79: the centred 404 is a deliberate posture.
  - 29: the nav blur appears only after scrolling.
  - The two numbered 1 to 4 sequences on Home are kept because both are in the brief's section list.
- **Accessibility audit (axe-core, WCAG 2.1 AA), fixed:**
  - Inactive "How Nova works" steps used `opacity: 0.4` (2.2:1); they now dim only the title, from heading to muted colour (7:1).
  - Hero language labels dropped their `/60` opacity.
  - **WCAG 2.2.2:** the hero animation has a pause/play button; paused, it shows the full greeting and a still waveform.
  - The demo call status has `role="status"`.
  - The demo panel titles are h2s.
  - Nav landmark labels are translated.
  - The mobile menu focuses its first link on open.
  - The language menu closes when you tab out of it.
  - Transcript bubble tails flip correctly in RTL.
  - The 404 numeral contrast was raised.
- Afterwards, axe found 0 violations across 7 routes × EN/AR × 375/1440, with motion both on and reduced. Keyboard order, visible focus, the skip link, focus trap and return, no horizontal overflow and correct `dir` were all verified.
- **Demo end-to-end:** I started a real call from the production build (Chromium with a fake microphone). It connected in about 6 s and Nova's greeting appeared in the live transcript; the call ended when the test browser closed, after about 20 s. The console shows a warning from the existing Vapi dependency: "daily-js version 0.85.0 is no longer supported". Not touched (call logic); worth upgrading `@vapi-ai/web` separately.
- **OG image and touch icon:** `public/og.png` (1200×630) and `public/apple-touch-icon.png` (180×180), rendered from HTML in the site fonts and palette.
- **Screenshots:** `docs/screenshots/`, 7 routes × EN/AR × 375/768/1440, full page, captured with reduced motion so the pinned section shows as a list instead of an empty pin spacer.

## Approved decisions (after review)
- The caller's language is "set up per business"; this is confirmed. No auto-detection claims.
- "Answers calls" stays: phone numbers are connected per client during setup.
- `public/audit/` deleted entirely.
- `bun.lockb` deleted: the project uses npm and `package-lock.json`.
- Removed `@tanstack/react-query`, `next-themes` and `sonner`. Their only user was the unused shadcn wrapper `src/components/ui/sonner.tsx`, which was deleted too. Did a clean reinstall; the build passes.
- `../CLAUDE.md` rewritten for the new positioning, design system and docs. It sits outside this git repo, so it is not in any commit.

## Follow-ups
- Upgrade Vapi web SDK (daily-js 0.85.0 unsupported) on its own branch after merge, then test a real call.

## Final refinements (2026-12-10)

### Positioning
- **All regional targeting removed.** The site now says "Axiogen builds AI voice agents for businesses". A search of `src/`, `public/` and `index.html` (Türkiye, Turkey, Gulf, GCC, MENA, Istanbul, Dubai, region; تركيا، الخليج، إسطنبول; Türkiye, Körfez, İstanbul) found 21 hits in the three locale files and 3 in the `index.html` meta tags. All were fixed:
  - Home meta, About meta, the hero, About lead and body ("Businesses here..." became "Many businesses..."), and the footer.
  - The demo sub-line no longer places the fictional clinic in Istanbul.
  - The "How Nova works" illustration's masked number dropped its `+90` country code.
- `src/lib/vapi/novaConfig.ts` still mentions Istanbul twice in Nova's demo prompt (the clinic's address). It was not touched: call logic, per the project's rules. Flagged for the Vapi follow-up branch.
- **"AI voice agent(s)"** replaces "AI voice receptionist(s)" across meta, hero, Services, About, footer and the one-pager. "Receptionist" stays only where Nova plays one inside the dental-clinic demo. "Introduces itself as an AI receptionist" became "tells callers it is an AI", which matches what the demo does.
- The hero sub-line is now one sentence (EN and AR verbatim from the brief, TR translated and marked TODO-REVIEW). Meta title and description, plus the OG and Twitter tags, match the brief.
- **Arabic grammar note (TODO-REVIEW):** the approved AR sub-line uses masculine agreement ("نوفا وكيل صوتي ... يردّ"), following وكيل. Elsewhere Nova is the direct subject and takes feminine forms ("نوفا تتحدث"). Both are grammatical; a native reviewer should confirm the mix reads naturally.

### Design polish: critique, then fixes
1. **Rhythm.**
   - Measured content-to-content gaps on every page. Background changes sat 336px apart (2× `--section-y` at 1440), but same-background seams ran 248 to 337px: hero to Problem, How we work to FAQ (a hairline with 168px on each side), and the footer.
   - Page heads met their first section at 96px (64px mobile), 65px on the demo.
   - **Rule now:** every section pads by `--section-y`. Same-background neighbours meet at exactly one `--section-y` (`.section-seam-top` / `.section-seam-bottom`, half each); a background change sits two apart. Page heads and the footer use the same half step.
   - **Exception:** the demo page keeps its tighter head seam so "Call Nova" stays above the fold on a 375×812 phone. It is a tool screen.
2. **Desktop hero.** From 1280px the voice card sits in a 26rem column beside the headline and sub-line, vertically centred, so the right side no longer sits empty above the card. The headline size is unchanged.
   - Measured at 1280, 1366, 1440 and 1920: the headline stays on 2 lines, the sub-line on 2 lines (`text-wrap: pretty` on leads), and the CTAs sit 549 to 593px down.
   - From 1024 to 1279 the stacked layout stays, since the headline is too wide to share the row.
3. **Mobile hero (375).**
   - The order is headline, sub-line, CTAs, voice card (DOM order).
   - The card header was cramped ("Nova is speaking" wrapped beside the language labels and the pause button). The language labels moved to the transcript row, leaving status and pause on the header row.
   - The pause button grew from 36px to 44px, and the logo link from 28px to 44px. Footer links are now 44px rows (the underline sits on an inner span so it stays under the text).
   - A sweep of every link and button on all 7 routes at 375 (EN and AR) found nothing under 44px. Inline links inside text are not part of this sweep.
4. **"Nova is speaking" indicator.**
   - The dot pulsed down to 25% opacity, about 2:1 against the card, below the 3:1 WCAG 1.4.11 asks of an indicator. The pulse floor is now 55% (about 6:1) and the dot grew from 8 to 10px.
   - Between lines it is a steady muted dot (#A3A3A3, 7.6:1) and the label dims; while Nova speaks, the dot and the label turn heading-white.
   - Monochrome throughout.
5. **CTAs.** Every page now uses the same labels for the same jobs: "Talk to Nova" (to the demo, primary), "Book a call" (Cal.com) and "Message us on WhatsApp". The one-pager's "Try the live demo" and "Contact us" were brought in line, and the unused locale keys were removed.
6. **Floating button on the hero.** The site renders no floating element: the only `position: fixed` node is the header. The button seen on the preview is Vercel's toolbar, which Vercel injects into preview deployments only. The small ⏸ inside the voice card is the pause control WCAG 2.2.2 requires for the looping animation, so it stays.
7. **Hallmark sweep** (`sloplint --render`, every route): 0 FAIL on every route.
   - 49a (Floor) was fixed, not waived. Three FAQ questions wrapped at 320px; they were shortened after measuring candidates in the real font: "Which languages?", "What if it can't answer?", "How is my data handled?". AR and TR got matching cuts where they wrapped (TODO-REVIEW).
   - The `/novadent` hero card moved closer to its text (44c).
   - The waivers in the CSS stamp are now in the format sloplint accepts (one gate each, with guard and reason): 39b, 79, 59, 44c, 78, 44a, 77. Dismissed: 54 and 29.

### Checks
- Build, typecheck and lint: 0 errors.
- axe (WCAG 2.1 AA): 0 violations across 7 routes × EN/AR × 375/1440, with motion on and reduced.
- **Lighthouse mobile, Home, five runs:** Performance 96, 96, 96, 96 and one 85 outlier (only the main-thread render delay grew, consistent with local CPU load). Accessibility, Best Practices and SEO were 100 in every run.
- Screenshots regenerated: `docs/screenshots/` (all routes, EN and AR, 375/768/1440).

## Arabic gender consistency (2026-12-10, approved)
- The Arabic hero sub-line was replaced with the approved feminine wording: "نوفا وكيلة صوتية بالذكاء الاصطناعي تردّ على مكالماتك…". It is no longer TODO-REVIEW.
- I scanned every Arabic string that refers to Nova. Four more masculine forms became feminine: `home.languages.title` (وكيلة واحدة), `services.lead` (وكيلة صوتية), `meta.onePager.description` and `novadentOnePager.subheadline` (وكيلة صوتية… متعددة اللغات… تردّ وتسجّل وتجيب).
- The plural "وكلاء صوتيون" (Axiogen's agents in general, in the About and footer copy and the meta) is generic, not Nova, and stays.
- Turkish TODO-REVIEW items are unchanged, as requested.

## Vapi SDK upgrade (branch `vapi-upgrade`, 2026-12-10, not merged)
- `@vapi-ai/web` went from 2.5.2 to 3.1.1, and `@daily-co/daily-js` from 0.85.0 to 0.94.0. Daily 0.95.0 exists, but SDK 3.1.1 declares `^0.94.0`, which excludes 0.95 for a 0.x version. Forcing it would run a combination Vapi has not released.
- **Release notes read: 2.5.3 through 3.1.1.** What applied here:
  - **3.0.0:** installing needs Node 22.14 or newer, so `package.json` now has `"engines": { "node": "22.x" }`, which Vercel uses to choose its Node version.
  - **3.0.1:** `start()` checks the microphone first and no longer throws when access is denied. It emits `error` shaped `{ type: "microphone-preflight-<DOMException name>", error: { message } }` and resolves `null`. `useNovaCall` read only `e.message`, so a denied microphone would have shown the generic error toast. A `classifyError()` helper now reads the new shape and the old one, and a microphone failure returns the UI to idle, since no call was created.
  - **3.1.0** removed Tavus, which the code does not use.
  - **2.6 to 2.7** add features only.
- **Demo prompt (`src/lib/vapi/novaConfig.ts`):** the prompt is built in code and passed to `vapi.start()`; there is no dashboard assistant ID. The clinic location was removed in EN, TR and AR: "in Istanbul" (×3) and "Şişli, Istanbul" in the address (×3). The address keeps "123 Health Street" with no city or district, because the prompt elsewhere tells Nova it knows "the address written above". Nothing else in the prompt changed. The first messages had no location. Prices are still quoted in lira (₺ / ليرة); that is a currency, not a location, and was left as instructed.
- **Test:** three real calls from the production build (Chromium with a fake microphone), one each in EN, AR and TR. Each connected, Nova greeted in the chosen language, and End call ended it.
  - 0 console errors. The old "daily-js 0.85.0 is no longer supported" error is gone.
  - Remaining warnings: Daily's "MediaStreamTrack found in props or cache. audioSource", expected now that the SDK acquires the microphone and hands the track to Daily, and a headless GPU driver notice on the first run.
