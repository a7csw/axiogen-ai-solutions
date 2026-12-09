import { lazy, Suspense, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { useTranslation } from "react-i18next";
import "./i18n";
import Navigation from "./components/Navigation";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import { scrollToTop, startSmoothScroll, whenIdle } from "./motion/runtime";

// Everything except Home is split out; the demo page carries the Vapi SDK,
// which must never weigh on the first visit.
const Services = lazy(() => import("./pages/Services"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const NotFound = lazy(() => import("./pages/NotFound"));
const NovaDentDemo = lazy(() => import("./pages/NovaDentDemo"));
const NovaDentOnePager = lazy(() => import("./pages/NovaDentOnePager"));

const RTL_LANGS = new Set(["ar"]);

const AppContent = () => {
  const { i18n } = useTranslation();
  const { pathname } = useLocation();

  useEffect(() => {
    const lang = (i18n.language || "en").split("-")[0];
    const isRTL = RTL_LANGS.has(lang);
    document.documentElement.dir = isRTL ? "rtl" : "ltr";
    document.documentElement.lang = lang;
  }, [i18n.language]);

  // Smooth scrolling starts once the browser is idle (skipped for reduced motion).
  useEffect(() => whenIdle(() => void startSmoothScroll()), []);

  useEffect(() => {
    scrollToTop();
  }, [pathname]);

  return (
    <>
      <Navigation />
      <main id="main" tabIndex={-1} className="outline-none">
        <Suspense fallback={<div className="min-h-[100svh]" />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/services" element={<Services />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/demo/novadent" element={<NovaDentDemo />} />
            <Route path="/novadent" element={<NovaDentOnePager />} />
            {/* Case studies were removed (no real client results yet). Old links land on Home. */}
            <Route path="/case-studies/*" element={<Navigate to="/" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </>
  );
};

const App = () => (
  <ThemeProvider attribute="class" forcedTheme="dark" defaultTheme="dark" disableTransitionOnChange>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </TooltipProvider>
  </ThemeProvider>
);

export default App;
