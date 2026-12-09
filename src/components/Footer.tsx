import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Logo from "@/components/Logo";
import { CAL_URL, EMAIL, PHONE_DISPLAY, PHONE_TEL, WHATSAPP_URL } from "@/lib/links";

const Footer = () => {
  const { t } = useTranslation();
  const linkClass = "link-underline text-muted-foreground transition-colors duration-200 hover:text-heading";

  return (
    <footer className="border-t border-border">
      <div className="container-site grid gap-12 py-16 md:grid-cols-12 md:py-20">
        <div className="md:col-span-5">
          <Logo className="h-8" />
          <p className="mt-5 max-w-xs text-muted-foreground">{t("footer.description")}</p>
        </div>

        <nav aria-labelledby="footer-pages" className="md:col-span-3">
          <h2 id="footer-pages" className="font-sans text-sm font-medium text-heading">
            {t("footer.pages")}
          </h2>
          <ul className="mt-4 space-y-3">
            <li><Link to="/" className={linkClass}>{t("nav.home")}</Link></li>
            <li><Link to="/services" className={linkClass}>{t("nav.services")}</Link></li>
            <li><Link to="/demo/novadent" className={linkClass}>{t("nav.demo")}</Link></li>
            <li><Link to="/about" className={linkClass}>{t("nav.about")}</Link></li>
            <li><Link to="/contact" className={linkClass}>{t("nav.contact")}</Link></li>
          </ul>
        </nav>

        <div className="md:col-span-4">
          <h2 className="font-sans text-sm font-medium text-heading">{t("footer.contact")}</h2>
          <ul className="mt-4 space-y-3">
            <li><a href={`mailto:${EMAIL}`} className={linkClass}>{EMAIL}</a></li>
            <li><a href={`tel:${PHONE_TEL}`} className={linkClass} dir="ltr">{PHONE_DISPLAY}</a></li>
            <li>
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
                {t("common.whatsapp")}
              </a>
            </li>
            <li>
              <a href={CAL_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
                {t("common.bookACall")}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="container-site border-t border-border py-6 text-sm text-muted-foreground">
        © {new Date().getFullYear()} Axiogen. {t("footer.allRightsReserved")}
      </div>
    </footer>
  );
};

export default Footer;
