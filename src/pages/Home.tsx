import { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import HeroVoice from "@/components/home/HeroVoice";
import { Magnetic } from "@/motion/Reveal";
import { usePageMeta } from "@/hooks/usePageMeta";
import { CAL_URL, DEMO_PATH } from "@/lib/links";

const BelowFold = lazy(() => import("@/components/home/BelowFold"));

const Home = () => {
  const { t } = useTranslation();
  usePageMeta("home");

  return (
    <>
      {/* 1. Hero */}
      <section
        aria-labelledby="hero-title"
        className="section-seam-bottom pt-[calc(var(--nav-h)+clamp(2.5rem,7vh,5.5rem))]"
      >
        {/* Mobile: headline, sub-line, actions, voice card (DOM order).
            lg: headline across, then text and card side by side.
            xl: the card moves up beside the headline so the right side carries weight. */}
        <div className="container-site grid gap-x-8 gap-y-10 lg:grid-cols-12 xl:grid-cols-[minmax(0,1fr)_26rem] xl:gap-x-12">
          <h1 id="hero-title" className="text-hero max-w-[14ch] lg:col-span-12 xl:col-span-1 xl:row-start-1 xl:self-end">
            {t("home.hero.title")}
          </h1>
          <div className="lg:col-span-6 xl:col-span-1 xl:col-start-1 xl:row-start-2">
            <p className="text-lead max-w-[66ch] text-muted-foreground">{t("home.hero.description")}</p>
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
          <div className="lg:col-span-6 lg:col-start-7 lg:row-start-2 xl:col-span-1 xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:self-center">
            <HeroVoice />
          </div>
        </div>
      </section>

      {/* 2 to 9: Problem, How Nova works, Languages, Use cases, Demo, How we work, FAQ, Final CTA.
          The placeholder holds a screen of height so the footer never flashes up under the hero. */}
      <Suspense fallback={<div aria-hidden className="min-h-screen" />}>
        <BelowFold />
      </Suspense>
    </>
  );
};

export default Home;
