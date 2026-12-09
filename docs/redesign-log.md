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
- `public/audit/` (clinic "Patient Revenue Audit" static pages) left untouched: outside the React app, not linked. Needs your decision.
- `/demo/novadent` "See it in action" section removed: it showed mockups of reactivation, review and intake products that are not part of the offer.

## Phase 3: design system
- Palette exactly as briefed (#0A0A0A / #111111 / #171717 / #262626 / #A3A3A3 / #E5E5E5 / #FAFAFA), stored as HSL triplets so shadcn components keep working. Inverted blocks via a `.theme-invert` class that redefines the same variables.
- **Accent: none.** The "Nova is speaking" indicator uses the heading white with an opacity pulse, so the optional colour exception was not used.
- **Fonts:** Clash Display (display) + General Sans (body) from Fontshare, self-hosted. Chose General Sans over Satoshi: its larger x-height and more open forms read better at body sizes next to Clash Display's condensed caps, and it has the same Turkish coverage. Turkish glyph coverage verified in the font files (fontTools cmap check): all present, so no fallback grotesk needed. Arabic: IBM Plex Sans Arabic via `@fontsource` (OFL), loaded only through `unicode-range`.
- Fallback faces with `size-adjust`/`ascent-override`/`descent-override` computed from the real font files against Arial (Clash 600: 109.6 / 81.2 / 22.81 %; General Sans 400: 100.05 / 100.95 / 23.99 %) to prevent font-swap layout shift.
- Theme toggle removed (brief defines one dark system with inverted blocks). `next-themes` forced to dark so Sonner toasts still theme correctly.
- Language switcher shows language names, not flag emoji.
- Logo: the brand PNG is teal/blue; rendered monochrome white via CSS `filter` from a resized copy instead of redrawing the brand mark. Favicon redrawn monochrome from the same A + infinity geometry as the old favicon.
