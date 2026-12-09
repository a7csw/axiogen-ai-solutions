import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import CTABlock from "@/components/CTABlock";
import HeroVoice from "@/components/home/HeroVoice";
import HowItWorks from "@/components/home/HowItWorks";
import { DemoBlock, FAQ, HowWeWork, Languages, Problem, UseCases } from "@/components/home/Sections";
import { Magnetic } from "@/motion/Reveal";
import { usePageMeta } from "@/hooks/usePageMeta";
import { CAL_URL, DEMO_PATH } from "@/lib/links";

const Home = () => {
  const { t } = useTranslation();
  usePageMeta("home");

  return (
    <>
      {/* 1. Hero */}
      <section
        aria-labelledby="hero-title"
        className="pb-section pt-[calc(var(--nav-h)+clamp(2.5rem,7vh,5.5rem))]"
      >
        <div className="container-site">
          <h1 id="hero-title" className="text-hero max-w-[14ch]">
            {t("home.hero.title")}
          </h1>
          <div className="mt-10 grid items-start gap-12 lg:mt-14 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-5">
              <p className="text-lead max-w-[42ch] text-muted-foreground">{t("home.hero.description")}</p>
              <div className="mt-10 flex flex-col gap-3 sm:flex-row">
                <Magnetic className="w-full sm:w-auto">
                  <Button asChild size="lg" className="w-full sm:w-auto">
                    <Link to={DEMO_PATH}>
                      <Mic aria-hidden />
                      {t("common.talkToNova")}
                    </Link>
                  </Button>
                </Magnetic>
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
        </div>
      </section>

      <Problem />
      <HowItWorks />
      <Languages />
      <UseCases />
      <DemoBlock />
      <HowWeWork />
      <FAQ />
      <CTABlock />
    </>
  );
};

export default Home;
