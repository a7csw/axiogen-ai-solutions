import { useTranslation } from "react-i18next";
import { CalendarCheck } from "lucide-react";
import type { CapturedRequest } from "@/hooks/useNovaSquadCall";

const LOCALE: Record<string, string> = { en: "en-GB", tr: "tr-TR", ar: "ar" };

function formatStart(iso: string | undefined, lang: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(LOCALE[lang] ?? "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Istanbul",
  }).format(d);
}

/** Meetings and callbacks Nova asked the server to create during the call. */
const RequestsPanel = ({ requests }: { requests: CapturedRequest[] }) => {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language || "en").split("-")[0];
  const k = (key: string) => t(`demo.novaEstate.requests.${key}`);

  return (
    <div className="rounded-[1.5rem] border border-border bg-surface-1 p-6">
      <div className="mb-4 flex items-center gap-2">
        <CalendarCheck className="h-5 w-5 text-muted-foreground" aria-hidden />
        <h2 className="font-sans text-lg font-medium leading-none text-heading">{k("title")}</h2>
      </div>
      {requests.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">{k("empty")}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {requests.map((r) => {
            const when = formatStart(r.start, lang);
            return (
              <li key={r.id} className="rounded-xl border border-border bg-background p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-medium text-heading">
                    {k(r.kind)}
                    {r.urgent && <span className="ms-2 text-sm font-normal text-muted-foreground">({k("urgent")})</span>}
                  </p>
                  <p className="text-sm text-muted-foreground">{k("pending")}</p>
                </div>
                <dl className="mt-2 grid gap-1 text-sm text-foreground">
                  {r.name && <dd dir="auto">{r.name}</dd>}
                  {when && (
                    <dd>
                      {when}, {k("timeZone")}
                    </dd>
                  )}
                  {r.listingRefs.length > 0 && <dd className="tabular-nums">{r.listingRefs.join(", ")}</dd>}
                </dl>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default RequestsPanel;
