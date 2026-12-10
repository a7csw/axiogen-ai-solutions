# Axiogen redesign plan (branch `redesign-mono`)

> **Positioning update, 2026-12-10:** Axiogen builds AI voice agents for businesses; Nova speaks Arabic, English and Turkish. All regional targeting (Türkiye, the Gulf and the like) was removed from the site. Where this plan says "receptionists for businesses in Türkiye and the Gulf", read "AI voice agents for businesses". See `redesign-log.md`, "Final refinements".

Positioning: Axiogen builds multilingual AI voice receptionists for businesses in Türkiye and the Gulf. The product is **Nova**: it answers calls in Arabic, English and Turkish, 24/7, handles questions and takes bookings. Industry-neutral; industries appear only as examples. No paying clients yet, so nothing on the site may read as a result, a client, a testimonial or a metric.

---

## 1. Current inventory (before redesign)

### Routes
| Route | File | Status before | Plan |
| --- | --- | --- | --- |
| `/` | `pages/Home.tsx` | Clinic positioning; hero + "stats" (unsourced claims) + 3 clinic services + 5 case-study cards + "Why we built" with stock clinic photo | Rebuilt: 9 sections (section map below) |
| `/services` | `pages/Services.tsx` | 5 clinic automation products, 4 of them not built; third-party stats | Rewritten as "What Nova does", only built capabilities + a clearly marked "can be set up" list |
| `/case-studies` | `pages/CaseStudies.tsx` | 5 "demo case studies" with invented outcomes | **Removed** (see audit, §2); route redirects to `/` |
| `/case-studies/:slug` | `pages/CaseStudyDetail.tsx` | Detail pages with invented numbers ($80K, 47 patients, 28%→9% …) | **Removed**; redirects to `/` |
| `/about` | `pages/About.tsx` | "Healthcare SaaS company", enterprise claims, team of "AI experts" | Rewritten: short, honest, early-stage |
| `/contact` | `pages/Contact.tsx` | "Let's build your healthcare solution" | Restyled; WhatsApp, Cal.com, email, phone |
| `/demo/novadent` | `pages/NovaDentDemo.tsx` | Live Vapi demo + "See it in action" mockups of unbuilt features | Restyle only, relabelled "Live demo: Nova for a dental clinic"; mockup section removed (shows unbuilt features). Call logic untouched |
| `/novadent` | `pages/NovaDentOnePager.tsx` | Clinic one-pager; claims "switches languages mid-call", "checks real availability", "books directly into your calendar" | Restyled, relabelled; the three false claims corrected |
| `*` | `pages/NotFound.tsx` | Plain | Restyled |

### Components
- `HeroVisual.tsx`: floating cards with invented activity ("14 bookings today", "0 missed inquiries this week"). **Deleted.**
- `StatsSection.tsx`: headline "Results that healthcare teams feel immediately". **Deleted.**
- `TrustLogos.tsx`: fake "Trusted by" clinic logos (unused, still in repo). **Deleted.**
- `CaseStudyCard.tsx`, `ServiceCard.tsx`: **deleted** with their pages.
- `CTABlock.tsx`, `Navigation.tsx`, `Footer.tsx`: rebuilt.
- `components/novadent/*`: restyled (classes only), props and behaviour unchanged.

### Clinic / dental / patient-specific strings
Every key below (EN; AR and TR mirror them) carried clinic, dental, patient, medical or healthcare wording:

- `home.hero.title`, `home.hero.description`, `home.stats.*`, `home.services.*`, `home.caseStudies.subtitle`, `home.whyWeBuilt.*`
- `services.title`, `services.subtitle`, `services.voiceReceptionist.description`, `services.reminders.*`, `services.reactivation.*`, `services.reputation.description`, `services.intake.*`
- `caseStudies.*` and `caseStudies.detail.*` (all five studies)
- `about.subtitle`, `about.missionStatement`, `about.whoWeAre.description`, `about.whyWeExist.description`, `about.coreValues.*.description`
- `contact.title`, `contact.subtitle`, `footer.description`, `cta.title`, `cta.description`
- `common.alt.dashboard`, `common.alt.clinicStaff`
- `demo.novaDent.*` (kept on purpose: the demo **is** a dental clinic, labelled as such)
- `novadentOnePager.*` (kept clinic-specific on purpose, it is the clinic one-pager; false claims fixed)
- Code: `HeroVisual.tsx` ("Clinic Operations"), `TrustLogos.tsx` ("Premier Dental", "City Medical" …), `index.html` meta (title, description, keywords, OG, Twitter all "Healthcare").
- Outside the React app: `public/audit/index.html` and `public/audit/arabic.html` ("Patient Revenue Audit — your clinic"). **Not touched**: standalone sales asset, not linked from the site. Listed for owner decision.

Everything not in the demo pages is rewritten industry-neutral.

---

## 2. Case studies audit

| Slug | Claimed result | Real client? |
| --- | --- | --- |
| dental-no-show-reduction | No-shows 28% → 9%, 40 slots/month, -85% workload | No |
| dental-voice-receptionist | 47 new patients after-hours, 100% answer rate, $80K+ | No |
| derm-patient-reactivation | 127 patients reactivated, $45K+ | No |
| cosmetic-review-automation | Google rating 3.8 → 4.7, reviews ×9 | No |
| derm-digital-intake | 7 h/week saved, 95% completion, -18 min wait | No |

All five are labelled "Demo case study" but their headlines are specific numeric outcomes and the disclaimer cites "Axiogen pilot data" that does not exist. Four of the five also describe products Axiogen no longer offers (reminders, reactivation, reviews, intake).

**Decision: remove, do not relabel.** Relabelling as "Example scenarios" would still put invented numbers on the page, which the honesty rule forbids. Rewriting them as number-free scenarios would duplicate the Home "examples" section. So: pages, cards, nav and footer links, and locale keys are removed; `/case-studies` and `/case-studies/:slug` redirect to `/` so old links don't 404. Illustrative use cases live in Home section 5, clearly marked as examples.

---

## 3. What Nova can actually do (source of truth for copy)

From `src/lib/vapi/novaConfig.ts`, `src/hooks/useNovaCall.ts`, `nova-system/README.md`:

| Capability | Status | Allowed phrasing |
| --- | --- | --- |
| Speaks Arabic, English, Turkish | Built (one language per call, chosen at call start; language is locked for the call) | "answers in Arabic, English and Turkish". **Never** "switches mid-call" or "detects the language" |
| Arabic in clear Modern Standard Arabic | Built (prompt) | "clear Modern Standard Arabic" |
| Answers questions from facts the business provides; refuses to guess, offers a callback | Built (grounding rules) | "uses only the information you give it; if it doesn't know, it says so and takes a message" |
| Collects booking details (name, phone, type, date, time) via `save_booking` | Built (demo shows them live) | "takes the booking", "takes booking details for your team to confirm". **Never** "checks availability" / "books into your calendar" |
| 24/7 | Inherent | OK |
| Sends details to the business (WhatsApp / email / daily digest) | Template only (`nova-system/`, not deployed) | "can be set up" |
| Reminders, recall | Template only | "can be set up" (Services page only) |
| Transfer to a human | Not built | "can be discussed" (FAQ only) |
| Real phone-line connection | Not in this repo (Vapi supports it) | Positioning says "answers calls"; flagged in log |

---

## 4. Design tokens

### Colour (monochrome only)
| Token | Hex | HSL triplet | Use |
| --- | --- | --- | --- |
| `--bg` / `--background` | #0A0A0A | 0 0% 3.9% | Page base |
| `--surface-1` / `--card` | #111111 | 0 0% 6.7% | Raised sections, cards |
| `--surface-2` / `--muted` | #171717 | 0 0% 9% | Inputs, hover fill, chips |
| `--line` / `--border` | #262626 | 0 0% 14.9% | Hairlines, borders |
| `--muted-foreground` | #A3A3A3 | 0 0% 63.9% | Secondary text (7.8:1 on #0A0A0A, 7.2:1 on #171717) |
| `--foreground` | #E5E5E5 | 0 0% 89.8% | Body text |
| `--heading` | #FAFAFA | 0 0% 98% | Headings, primary button fill |

Inverted block (`.theme-invert`) redefines the same variables: background #FAFAFA, card #F5F5F5, muted #EDEDED, border #D4D4D4, muted text #525252 (7.4:1 on #FAFAFA), body #171717, heading #0A0A0A, primary button = #0A0A0A on #FAFAFA. Every component inside inverts automatically.

No accent colour. Primary CTA = inverted (heading colour fill, background colour text). Secondary CTA = 1px border, transparent fill. The "Nova is speaking" indicator uses the heading colour with an opacity pulse: **no colour exception needed**.

### Type
- Display: **Clash Display** 500/600 (Fontshare, ITF Free Font License, self-hosted woff2). Turkish glyphs verified with fontTools: ş Ş ğ Ğ ı İ ç Ç ö Ö ü Ü â î all present.
- Body: **General Sans** 400/500/600 (Fontshare, same licence, Turkish verified).
- Arabic: **IBM Plex Sans Arabic** 400/500/600/700 (`@fontsource`, OFL), loaded through `unicode-range` so it only downloads when Arabic text is on the page. In `lang="ar"` it becomes both the display and body face.
- `font-display: swap` + metric-matched local fallbacks (`size-adjust`, `ascent-override`, `descent-override`, computed from the font files against Arial) so the swap does not shift layout.

Fluid scale (`clamp`, 360 → 1440 px):
| Token | Value | Use |
| --- | --- | --- |
| `--step-hero` | clamp(3rem, 1.2rem + 7.6vw, 8.75rem) | Home hero |
| `--step-1` | clamp(2.5rem, 1.4rem + 4.6vw, 6rem) | Page titles |
| `--step-2` | clamp(2rem, 1.3rem + 3vw, 4.25rem) | Section heads |
| `--step-3` | clamp(1.375rem, 1.15rem + 1vw, 2rem) | Sub-heads, list items |
| `--step-lead` | clamp(1.125rem, 1.02rem + 0.45vw, 1.375rem) | Lead paragraphs |
| body | 1.0625rem / 1.6 | Body |
| small | 0.875rem / 1.5 | Labels, captions (sentence case, untracked) |

Display line-height 0.92–1.0, tracking -0.035em (Latin only). Arabic: line-height ≥ 1.25, no negative tracking.

### Spacing and layout
- Container: max 1280 px, centred; gutters `clamp(1.25rem, 4vw, 3rem)`.
- Section rhythm: `--section-y: clamp(5rem, 3rem + 8vw, 10rem)`.
- 12-column grid at ≥ 1024 px, one column gap (`clamp(1rem, 2vw, 2rem)`).
- Radius: 0.5rem controls, 1rem panels, full pill for buttons. One radius per nesting level.
- Left-aligned by default; centred only for the final CTA and 404.

### Motion spec
| Kind | Duration | Easing |
| --- | --- | --- |
| Press (`:active` scale 0.97) | 140 ms | `--ease-out` cubic-bezier(0.23, 1, 0.32, 1) |
| Hover colour/border | 200 ms | ease |
| Underline reveal (scaleX from start edge, RTL-aware) | 250 ms | `--ease-out` |
| Card lift (translateY −2 px) / tilt (≤ 4°) | 250 ms | `--ease-out` |
| Magnetic CTA (pointer follow, max 8 px) | lerp per frame, release 400 ms | `--ease-out` |
| Section headline line reveal (SplitText lines, mask) | 700 ms, 70 ms stagger | expo.out |
| How Nova works pin | scroll-scrubbed (scrub 0.6) | none (linear to scroll) |
| Hero waveform + typed greeting | continuous; 38 ms/char, 1.6 s hold | n/a |

Rules: transform and opacity only; never `transition: all`; GSAP, ScrollTrigger, SplitText and Lenis are lazy-loaded after first paint; `prefers-reduced-motion: reduce` disables Lenis, pinning, line reveals, magnetic and tilt, and the hero shows the three greetings statically. Content is visible without JavaScript (reveals hide text only at runtime, just before animating).

---

## 5. Section map (Home)

| # | Section | Surface | Content | Motion |
| --- | --- | --- | --- | --- |
| 1 | Hero | bg | "Never miss another call." + sub-line; Talk to Nova (primary, magnetic) + Book a call | Signature: canvas voice waveform + transcript typing the greeting in AR → EN → TR; "Nova is speaking" indicator |
| 2 | The problem | bg | "A missed call is a missed customer." + qualitative copy; a call log of missed calls at the moments businesses can't answer (lunch, late evening, weekend, both lines busy) | Log rows check in as you scroll |
| 3 | How Nova works | surface-1 | 4 steps: call comes in, answers in the caller's language, handles the question or takes the booking, your team gets the details (delivery "can be set up") | Pinned, scroll-scrubbed: step list on one side, a phone-call panel that changes per step |
| 4 | Three languages | **inverted** | العربية / English / Türkçe, each with what Nova says | Line reveal |
| 5 | Built for businesses that live on the phone | bg | Examples: clinics, real estate offices, hotels, service businesses, each with a typical call; marked "Examples" | Row hover: underline + lift |
| 6 | Hear it yourself | surface-1 | Live demo block, link to `/demo/novadent`, mic note | Tilt card, magnetic CTA |
| 7 | How we work with you | bg | Setup, testing on your real questions, go live, ongoing quality checks | Line reveal |
| 8 | FAQ | bg | Languages, setup time, calls Nova can't handle, data and privacy basics, pricing ("discussed on a call") | Accordion (Radix) |
| 9 | Final CTA | **inverted** | "Let Nova pick up." Book a call + WhatsApp | Magnetic CTA |

Other pages follow the same system: one big left-aligned page title, few words, one idea per screen.

---

## 6. Global changes
- Theme toggle removed; site is one designed dark system with inverted blocks (light mode would contradict the brief). `next-themes` forced to `dark` so Sonner keeps working.
- Language switcher keeps EN / TR / AR, shown as language names (no flag emoji: flags don't map to languages and Hallmark forbids emoji icons).
- Logo: existing PNG rendered monochrome (white) with a CSS filter; resized copy to cut bytes. Favicon redrawn monochrome.
- Meta: title, description, OG, Twitter, canonical updated; `og:url` / canonical use `https://axiogenai.com`.
- Old CSS utilities (`.reveal`, `.hover-lift`, `.btn-shimmer`, `.cta-shimmer`, hero float, gradient mesh) removed.

## 7. QA targets
Build, lint and `tsc --noEmit` clean; Playwright screenshots of every page at 375 / 768 / 1440 in EN and AR; Lighthouse mobile on Home ≥ 90 / 95 / 95 / 95; WCAG AA contrast; keyboard and focus; reduced motion; no font CLS; Hallmark audit; demo smoke test (page loads, call starts).
