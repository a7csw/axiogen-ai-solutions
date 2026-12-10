import { useRef } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Mic, PhoneMissed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Magnetic, RevealHeading, Tilt } from "@/motion/Reveal";
import { useGsap } from "@/motion/hooks";
import { DEMO_PATH } from "@/lib/links";

/* ── 2. The problem ─────────────────────────────────────────────────── */
export const Problem = () => {
  const { t, i18n } = useTranslation();
  const items = t("home.problem.items", { returnObjects: true }) as { label: string; time: string }[];
  const listRef = useRef<HTMLUListElement>(null);
  const isRTL = i18n.language?.startsWith("ar");

  // The missed calls stack up one after another as the list scrolls in.
  useGsap(
    listRef,
    ({ gsap }) => {
      const rows = gsap.utils.toArray<HTMLElement>("li");
      gsap.from(rows, {
        opacity: 0,
        x: isRTL ? 16 : -16,
        duration: 0.5,
        stagger: 0.12,
        ease: "power3.out",
        scrollTrigger: { trigger: listRef.current, start: "top 80%", once: true },
      });
    },
    [isRTL],
  );

  return (
    <section aria-labelledby="problem-title" className="section section-seam-top">
      <div className="container-site grid gap-14 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-6">
          <RevealHeading id="problem-title" className="text-step-2 max-w-[14ch]">
            {t("home.problem.title")}
          </RevealHeading>
          <p className="text-lead mt-8 max-w-[46ch] text-muted-foreground">{t("home.problem.body")}</p>
        </div>
        <div className="lg:col-span-5 lg:col-start-8 lg:pt-4">
          <p id="missed-log" className="pb-4 text-sm text-muted-foreground">
            {t("home.problem.logLabel")}
          </p>
          <ul ref={listRef} aria-labelledby="missed-log" className="border-t border-border">
            {items.map((item) => (
              <li key={item.time} className="flex items-center gap-4 border-b border-border py-5">
                <PhoneMissed className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
                <span className="flex-1 text-lg text-heading">{item.label}</span>
                <span className="text-sm text-muted-foreground">{t("home.problem.missed")}</span>
                <span dir="ltr" className="w-14 text-end tabular-nums text-muted-foreground">
                  {item.time}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

/* ── 4. Three languages (inverted) ──────────────────────────────────── */
const LANGUAGE_SAMPLES = [
  { code: "ar", dir: "rtl", name: "العربية", line: "يمكنني حجز موعد لك أو الإجابة عن أسئلتك." },
  { code: "en", dir: "ltr", name: "English", line: "I can book you an appointment or answer your questions." },
  { code: "tr", dir: "ltr", name: "Türkçe", line: "Size randevu ayarlayabilir ya da sorularınızı yanıtlayabilirim." },
] as const;

export const Languages = () => {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="languages-title" className="theme-invert section">
      <div className="container-site">
        <div className="grid gap-8 lg:grid-cols-12">
          <RevealHeading id="languages-title" className="text-step-2 lg:col-span-7">
            {t("home.languages.title")}
          </RevealHeading>
          <p className="text-lead max-w-[40ch] text-muted-foreground lg:col-span-4 lg:col-start-9 lg:self-end">
            {t("home.languages.body")}
          </p>
        </div>
        <ul className="mt-16 grid border-t border-border md:mt-24 md:grid-cols-3">
          {LANGUAGE_SAMPLES.map((l, i) => (
            <li
              key={l.code}
              className={
                "flex flex-col gap-6 border-b border-border py-10 md:border-b-0 md:px-8 md:py-12" +
                (i > 0 ? " md:border-s" : "") +
                (i === 0 ? " md:ps-0" : "")
              }
            >
              <p lang={l.code} className="font-display text-step-1 text-heading">
                {l.name}
              </p>
              <p className="text-sm text-muted-foreground">{t(`home.languages.notes.${l.code}`)}</p>
              <p lang={l.code} dir={l.dir} className="text-lead mt-auto text-heading">
                {l.line}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

/* ── 5. Use cases (examples) ────────────────────────────────────────── */
type UseCase = { name: string; call: string; nova: string };

export const UseCases = () => {
  const { t } = useTranslation();
  const items = t("home.useCases.items", { returnObjects: true }) as UseCase[];
  return (
    <section aria-labelledby="usecases-title" className="section">
      <div className="container-site">
        <RevealHeading id="usecases-title" className="text-step-2 max-w-[18ch]">
          {t("home.useCases.title")}
        </RevealHeading>
        <p className="text-lead mt-8 max-w-[46ch] text-muted-foreground">{t("home.useCases.body")}</p>

        {/* Table on wide screens */}
        <table className="mt-16 hidden w-full border-collapse text-start md:table">
          <thead>
            <tr className="border-b border-border text-sm text-muted-foreground">
              <th scope="col" className="w-[26%] pb-4 text-start font-normal">{t("home.useCases.head.business")}</th>
              <th scope="col" className="w-[37%] pb-4 text-start font-normal">{t("home.useCases.head.call")}</th>
              <th scope="col" className="pb-4 text-start font-normal">{t("home.useCases.head.nova")}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.name} className="border-b border-border align-top">
                <th scope="row" className="py-8 pe-8 text-start font-display text-step-3 font-medium text-heading">
                  {item.name}
                </th>
                <td className="py-8 pe-8 text-lg text-heading">{item.call}</td>
                <td className="py-8 text-muted-foreground">{item.nova}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Stacked list on small screens */}
        <ul className="mt-12 border-t border-border md:hidden">
          {items.map((item) => (
            <li key={item.name} className="border-b border-border py-8">
              <h3 className="text-step-3">{item.name}</h3>
              <p className="mt-4 text-sm text-muted-foreground">{t("home.useCases.head.call")}</p>
              <p className="mt-1 text-lg text-heading">{item.call}</p>
              <p className="mt-4 text-sm text-muted-foreground">{t("home.useCases.head.nova")}</p>
              <p className="mt-1 text-muted-foreground">{item.nova}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

/* ── 6. Live demo ───────────────────────────────────────────────────── */
export const DemoBlock = () => {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="demo-title" className="section bg-surface-1">
      <div className="container-site grid items-center gap-14 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-6">
          <RevealHeading id="demo-title" className="text-step-1">
            {t("home.demo.title")}
          </RevealHeading>
          <p className="text-lead mt-8 max-w-[44ch] text-muted-foreground">{t("home.demo.body")}</p>
          <div className="mt-10 flex flex-col items-start gap-4">
            <Magnetic>
              <Button asChild size="lg">
                <Link to={DEMO_PATH}>
                  <Mic aria-hidden />
                  {t("common.talkToNova")}
                </Link>
              </Button>
            </Magnetic>
            <p className="text-sm text-muted-foreground">{t("home.demo.note")}</p>
          </div>
        </div>
        <div className="lg:col-span-5 lg:col-start-8">
          <Tilt>
            <Link
              to={DEMO_PATH}
              className="lift group flex aspect-square flex-col items-center justify-center gap-8 rounded-[1.5rem] border border-border bg-background p-8 text-center"
            >
              <span className="relative flex h-32 w-32 items-center justify-center">
                <span className="ring-pulse absolute inset-0 rounded-full border border-heading/30" />
                <span className="pressable relative flex h-24 w-24 items-center justify-center rounded-full bg-primary text-primary-foreground group-active:scale-[0.97]">
                  <Mic className="h-9 w-9" aria-hidden />
                </span>
              </span>
              <span>
                <span className="block font-display text-step-3 text-heading">{t("home.demo.cardTitle")}</span>
                <span className="mt-1 block text-muted-foreground">{t("home.demo.cardBody")}</span>
              </span>
              <span className="flex gap-4 text-sm text-muted-foreground">
                <span lang="ar">العربية</span>
                <span lang="en">English</span>
                <span lang="tr">Türkçe</span>
              </span>
            </Link>
          </Tilt>
        </div>
      </div>
    </section>
  );
};

/* ── 7. How we work with you ────────────────────────────────────────── */
export const HowWeWork = () => {
  const { t } = useTranslation();
  const steps = t("home.work.steps", { returnObjects: true }) as { title: string; body: string }[];
  return (
    <section aria-labelledby="work-title" className="section section-seam-bottom">
      <div className="container-site">
        <RevealHeading id="work-title" className="text-step-2 max-w-[16ch]">
          {t("home.work.title")}
        </RevealHeading>
        <ol className="mt-16 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:mt-24 lg:grid-cols-4">
          {steps.map((step, i) => (
            <li key={step.title} className="border-t border-border-strong pt-6">
              <span className="font-display text-step-2 text-muted-foreground tabular-nums">{i + 1}</span>
              <h3 className="mt-6 text-step-3">{step.title}</h3>
              <p className="mt-3 text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};

/* ── 8. FAQ ─────────────────────────────────────────────────────────── */
export const FAQ = () => {
  const { t } = useTranslation();
  const items = t("home.faq.items", { returnObjects: true }) as { q: string; a: string }[];
  return (
    <section aria-labelledby="faq-title" className="section section-seam-top border-t border-border">
      <div className="container-site grid gap-12 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-4">
          <RevealHeading id="faq-title" className="text-step-2">
            {t("home.faq.title")}
          </RevealHeading>
        </div>
        <Accordion type="single" collapsible className="border-t border-border lg:col-span-7 lg:col-start-6">
          {items.map((item, i) => (
            <AccordionItem key={item.q} value={`faq-${i}`} className="border-border">
              <AccordionTrigger className="text-lg text-heading md:text-xl">{item.q}</AccordionTrigger>
              <AccordionContent className="max-w-[60ch] text-muted-foreground">{item.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
};
