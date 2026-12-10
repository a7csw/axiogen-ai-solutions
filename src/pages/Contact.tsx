import { useTranslation } from "react-i18next";
import { ArrowUpRight, Calendar, Mail, MessageCircle, Phone, type LucideIcon } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { usePageMeta } from "@/hooks/usePageMeta";
import { CAL_URL, EMAIL, PHONE_DISPLAY, PHONE_TEL, WHATSAPP_URL } from "@/lib/links";

type Row = {
  icon: LucideIcon;
  title: string;
  value: string;
  href: string;
  external?: boolean;
  ltr?: boolean;
};

const Contact = () => {
  const { t } = useTranslation();
  usePageMeta("contact");

  const rows: Row[] = [
    { icon: MessageCircle, title: t("contact.whatsapp.title"), value: t("contact.whatsapp.action"), href: WHATSAPP_URL, external: true },
    { icon: Calendar, title: t("contact.call.title"), value: t("contact.call.action"), href: CAL_URL, external: true },
    { icon: Mail, title: t("contact.email.title"), value: EMAIL, href: `mailto:${EMAIL}`, ltr: true },
    { icon: Phone, title: t("contact.phone.title"), value: PHONE_DISPLAY, href: `tel:${PHONE_TEL}`, ltr: true },
  ];

  return (
    <>
      <PageHeader title={t("contact.title")} lead={t("contact.lead")} />
      <section className="section section-seam-top">
        <div className="container-site">
          <ul className="border-t border-border">
            {rows.map(({ icon: Icon, title, value, href, external, ltr }) => (
              <li key={title}>
                <a
                  href={href}
                  {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-5 border-b border-border py-7 transition-colors duration-200 hover:bg-surface-1 md:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_auto] md:gap-8 md:px-4"
                >
                  <Icon className="h-5 w-5 text-muted-foreground" aria-hidden />
                  <span className="text-step-3 font-display text-heading">{title}</span>
                  <span
                    dir={ltr ? "ltr" : undefined}
                    className="col-start-2 row-start-2 text-muted-foreground md:col-start-3 md:row-start-1 md:text-lg md:text-heading"
                  >
                    {value}
                    {external && <span className="sr-only"> ({t("common.opensInNewTab")})</span>}
                  </span>
                  <span aria-hidden className="rtl-flip inline-flex">
                    <ArrowUpRight className="h-5 w-5 text-muted-foreground transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
};

export default Contact;
