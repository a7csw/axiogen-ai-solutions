import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TranscriptEntry } from "@/hooks/useNovaCall";

/**
 * Transcript for a multilingual call: the caller may speak any of the three
 * languages, so each bubble sets its own direction from its text (dir="auto").
 */
const TranscriptPanel = ({ transcript }: { transcript: TranscriptEntry[] }) => {
  const { t } = useTranslation();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [transcript]);

  return (
    <div className="flex h-[420px] flex-col rounded-[1.5rem] border border-border bg-surface-1">
      <div className="flex items-center gap-2 p-6 pb-3">
        <MessageSquare className="h-5 w-5 text-muted-foreground" aria-hidden />
        <h2 className="font-sans text-lg font-medium leading-none text-heading">{t("demo.novaDent.transcriptPanel.title")}</h2>
      </div>
      {transcript.length === 0 ? (
        <div className="flex flex-1 items-center justify-center px-6 text-center">
          <p className="text-sm text-muted-foreground">{t("demo.novaDent.transcriptPanel.empty")}</p>
        </div>
      ) : (
        <div ref={scrollRef} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-6 pb-6" aria-live="polite">
          {transcript.map((entry) => {
            const isUser = entry.role === "user";
            return (
              <div key={entry.id} className={cn("flex w-full", isUser ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-4 py-2.5 text-[0.9375rem]",
                    isUser ? "rounded-ee-sm bg-primary text-primary-foreground" : "rounded-es-sm bg-surface-2 text-heading",
                  )}
                >
                  <p className="mb-1 text-xs font-medium opacity-70">
                    {isUser ? t("demo.novaDent.transcriptPanel.you") : t("demo.novaDent.transcriptPanel.nova")}
                  </p>
                  <p dir="auto" className="leading-relaxed">
                    {entry.text}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TranscriptPanel;
