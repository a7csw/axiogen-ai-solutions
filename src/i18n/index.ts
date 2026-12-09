import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

// English ships in the main bundle (default and fallback). Arabic and Turkish
// are fetched only when chosen, so most visitors don't download all three.
import enTranslations from "../locales/en/translation.json";

const lazyLocales: Record<string, () => Promise<{ default: Record<string, unknown> }>> = {
  ar: () => import("../locales/ar/translation.json"),
  tr: () => import("../locales/tr/translation.json"),
};

export async function ensureLanguage(lng: string | undefined) {
  const base = (lng || "en").split("-")[0];
  const loader = lazyLocales[base];
  if (!loader || i18n.hasResourceBundle(base, "translation")) return;
  const mod = await loader();
  i18n.addResourceBundle(base, "translation", mod.default, true, true);
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: { en: { translation: enTranslations } },
    partialBundledLanguages: true,
    supportedLngs: ["en", "ar", "tr"],
    nonExplicitSupportedLngs: true,
    fallbackLng: "en",
    debug: false,
    interpolation: { escapeValue: false },
    detection: {
      order: ["localStorage", "navigator"],
      caches: ["localStorage"],
    },
  });

// Load a lazily bundled language before switching to it, so the UI never
// flashes English keys mid-switch.
const originalChange = i18n.changeLanguage.bind(i18n);
i18n.changeLanguage = (async (lng?: string, ...rest: unknown[]) => {
  await ensureLanguage(lng);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (originalChange as any)(lng, ...rest);
}) as typeof i18n.changeLanguage;

export default i18n;
