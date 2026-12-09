/**
 * Motion runtime: GSAP, ScrollTrigger, SplitText and Lenis are loaded lazily
 * (dynamic import) so none of them sit in the first-paint bundle.
 * Nothing here runs when the visitor prefers reduced motion.
 */
import type { gsap as GSAP } from "gsap";
import type { ScrollTrigger as ScrollTriggerType } from "gsap/ScrollTrigger";
import type { SplitText as SplitTextType } from "gsap/SplitText";
import type Lenis from "lenis";

export type Motion = {
  gsap: typeof GSAP;
  ScrollTrigger: typeof ScrollTriggerType;
  SplitText: typeof SplitTextType;
};

let motionPromise: Promise<Motion> | null = null;
let lenis: Lenis | null = null;
let lenisStarting = false;

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function finePointer(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

export function loadMotion(): Promise<Motion> {
  if (!motionPromise) {
    motionPromise = Promise.all([
      import("gsap"),
      import("gsap/ScrollTrigger"),
      import("gsap/SplitText"),
    ]).then(([g, st, sp]) => {
      const gsap = g.gsap;
      gsap.registerPlugin(st.ScrollTrigger, sp.SplitText);
      gsap.defaults({ ease: "expo.out" });
      return { gsap, ScrollTrigger: st.ScrollTrigger, SplitText: sp.SplitText };
    });
  }
  return motionPromise;
}

/** Start Lenis smooth scrolling, driven by the GSAP ticker so ScrollTrigger stays in sync. */
export async function startSmoothScroll(): Promise<void> {
  if (lenis || lenisStarting || prefersReducedMotion()) return;
  lenisStarting = true;
  const [{ default: LenisCtor }, motion] = await Promise.all([import("lenis"), loadMotion()]);
  if (prefersReducedMotion()) {
    lenisStarting = false;
    return;
  }
  const instance = new LenisCtor({ lerp: 0.12, wheelMultiplier: 1, anchors: true });
  instance.on("scroll", motion.ScrollTrigger.update);
  motion.gsap.ticker.add((time) => instance.raf(time * 1000));
  motion.gsap.ticker.lagSmoothing(0);
  lenis = instance;
  lenisStarting = false;
}

export function getLenis(): Lenis | null {
  return lenis;
}

export function scrollToTop(): void {
  if (lenis) {
    lenis.scrollTo(0, { immediate: true, force: true });
  } else {
    window.scrollTo(0, 0);
  }
}

export function setScrollLocked(locked: boolean): void {
  if (lenis) {
    if (locked) lenis.stop();
    else lenis.start();
  }
}

/** Run after the browser is idle, so motion code never competes with first paint. */
export function whenIdle(cb: () => void): () => void {
  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (w.requestIdleCallback) {
    const id = w.requestIdleCallback(cb, { timeout: 1500 });
    return () => w.cancelIdleCallback?.(id);
  }
  const id = window.setTimeout(cb, 200);
  return () => window.clearTimeout(id);
}
