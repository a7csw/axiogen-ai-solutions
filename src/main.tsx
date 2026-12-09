import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import i18n, { ensureLanguage } from "./i18n";

// If the visitor's language is Arabic or Turkish, fetch it before the first
// render so the page never paints in English first.
ensureLanguage(i18n.resolvedLanguage || i18n.language).finally(() => {
  if (i18n.language && !i18n.language.startsWith("en")) i18n.changeLanguage(i18n.language);
  createRoot(document.getElementById("root")!).render(<App />);
});
