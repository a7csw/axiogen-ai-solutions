import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import CTABlock from "@/components/CTABlock";
import PageHeader from "@/components/PageHeader";
import { RevealHeading } from "@/motion/Reveal";
import { usePageMeta } from "@/hooks/usePageMeta";
import { DEMO_PATH } from "@/lib/links";

const Services = () => {
  const { t } = useTranslation();
  usePageMeta("services");
  const capabilities = t("services.capabilities", { returnObjects: true }) as { title: string; body: string }[];
  const setup = t("services.setup", { returnObjects: true }) as string[];
  const never = t("services.never", { returnObjects: true }) as string[];

  return (
    <>
      <PageHeader title={t("services.title")} lead={t("services.lead")}>
        <div className="mt-10">
          <Button asChild size="lg">
            <Link to={DEMO_PATH}>
              <Mic aria-hidden />
              {t("common.talkToNova")}
            </Link>
          </Button>
        </div>
      </PageHeader>

      <section aria-labelledby="capabilities-title" className="section section-seam-top">
        <div className="container-site">
          <RevealHeading id="capabilities-title" className="text-step-2">
            {t("services.capabilitiesTitle")}
          </RevealHeading>
          <ul className="mt-12 border-t border-border">
            {capabilities.map((c) => (
              <li key={c.title} className="grid gap-3 border-b border-border py-8 md:grid-cols-12 md:gap-8 md:py-10">
                <h3 className="text-step-3 md:col-span-6">{c.title}</h3>
                <p className="max-w-[48ch] text-muted-foreground md:col-span-5 md:col-start-8">{c.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="setup-title" className="section bg-surface-1">
        <div className="container-site grid gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <RevealHeading id="setup-title" className="text-step-2">
              {t("services.setupTitle")}
            </RevealHeading>
            <p className="mt-6 max-w-[40ch] text-muted-foreground">{t("services.setupBody")}</p>
          </div>
          <ul className="border-t border-border lg:col-span-6 lg:col-start-7">
            {setup.map((item) => (
              <li key={item} className="border-b border-border py-6 text-lg text-heading">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="never-title" className="section">
        <div className="container-site grid gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <RevealHeading id="never-title" className="text-step-2">
              {t("services.neverTitle")}
            </RevealHeading>
          </div>
          <ul className="border-t border-border lg:col-span-6 lg:col-start-7">
            {never.map((item) => (
              <li key={item} className="border-b border-border py-6 text-lg text-heading">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CTABlock />
    </>
  );
};

export default Services;
