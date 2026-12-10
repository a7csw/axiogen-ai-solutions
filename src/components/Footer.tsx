import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Logo from "@/components/Logo";
import { CAL_URL, EMAIL, PHONE_DISPLAY, PHONE_TEL, WHATSAPP_URL } from "@/lib/links";

const Footer = () => {
  const { t } = useTranslation();
  // 44px rows for touch; the underline sits on the inner span so it stays under the text.
  const linkClass = "inline-flex min-h-11 items-center text-muted-foreground transition-colors duration-200 hover:text-heading";

  return (
    <footer className="border-t border-border">
      <div className="container-site grid gap-12 py-[calc(var(--section-y)/2)] md:grid-cols-12">
        <div className="md:col-span-5">
          <Logo className="h-8" />
          <p className="mt-5 max-w-xs text-muted-foreground">{t("footer.description")}</p>
        </div>

        <nav aria-labelledby="footer-pages" className="md:col-span-3">
          <h2 id="footer-pages" className="font-sans text-sm font-medium text-heading">
            {t("footer.pages")}
          </h2>
          <ul className="mt-2">
            <li><Link to="/" className={linkClass}><span className="link-underline">{t("nav.home")}</span></Link></li>
            <li><Link to="/services" className={linkClass}><span className="link-underline">{t("nav.services")}</span></Link></li>
            <li><Link to="/demo/novadent" className={linkClass}><span className="link-underline">{t("nav.demo")}</span></Link></li>
            <li><Link to="/about" className={linkClass}><span className="link-underline">{t("nav.about")}</span></Link></li>
            <li><Link to="/contact" className={linkClass}><span className="link-underline">{t("nav.contact")}</span></Link></li>
          </ul>
        </nav>

        <div className="md:col-span-4">
          <h2 className="font-sans text-sm font-medium text-heading">{t("footer.contact")}</h2>
          <ul className="mt-2">
            <li><a href={`mailto:${EMAIL}`} className={linkClass}><span className="link-underline">{EMAIL}</span></a></li>
            <li><a href={`tel:${PHONE_TEL}`} className={linkClass} dir="ltr"><span className="link-underline">{PHONE_DISPLAY}</span></a></li>
            <li>
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className={linkClass}><span className="link-underline">{t("common.whatsapp")}</span></a>
            </li>
            <li>
              <a href={CAL_URL} target="_blank" rel="noopener noreferrer" className={linkClass}><span className="link-underline">{t("common.bookACall")}</span></a>
            </li>
          </ul>
        </div>
      </div>
      <div className="container-site">
        <p className="border-t border-border py-6 text-sm text-muted-foreground">© {new Date().getFullYear()} Axiogen</p>
      </div>
    </footer>
  );
};

export default Footer;
