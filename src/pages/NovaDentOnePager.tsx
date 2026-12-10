import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RevealHeading } from "@/motion/Reveal";
import { usePageMeta } from "@/hooks/usePageMeta";
import { CAL_URL, DEMO_PATH } from "@/lib/links";
import HeroVoice from "@/components/home/HeroVoice";

const NovaDentOnePager = () => {
  const { t } = useTranslation();
  usePageMeta("onePager");

  const steps = t("novadentOnePager.howItWorks.steps", { returnObjects: true }) as { title: string; body: string }[];
  const features = t("novadentOnePager.features", { returnObjects: true }) as { title: string; body: string }[];
  const audience = t("novadentOnePager.audience.items", { returnObjects: true }) as string[];

  return (
    <>
      <section className="pb-section pt-[calc(var(--nav-h)+clamp(3rem,10vh,7rem))]">
        <div className="container-site grid items-center gap-12 lg:grid-cols-12 lg:gap-x-16">
          <div className="lg:col-span-6">
            <h1 className="text-step-1 max-w-[16ch]">{t("novadentOnePager.headline")}</h1>
            <p className="text-lead mt-8 max-w-[50ch] text-muted-foreground">{t("novadentOnePager.subheadline")}</p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link to={DEMO_PATH}>
                  <Mic aria-hidden />
                  {t("common.talkToNova")}
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
                <a href={CAL_URL} target="_blank" rel="noopener noreferrer">
                  {t("common.bookACall")}
                </a>
              </Button>
            </div>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <HeroVoice />
          </div>
        </div>
      </section>

      <section aria-labelledby="op-how" className="section bg-surface-1">
        <div className="container-site">
          <RevealHeading id="op-how" className="text-step-2">
            {t("novadentOnePager.howItWorks.title")}
          </RevealHeading>
          <ol className="mt-16 grid gap-12 md:grid-cols-3 md:gap-8">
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

      <section className="section">
        <div className="container-site">
          <ul className="border-t border-border">
            {features.map((f) => (
              <li key={f.title} className="grid gap-3 border-b border-border py-8 md:grid-cols-12 md:gap-8">
                <h3 className="text-step-3 md:col-span-6">{f.title}</h3>
                <p className="max-w-[48ch] text-muted-foreground md:col-span-5 md:col-start-8">{f.body}</p>
              </li>
            ))}
          </ul>
          <div className="mt-16 flex flex-wrap items-center gap-3">
            <h2 className="me-2 font-sans text-base font-normal text-muted-foreground">
              {t("novadentOnePager.audience.title")}
            </h2>
            {audience.map((item) => (
              <span key={item} className="rounded-full border border-border-strong px-4 py-1.5 text-heading">
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};

export default NovaDentOnePager;
