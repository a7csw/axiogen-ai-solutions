import type { RefObject } from "react";
import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import Logo from "@/components/Logo";
import { LANGUAGES, type LangCode } from "@/components/LanguageMenu";
import { CAL_URL } from "@/lib/links";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  links: { to: string; label: string }[];
  active: LangCode;
  onLanguage: (code: LangCode) => void;
  returnFocusTo: RefObject<HTMLButtonElement>;
};

/**
 * The small-screen menu. Loaded on demand (first tap or hover of the menu
 * button) so the dialog primitives stay out of the first-paint bundle.
 */
const MobileMenu = ({ open, onOpenChange, links, active, onLanguage, returnFocusTo }: Props) => {
  const { t } = useTranslation();
  const isRTL = active === "ar";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isRTL ? "left" : "right"}
        closeLabel={t("nav.closeMenu")}
        className="flex w-full flex-col border-border p-0 sm:max-w-md"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          (e.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>("nav a")?.focus();
        }}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          returnFocusTo.current?.focus();
        }}
      >
        <SheetTitle className="sr-only">{t("nav.menu")}</SheetTitle>
        <div className="flex h-nav items-center px-[var(--gutter)]">
          <Logo />
        </div>
        <nav aria-label={t("nav.mobileLabel")} className="flex flex-1 flex-col gap-1 px-[var(--gutter)] pt-8">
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
                onClick={() => onLanguage(lang.code)}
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
  );
};

export default MobileMenu;
