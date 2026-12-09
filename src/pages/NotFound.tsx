import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { usePageMeta } from "@/hooks/usePageMeta";

const NotFound = () => {
  const { t } = useTranslation();
  usePageMeta("notFound");

  return (
    <section className="flex min-h-[100svh] items-center pt-nav">
      <div className="container-site flex flex-col items-center text-center">
        <p aria-hidden className="font-display text-hero text-muted-foreground/40">404</p>
        <h1 className="text-step-2 mt-6">{t("notFound.title")}</h1>
        <p className="text-lead mt-6 max-w-[40ch] text-muted-foreground">{t("notFound.message")}</p>
        <Button asChild size="lg" className="mt-10">
          <Link to="/">{t("notFound.returnHome")}</Link>
        </Button>
      </div>
    </section>
  );
};

export default NotFound;
