import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import CTABlock from "@/components/CTABlock";
import { Toaster } from "@/components/ui/toaster";
import CallPanel from "@/components/novadent/CallPanel";
import TranscriptPanel from "@/components/novaestate/TranscriptPanel";
import RequestsPanel from "@/components/novaestate/RequestsPanel";
import ListingsPanel from "@/components/novaestate/ListingsPanel";
import { useNovaSquadCall, type DemoLanguage } from "@/hooks/useNovaSquadCall";
import { useToast } from "@/hooks/use-toast";
import { usePageMeta } from "@/hooks/usePageMeta";
import { cn } from "@/lib/utils";

/**
 * Nova v1 demo for a fictional real estate agency (Istanbul is allowed on
 * this page only). The squad comes from GET /api/nova/squad. "All three"
 * starts the greeter; a single language starts that member directly.
 * Copy must not claim automatic language detection until real test calls
 * confirm it (see docs/nova-v1/).
 */
const LANGUAGES: { code: DemoLanguage; native?: string }[] = [
  { code: "auto" },
  { code: "en", native: "English" },
  { code: "tr", native: "Türkçe" },
  { code: "ar", native: "العربية" },
];

const NovaEstateDemo = () => {
  const { t } = useTranslation();
  usePageMeta("novaestate");
  const { toast } = useToast();
  const [language, setLanguage] = useState<DemoLanguage>("auto");
  const { status, transcript, requests, duration, error, startCall, endCall } = useNovaSquadCall("realestate-demo");
  const canChangeLanguage = status === "idle" || status === "ended";
  const k = (key: string) => t(`demo.novaEstate.${key}`);

  useEffect(() => {
    if (!error) return;
    const base = error.kind === "mic" ? "micError" : error.kind === "missingKey" ? "configError" : "genericError";
    toast({
      variant: "destructive",
      title: t(`demo.novaDent.${base}.title`),
      description: t(`demo.novaDent.${base}.description`),
    });
  }, [error, toast, t]);

  return (
    <>
      <Toaster />
      <section className="pb-10 pt-[calc(var(--nav-h)+clamp(2rem,6vh,4rem))]">
        <div className="container-site grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-8">
          <h1 className="text-step-2 max-w-[18ch] lg:col-span-7">{k("heroHeadline")}</h1>
          <div className="lg:col-span-5">
            <p className="max-w-[52ch] text-muted-foreground">{k("heroSubheadline")}</p>
            <p className="mt-3 text-sm text-muted-foreground">{t("demo.novaDent.microcopy.micHint")}</p>
          </div>
        </div>
      </section>

      <section className="section section-seam-bottom pt-0">
        <div className="container-site">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-8">
            <div className="flex flex-col gap-6">
              <div className="rounded-[1.5rem] border border-border bg-surface-1 p-6">
                <p id="estate-language" className="mb-4 text-sm text-muted-foreground">
                  {k("languageSelector.label")}
                </p>
                <div role="group" aria-labelledby="estate-language" className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
                  {LANGUAGES.map((lang) => {
                    const selected = language === lang.code;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        disabled={!canChangeLanguage}
                        onClick={() => setLanguage(lang.code)}
                        aria-pressed={selected}
                        className={cn(
                          "pressable flex min-h-[3.5rem] flex-col items-center justify-center gap-1 rounded-xl border px-2 py-3 text-center disabled:cursor-not-allowed disabled:opacity-50",
                          selected
                            ? "border-heading bg-muted text-heading"
                            : "border-border text-muted-foreground enabled:hover:border-border-strong enabled:hover:text-heading",
                        )}
                      >
                        {lang.native ? (
                          <span lang={lang.code} className="text-base font-medium">
                            {lang.native}
                          </span>
                        ) : (
                          <>
                            <span className="text-base font-medium">{k("languageSelector.auto")}</span>
                            <span className="text-xs">{k("languageSelector.autoHint")}</span>
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <CallPanel status={status} duration={duration} onStart={() => startCall(language)} onEnd={endCall} />

              <div className="flex flex-col gap-2 px-1 text-sm text-muted-foreground">
                <p>{k("privacyNote")}</p>
                <p>{k("personNote")}</p>
                <p>{k("fictionalNote")}</p>
              </div>
            </div>

            <div className="flex flex-col gap-6">
              <TranscriptPanel transcript={transcript} />
              <RequestsPanel requests={requests} />
            </div>
          </div>
        </div>
      </section>

      <section className="section section-seam-top">
        <div className="container-site">
          <ListingsPanel />
        </div>
      </section>

      <CTABlock bodyKey="cta.bodyDemo" />
    </>
  );
};

export default NovaEstateDemo;
