import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Check, Languages, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import Logo from "@/components/Logo";
import { CAL_URL } from "@/lib/links";
import { setScrollLocked } from "@/motion/runtime";
import { cn } from "@/lib/utils";

type LangCode = "en" | "tr" | "ar";

const LANGUAGES: { code: LangCode; label: string; short: string }[] = [
  { code: "en", label: "English", short: "EN" },
  { code: "tr", label: "Türkçe", short: "TR" },
  { code: "ar", label: "العربية", short: "ع" },
];

function normalizeLang(lang: string | undefined): LangCode {
  const base = (lang || "en").split("-")[0].toLowerCase();
  return base === "ar" || base === "tr" ? base : "en";
}

const Navigation = () => {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const active = normalizeLang(i18n.language);
  const isRTL = active === "ar";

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
        <Link to="/" aria-label={t("nav.logoLabel")} className="shrink-0 rounded-sm">
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-8 lg:flex">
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
          <DropdownMenu>
            <DropdownMenuTrigger
              className="pressable inline-flex h-11 items-center gap-2 rounded-full px-3 text-sm text-muted-foreground hover:bg-muted hover:text-heading"
              aria-label={`${t("nav.language")}: ${LANGUAGES.find((l) => l.code === active)?.label}`}
            >
              <Languages className="h-4 w-4" aria-hidden />
              <span>{LANGUAGES.find((l) => l.code === active)?.short}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44 rounded-xl border-border bg-popover p-1">
              {LANGUAGES.map((lang) => (
                <DropdownMenuItem
                  key={lang.code}
                  lang={lang.code}
                  onSelect={() => changeLanguage(lang.code)}
                  className="flex cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-[0.9375rem]"
                >
                  <span>{lang.label}</span>
                  {active === lang.code && <Check className="h-4 w-4" aria-hidden />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Button asChild size="sm" className="hidden h-10 sm:inline-flex">
            <a href={CAL_URL} target="_blank" rel="noopener noreferrer">
              {t("nav.bookACall")}
            </a>
          </Button>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              className="pressable inline-flex h-11 w-11 items-center justify-center rounded-full text-heading hover:bg-muted lg:hidden"
              aria-label={t("nav.menu")}
            >
              <Menu className="h-5 w-5" aria-hidden />
            </SheetTrigger>
            <SheetContent
              side={isRTL ? "left" : "right"}
              closeLabel={t("nav.closeMenu")}
              className="flex w-full flex-col border-border p-0 sm:max-w-md"
            >
              <SheetTitle className="sr-only">{t("nav.menu")}</SheetTitle>
              <div className="flex h-nav items-center px-[var(--gutter)]">
                <Logo />
              </div>
              <nav aria-label="Mobile" className="flex flex-1 flex-col gap-1 px-[var(--gutter)] pt-8">
                {[{ to: "/", label: t("nav.home") }, ...links].map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end
                    className={({ isActive }) =>
                      cn(
                        "font-display text-step-3 py-3 transition-colors",
                        isActive ? "text-heading" : "text-muted-foreground hover:text-heading",
                      )
                    }
                  >
                    {link.label}
                  </NavLink>
                ))}
              </nav>
              <div className="flex flex-col gap-4 border-t border-border px-[var(--gutter)] py-6">
                <div role="group" aria-label={t("nav.language")} className="grid grid-cols-3 gap-2">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      lang={lang.code}
                      onClick={() => changeLanguage(lang.code)}
                      aria-pressed={active === lang.code}
                      className={cn(
                        "pressable h-11 rounded-full border text-sm",
                        active === lang.code
                          ? "border-heading text-heading"
                          : "border-border text-muted-foreground hover:text-heading",
                      )}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
                <Button asChild size="lg" className="w-full">
                  <a href={CAL_URL} target="_blank" rel="noopener noreferrer">
                    {t("nav.bookACall")}
                  </a>
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
};

export default Navigation;
