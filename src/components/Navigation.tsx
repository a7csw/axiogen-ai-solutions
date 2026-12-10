import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import LanguageMenu, { type LangCode } from "@/components/LanguageMenu";
import Logo from "@/components/Logo";
import { CAL_URL } from "@/lib/links";
import { setScrollLocked } from "@/motion/runtime";
import { cn } from "@/lib/utils";

const importMobileMenu = () => import("@/components/MobileMenu");
const MobileMenu = lazy(importMobileMenu);
const loadMobileMenu = () => {
  void importMobileMenu();
};

function normalizeLang(lang: string | undefined): LangCode {
  const base = (lang || "en").split("-")[0].toLowerCase();
  return base === "ar" || base === "tr" ? base : "en";
}

const Navigation = () => {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menuRequested, setMenuRequested] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const active = normalizeLang(i18n.language);

  const changeLanguage = (lng: LangCode) => {
    i18n.changeLanguage(lng);
    localStorage.setItem("i18nextLng", lng);
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => setScrollLocked(open), [open]);

  const links = [
    { to: "/services", label: t("nav.services") },
    { to: "/demo/novadent", label: t("nav.demo") },
    { to: "/about", label: t("nav.about") },
    { to: "/contact", label: t("nav.contact") },
  ];

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-200",
        scrolled || open
          ? "border-border bg-background/85 backdrop-blur-md"
          : "border-transparent bg-transparent",
      )}
    >
      <a
        href="#main"
        className="sr-only-focusable absolute start-4 top-3 z-50 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
      >
        {t("nav.skipToContent")}
      </a>
      <div className="container-site flex h-nav items-center justify-between gap-6">
        <Link to="/" aria-label={t("nav.logoLabel")} className="inline-flex h-11 shrink-0 items-center rounded-sm">
          <Logo />
        </Link>

        <nav aria-label={t("nav.mainLabel")} className="hidden items-center gap-8 lg:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                cn(
                  "link-underline text-[0.9375rem] transition-colors duration-200",
                  isActive ? "text-heading" : "text-muted-foreground hover:text-heading",
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageMenu active={active} label={t("nav.language")} onChange={changeLanguage} />

          <Button asChild size="sm" className="hidden h-10 sm:inline-flex">
            <a href={CAL_URL} target="_blank" rel="noopener noreferrer">
              {t("nav.bookACall")}
            </a>
          </Button>

          <button
            ref={menuButtonRef}
            type="button"
            aria-label={t("nav.menu")}
            aria-haspopup="dialog"
            aria-expanded={open}
            onPointerEnter={loadMobileMenu}
            onFocus={loadMobileMenu}
            onClick={() => {
              setMenuRequested(true);
              setOpen(true);
            }}
            className="pressable inline-flex h-11 w-11 items-center justify-center rounded-full text-heading hover:bg-muted lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden />
          </button>
          {menuRequested && (
            <Suspense fallback={null}>
              <MobileMenu
                open={open}
                onOpenChange={setOpen}
                links={links}
                active={active}
                onLanguage={changeLanguage}
                returnFocusTo={menuButtonRef}
              />
            </Suspense>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navigation;
