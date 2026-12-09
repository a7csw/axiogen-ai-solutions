import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import CTABlock from "@/components/CTABlock";
import CallPanel from "@/components/novadent/CallPanel";
import TranscriptPanel from "@/components/novadent/TranscriptPanel";
import BookingsPanel from "@/components/novadent/BookingsPanel";
import { useNovaCall } from "@/hooks/useNovaCall";
import type { NovaLanguage } from "@/lib/vapi/novaConfig";
import { useToast } from "@/hooks/use-toast";
import { usePageMeta } from "@/hooks/usePageMeta";
import { cn } from "@/lib/utils";

// Restyle only: the call logic (useNovaCall, novaConfig) is untouched.
const LANGUAGES: { code: NovaLanguage; native: string; labelKey: string }[] = [
  { code: "en", native: "English", labelKey: "demo.novaDent.languageSelector.english" },
  { code: "tr", native: "Türkçe", labelKey: "demo.novaDent.languageSelector.turkish" },
  { code: "ar", native: "العربية", labelKey: "demo.novaDent.languageSelector.arabic" },
];

const NovaDentDemo = () => {
  const { t } = useTranslation();
  usePageMeta("demo");
  const { toast } = useToast();
  const [language, setLanguage] = useState<NovaLanguage>("en");
  const { status, transcript, bookings, duration, error, startCall, endCall } = useNovaCall();

  const canChangeLanguage = status === "idle" || status === "ended";

  useEffect(() => {
    if (!error) return;
    if (error.kind === "mic") {
      toast({
        variant: "destructive",
        title: t("demo.novaDent.micError.title"),
        description: t("demo.novaDent.micError.description"),
      });
    } else if (error.kind === "missingKey") {
      toast({
        variant: "destructive",
        title: t("demo.novaDent.configError.title"),
        description: t("demo.novaDent.configError.description"),
      });
    } else {
      toast({
        variant: "destructive",
        title: t("demo.novaDent.genericError.title"),
        description: error.message || t("demo.novaDent.genericError.description"),
      });
    }
  }, [error, toast, t]);

  return (
    <>
      {/* Header */}
      <section className="pb-12 pt-[calc(var(--nav-h)+clamp(3rem,8vh,6rem))] md:pb-16">
        <div className="container-site">
          <h1 className="text-step-1 max-w-[18ch]">{t("demo.novaDent.heroHeadline")}</h1>
          <p className="text-lead mt-8 max-w-[52ch] text-muted-foreground">{t("demo.novaDent.heroSubheadline")}</p>
          <p className="mt-4 text-sm text-muted-foreground">{t("demo.novaDent.microcopy.micHint")}</p>
        </div>
      </section>

      {/* Call interface */}
      <section className="section pt-0">
        <div className="container-site">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-8">
            {/* Left column: language + call */}
            <div className="flex flex-col gap-6">
              <div className="rounded-[1.5rem] border border-border bg-surface-1 p-6">
                <p id="demo-language" className="mb-4 text-sm text-muted-foreground">
                  {t("demo.novaDent.languageSelector.label")}
                </p>
                <div role="group" aria-labelledby="demo-language" className="grid grid-cols-3 gap-2">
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
                          "pressable flex flex-col items-center gap-1 rounded-xl border px-2 py-3",
                          selected
                            ? "border-heading bg-muted text-heading"
                            : "border-border text-muted-foreground hover:border-border-strong hover:text-heading",
                          !canChangeLanguage && "cursor-not-allowed opacity-50",
                        )}
                      >
                        <span lang={lang.code} className="text-base font-medium">
                          {lang.native}
                        </span>
                        <span className="text-xs">{t(lang.labelKey)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <CallPanel
                status={status}
                duration={duration}
                onStart={() => startCall(language)}
                onEnd={endCall}
              />
            </div>

            {/* Right column: transcript + bookings */}
            <div className="flex flex-col gap-6">
              <TranscriptPanel transcript={transcript} language={language} />
              <BookingsPanel bookings={bookings} />
            </div>
          </div>
        </div>
      </section>

      <CTABlock />
    </>
  );
};

export default NovaDentDemo;
