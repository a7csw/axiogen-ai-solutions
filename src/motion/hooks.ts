import { useEffect, useRef, useState, type DependencyList, type RefObject } from "react";
import type { gsap as GSAP } from "gsap";
import { finePointer, loadMotion, prefersReducedMotion, type Motion } from "./runtime";

/**
 * GSAP in React without putting GSAP in the main bundle: loads the runtime,
 * then runs `setup` inside a gsap.context scoped to `scope`. Everything the
 * setup creates (tweens, ScrollTriggers, SplitText) is reverted on cleanup.
 * Skipped entirely when the visitor prefers reduced motion.
 */
export function useGsap(
  scope: RefObject<HTMLElement>,
  setup: (motion: Motion) => void | (() => void),
  deps: DependencyList = [],
) {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let cancelled = false;
    let ctx: ReturnType<typeof GSAP.context> | undefined;
    let cleanup: void | (() => void);
    loadMotion().then((motion) => {
      if (cancelled || !scope.current) return;
      ctx = motion.gsap.context(() => {
        cleanup = setup(motion);
      }, scope.current);
    });
    return () => {
      cancelled = true;
      if (typeof cleanup === "function") cleanup();
      ctx?.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => prefersReducedMotion());
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window === "undefined" ? false : window.matchMedia(query).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

type PointerFollowOptions = {
  /** How much of the pointer offset to follow (0–1). */
  strength: number;
  /** Max travel in px (magnetic) or degrees (tilt). */
  max: number;
  mode: "magnetic" | "tilt";
};

/**
 * Pointer-follow for fine pointers only: a magnetic pull (translate) or a
 * small 3D tilt. Eased by a per-frame lerp so it settles instead of snapping.
 */
export function usePointerFollow<T extends HTMLElement>({ strength, max, mode }: PointerFollowOptions) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !finePointer()) return;

    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let raf = 0;

    const clamp = (v: number) => Math.max(-max, Math.min(max, v));

    const render = () => {
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      if (mode === "magnetic") {
        el.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`;
      } else {
        el.style.transform = `perspective(900px) rotateX(${(-cy).toFixed(2)}deg) rotateY(${cx.toFixed(2)}deg)`;
      }
      if (Math.abs(tx - cx) > 0.01 || Math.abs(ty - cy) > 0.01) {
        raf = requestAnimationFrame(render);
      } else {
        raf = 0;
      }
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(render);
    };

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      if (mode === "magnetic") {
        tx = clamp(dx * strength);
        ty = clamp(dy * strength);
      } else {
        tx = clamp((dx / (r.width / 2)) * max * strength);
        ty = clamp((dy / (r.height / 2)) * max * strength);
      }
      kick();
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      kick();
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
      el.style.transform = "";
    };
  }, [strength, max, mode]);

  return ref;
}
