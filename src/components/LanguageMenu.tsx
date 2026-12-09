import { useEffect, useId, useRef, useState } from "react";
import { Check, Languages } from "lucide-react";

export type LangCode = "en" | "tr" | "ar";

export const LANGUAGES: { code: LangCode; label: string; short: string }[] = [
  { code: "en", label: "English", short: "EN" },
  { code: "tr", label: "Türkçe", short: "TR" },
  { code: "ar", label: "العربية", short: "ع" },
];

type Props = {
  active: LangCode;
  label: string;
  onChange: (code: LangCode) => void;
};

/**
 * Language switcher: a disclosure button and a short list of buttons.
 * Escape closes and returns focus; clicking outside closes. Kept dependency-
 * free so it doesn't pull a positioning engine into the first-paint bundle.
 */
const LanguageMenu = ({ active, label, onChange }: Props) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const current = LANGUAGES.find((l) => l.code === active) ?? LANGUAGES[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    // Tabbing out of the menu closes it, like clicking outside does.
    const onFocusOut = (e: FocusEvent) => {
      const next = e.relatedTarget as Node | null;
      if (next && !rootRef.current?.contains(next)) setOpen(false);
    };
    const root = rootRef.current;
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    root?.addEventListener("focusout", onFocusOut);
    rootRef.current?.querySelector<HTMLButtonElement>("[aria-current='true']")?.focus();
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      root?.removeEventListener("focusout", onFocusOut);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((v) => !v)}
        className="pressable inline-flex h-11 items-center gap-2 rounded-full px-3 text-sm text-muted-foreground hover:bg-muted hover:text-heading"
      >
        <Languages className="h-4 w-4" aria-hidden />
        <span>{current.short}</span>
        <span className="sr-only">
          , {label}: {current.label}
        </span>
      </button>
      {open && (
        <ul
          id={listId}
          className="absolute end-0 top-full z-50 mt-2 w-44 origin-top-right rounded-xl border border-border bg-popover p-1 animate-in fade-in-0 zoom-in-95 duration-150 rtl:origin-top-left"
        >
          {LANGUAGES.map((lang) => (
            <li key={lang.code}>
              <button
                type="button"
                lang={lang.code}
                aria-current={active === lang.code}
                onClick={() => {
                  onChange(lang.code);
                  setOpen(false);
                  buttonRef.current?.focus();
                }}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-start text-[0.9375rem] text-foreground hover:bg-muted focus-visible:bg-muted"
              >
                <span>{lang.label}</span>
                {active === lang.code && <Check className="h-4 w-4" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default LanguageMenu;
