import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Magnetic, RevealHeading } from "@/motion/Reveal";
import { CAL_URL, WHATSAPP_URL } from "@/lib/links";

/** The closing call to action: an inverted (light) block, centred. */
const CTABlock = ({ bodyKey = "cta.body" }: { bodyKey?: string }) => {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="cta-title" className="theme-invert section">
      <div className="container-site flex flex-col items-center text-center">
        <RevealHeading id="cta-title" className="text-hero max-w-[12ch]">
          {t("cta.title")}
        </RevealHeading>
        <p className="text-lead mt-8 max-w-[44ch] text-muted-foreground">{t(bodyKey)}</p>
        <div className="mt-12 flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row">
          <Magnetic className="w-full sm:w-auto">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <a href={CAL_URL} target="_blank" rel="noopener noreferrer">
                {t("common.bookACall")}
              </a>
            </Button>
          </Magnetic>
          <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
              {t("common.whatsapp")}
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default CTABlock;
