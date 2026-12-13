import { useTranslation } from "react-i18next";
import { realestateListings } from "../../../nova/businesses/realestate-listings";
import type { Lang } from "../../../nova/types";
import { cn } from "@/lib/utils";

// Arabic pages show Latin digits elsewhere on the site, so prices use en-US there too.
const LOCALE: Record<Lang, string> = { en: "en-US", tr: "tr-TR", ar: "en-US" };

/** The fictional listings Nova answers from, so testers know what to ask about. */
const ListingsPanel = () => {
  const { t, i18n } = useTranslation();
  const raw = (i18n.language || "en").split("-")[0];
  const lang: Lang = raw === "ar" || raw === "tr" ? raw : "en";
  const k = (key: string) => t(`demo.novaEstate.listings.${key}`);
  const price = new Intl.NumberFormat(LOCALE[lang], { style: "currency", currency: "USD", maximumFractionDigits: 0 });

  return (
    <div>
      <h2 className="text-step-3 mb-6 text-heading">{k("title")}</h2>
      <div className="hidden grid-cols-[5rem_minmax(0,1fr)_minmax(0,0.8fr)_8rem_7rem] gap-4 border-b border-border pb-3 text-sm text-muted-foreground md:grid">
        <span>{k("ref")}</span>
        <span>{k("home")}</span>
        <span>{k("area")}</span>
        <span className="text-end">{k("price")}</span>
        <span className="text-end">{k("status")}</span>
      </div>
      <ul>
        {realestateListings.map((l) => (
          <li
            key={l.ref}
            className={cn(
              "grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 border-b border-border py-4 md:grid-cols-[5rem_minmax(0,1fr)_minmax(0,0.8fr)_8rem_7rem] md:items-baseline",
              l.status !== "available" && "text-muted-foreground",
            )}
          >
            <span className="order-4 text-sm tabular-nums text-muted-foreground md:order-none md:text-base" dir="ltr">
              {l.ref}
            </span>
            <span className="order-1 col-span-2 font-medium text-heading md:order-none md:col-span-1">{l.title[lang]}</span>
            <span className="order-2 text-sm md:order-none md:text-base">
              {l.neighbourhood}, {l.district}
            </span>
            <span className="order-3 text-end tabular-nums md:order-none"><bdi dir="ltr">{price.format(l.priceUSD)}</bdi>
            </span>
            <span className="order-5 text-end text-sm md:order-none md:text-base">{k(l.status)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ListingsPanel;
