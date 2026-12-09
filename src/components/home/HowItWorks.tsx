import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { RevealHeading } from "@/motion/Reveal";
import { useGsap, useMediaQuery, useReducedMotion } from "@/motion/hooks";
import { loadMotion } from "@/motion/runtime";

type Step = { title: string; body: string };

const MASKED_NUMBER = "+90 5•• ••• •• 41";

/** One panel per step: what the call looks like at that moment. */
const Scene = ({ index }: { index: number }) => {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language || "en").split("-")[0];

  if (index === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-6 text-center">
        <div className="relative flex h-24 w-24 items-center justify-center">
          <span className="ring-pulse absolute inset-0 rounded-full border border-heading/40" />
          <span className="ring-pulse-delay absolute inset-0 rounded-full border border-heading/30" />
          <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Phone className="h-6 w-6" aria-hidden />
          </span>
        </div>
        <div>
          <p className="font-display text-step-3 text-heading">{t("home.how.scene.incoming")}</p>
          <p className="mt-1 text-muted-foreground" dir="ltr">{MASKED_NUMBER}</p>
        </div>
      </div>
    );
  }

  if (index === 1) {
    return (
      <div className="flex h-full flex-col justify-between gap-6">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>{t("home.how.scene.answered")}</span>
          <span dir="ltr" className="tabular-nums">00:04</span>
        </div>
        <div className="flex h-16 items-center justify-center gap-1.5">
          {Array.from({ length: 14 }).map((_, i) => (
            <span
              key={i}
              className="eq-bar h-full w-1 rounded-full bg-heading"
              style={{ animationDelay: `${(i % 5) * 0.12 + (i % 3) * 0.07}s`, opacity: 0.45 + ((i * 7) % 10) / 15 }}
            />
          ))}
        </div>
        <p className="text-xl leading-snug text-heading">{t("home.how.scene.greeting")}</p>
        <div className="flex gap-2 text-sm">
          {[
            { code: "ar", label: "العربية" },
            { code: "en", label: "English" },
            { code: "tr", label: "Türkçe" },
          ].map((l) => (
            <span
              key={l.code}
              lang={l.code}
              className={cn(
                "rounded-full border px-3 py-1",
                l.code === lang ? "border-heading text-heading" : "border-border text-muted-foreground",
              )}
            >
              {l.label}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (index === 2) {
    return (
      <div className="flex h-full flex-col justify-center gap-4">
        <div className="max-w-[85%] self-start rounded-2xl rounded-ss-md bg-surface-2 px-5 py-4">
          <p className="mb-1 text-sm text-muted-foreground">{t("home.how.scene.caller")}</p>
          <p className="text-heading">{t("home.how.scene.callerLine")}</p>
        </div>
        <div className="max-w-[85%] self-end rounded-2xl rounded-se-md border border-border-strong px-5 py-4">
          <p className="mb-1 text-sm text-muted-foreground">{t("home.how.scene.nova")}</p>
          <p className="text-heading">{t("home.how.scene.novaLine")}</p>
        </div>
      </div>
    );
  }

  const rows: [string, string, boolean?][] = [
    [t("home.how.scene.fields.name"), t("home.how.scene.values.name")],
    [t("home.how.scene.fields.phone"), MASKED_NUMBER, true],
    [t("home.how.scene.fields.request"), t("home.how.scene.values.request")],
    [t("home.how.scene.fields.time"), t("home.how.scene.values.time")],
    [t("home.how.scene.fields.language"), t("home.how.scene.values.language")],
  ];
  return (
    <div className="flex h-full flex-col justify-center">
      <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
        <p className="font-display text-step-3 text-heading">{t("home.how.scene.request")}</p>
        <span className="shrink-0 whitespace-nowrap rounded-full border border-border-strong px-3 py-1 text-sm text-muted-foreground">
          {t("home.how.scene.toConfirm")}
        </span>
      </div>
      <dl className="divide-y divide-border">
        {rows.map(([k, v, ltr]) => (
          <div key={k} className="flex items-baseline justify-between gap-6 py-3">
            <dt className="text-sm text-muted-foreground">{k}</dt>
            <dd className="text-end text-heading" dir={ltr ? "ltr" : undefined}>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

const HowItWorks = () => {
  const { t } = useTranslation();
  const steps = t("home.how.steps", { returnObjects: true }) as Step[];
  const reduced = useReducedMotion();
  const desktop = useMediaQuery("(min-width: 1024px) and (min-height: 760px)");
  const [motionReady, setMotionReady] = useState(false);
  const pinned = desktop && !reduced && motionReady;

  const rootRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!desktop || reduced) return;
    let alive = true;
    loadMotion().then(() => alive && setMotionReady(true));
    return () => {
      alive = false;
    };
  }, [desktop, reduced]);

  useGsap(
    rootRef,
    ({ gsap, ScrollTrigger }) => {
      if (!pinned || !rootRef.current || !pinRef.current) return;
      const scenes = gsap.utils.toArray<HTMLElement>("[data-scene]");
      // Inactive steps dim their title from heading to muted colour (both pass
      // WCAG AA); opacity would push the body text under 4.5:1.
      const items = gsap.utils.toArray<HTMLElement>("[data-step] h3");
      const css = getComputedStyle(rootRef.current);
      const on = `hsl(${css.getPropertyValue("--heading").trim()})`;
      const off = `hsl(${css.getPropertyValue("--muted-foreground").trim()})`;
      const fill = rootRef.current.querySelector<HTMLElement>("[data-progress]");

      gsap.set(scenes, { autoAlpha: 0, y: 16 });
      gsap.set(scenes[0], { autoAlpha: 1, y: 0 });
      gsap.set(items, { color: off });
      gsap.set(items[0], { color: on });
      if (fill) gsap.set(fill, { scaleY: 0.25 });

      const tl = gsap.timeline({
        defaults: { duration: 0.5, ease: "power2.inOut" },
        scrollTrigger: {
          trigger: rootRef.current,
          start: "top top",
          end: () => `+=${window.innerHeight * 2.4}`,
          pin: pinRef.current,
          scrub: 0.6,
          snap: { snapTo: "labels", duration: { min: 0.2, max: 0.5 }, ease: "power1.inOut" },
          invalidateOnRefresh: true,
        },
      });
      tl.addLabel("s0");
      for (let i = 1; i < scenes.length; i++) {
        tl.to(scenes[i - 1], { autoAlpha: 0, y: -16 })
          .to(scenes[i], { autoAlpha: 1, y: 0 }, "<")
          .to(items[i - 1], { color: off }, "<")
          .to(items[i], { color: on }, "<");
        if (fill) tl.to(fill, { scaleY: (i + 1) / scenes.length }, "<");
        tl.addLabel(`s${i}`);
      }
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    },
    [pinned],
  );

  return (
    <section aria-labelledby="how-title" className="bg-surface-1">
      {pinned ? (
        <div ref={rootRef}>
          <div ref={pinRef} className="container-site grid h-[100svh] grid-cols-12 items-center gap-8 pt-nav">
            <div className="col-span-5">
              <RevealHeading id="how-title" className="text-step-2">
                {t("home.how.title")}
              </RevealHeading>
              <ol className="relative mt-12 space-y-8 ps-8">
                <span aria-hidden className="absolute start-0 top-1 h-[calc(100%-0.5rem)] w-px bg-border" />
                <span
                  aria-hidden
                  data-progress
                  className="absolute start-0 top-1 h-[calc(100%-0.5rem)] w-px origin-top bg-heading"
                />
                {steps.map((step, i) => (
                  <li key={step.title} data-step className="flex gap-5">
                    <span className="font-display text-lg text-muted-foreground tabular-nums">{i + 1}</span>
                    <div>
                      <h3 className="text-step-3">{step.title}</h3>
                      <p className="mt-2 max-w-[42ch] text-muted-foreground">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="col-span-6 col-start-7">
              <div
                aria-hidden
                className="relative h-[30rem] overflow-hidden rounded-[1.5rem] border border-border bg-background p-8"
              >
                {steps.map((step, i) => (
                  <div key={step.title} data-scene className="absolute inset-8">
                    <Scene index={i} />
                  </div>
                ))}
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{t("common.illustration")}</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="container-site section">
          <RevealHeading id="how-title" className="text-step-2">
            {t("home.how.title")}
          </RevealHeading>
          <ol className="mt-14 space-y-16 lg:mt-20">
            {steps.map((step, i) => (
              <li key={step.title} className="grid items-center gap-8 md:grid-cols-12">
                <div className="flex gap-5 md:col-span-5">
                  <span className="font-display text-lg text-muted-foreground tabular-nums">{i + 1}</span>
                  <div>
                    <h3 className="text-step-3">{step.title}</h3>
                    <p className="mt-2 max-w-[42ch] text-muted-foreground">{step.body}</p>
                  </div>
                </div>
                <div
                  aria-hidden
                  className="min-h-80 rounded-[1.5rem] border border-border bg-background p-6 md:col-span-6 md:col-start-7 md:h-96 md:p-8"
                >
                  <Scene index={i} />
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-4 md:grid md:grid-cols-12 md:gap-8">
            <p className="text-sm text-muted-foreground md:col-span-6 md:col-start-7">{t("common.illustration")}</p>
          </div>
        </div>
      )}
    </section>
  );
};

export default HowItWorks;
