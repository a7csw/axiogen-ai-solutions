import { useEffect } from "react";
import { useTranslation } from "react-i18next";

/** Sets the document title and meta description from `meta.<key>` locale strings. */
export function usePageMeta(key: string) {
  const { t, i18n } = useTranslation();
  useEffect(() => {
    const title = t(`meta.${key}.title`);
    document.title = title;
    const descKey = `meta.${key}.description`;
    if (i18n.exists(descKey)) {
      const desc = t(descKey);
      document.querySelector('meta[name="description"]')?.setAttribute("content", desc);
      document.querySelector('meta[property="og:title"]')?.setAttribute("content", title);
      document.querySelector('meta[property="og:description"]')?.setAttribute("content", desc);
    }
  }, [key, t, i18n, i18n.language]);
}
