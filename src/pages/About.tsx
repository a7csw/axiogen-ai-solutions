import { useTranslation } from "react-i18next";
import CTABlock from "@/components/CTABlock";
import PageHeader from "@/components/PageHeader";
import { RevealHeading } from "@/motion/Reveal";
import { usePageMeta } from "@/hooks/usePageMeta";

const About = () => {
  const { t } = useTranslation();
  usePageMeta("about");
  const principles = t("about.principles", { returnObjects: true }) as { title: string; body: string }[];

  return (
    <>
      <PageHeader title={t("about.title")} lead={t("about.lead")} />

      <section className="section pt-0">
        <div className="container-site grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 text-lead text-foreground lg:col-span-7 lg:col-start-6">
            <p className="max-w-[52ch]">{t("about.body1")}</p>
            <p className="max-w-[52ch]">{t("about.body2")}</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="principles-title" className="section bg-surface-1">
        <div className="container-site">
          <RevealHeading id="principles-title" className="text-step-2">
            {t("about.principlesTitle")}
          </RevealHeading>
          <ul className="mt-16 grid gap-12 md:grid-cols-3 md:gap-8">
            {principles.map((p) => (
              <li key={p.title} className="border-t border-border-strong pt-6">
                <h3 className="text-step-3">{p.title}</h3>
                <p className="mt-3 text-muted-foreground">{p.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CTABlock />
    </>
  );
};

export default About;
