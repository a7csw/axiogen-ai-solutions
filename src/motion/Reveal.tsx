import { useRef, type ElementType, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { usePointerFollow, useGsap } from "./hooks";

type RevealHeadingProps = {
  as?: ElementType;
  className?: string;
  children: ReactNode;
  id?: string;
};

/**
 * A section headline that rises line by line from a mask as it scrolls in.
 * The text is in the DOM and visible without JavaScript; it is only hidden at
 * runtime, right before it animates. Arabic is revealed as a whole block
 * (splitting a cursive script into lines is not worth the risk of breaking
 * its joins).
 */
export function RevealHeading({ as: Tag = "h2", className, children, id }: RevealHeadingProps) {
  const ref = useRef<HTMLElement>(null);
  const { i18n } = useTranslation();
  const isArabic = i18n.language?.startsWith("ar");

  useGsap(
    ref,
    ({ gsap, SplitText }) => {
      const el = ref.current;
      if (!el) return;
      const trigger = { trigger: el, start: "top 88%", once: true };

      if (isArabic) {
        gsap.from(el, { y: 24, opacity: 0, duration: 0.7, scrollTrigger: trigger });
        return;
      }

      const split = SplitText.create(el, {
        type: "lines",
        mask: "lines",
        autoSplit: true,
        onSplit(self) {
          return gsap.from(self.lines, {
            yPercent: 105,
            duration: 0.75,
            stagger: 0.07,
            scrollTrigger: trigger,
          });
        },
      });
      return () => split.revert();
    },
    [isArabic, children],
  );

  return (
    <Tag ref={ref} id={id} className={className}>
      {children}
    </Tag>
  );
}

/** Magnetic wrapper for a primary CTA: the button leans toward the pointer. */
export function Magnetic({ children, className }: { children: ReactNode; className?: string }) {
  const ref = usePointerFollow<HTMLSpanElement>({ strength: 0.22, max: 8, mode: "magnetic" });
  return (
    <span ref={ref} className={cn("inline-flex will-change-transform", className)}>
      {children}
    </span>
  );
}

/** Small 3D tilt toward the pointer (max 4°). */
export function Tilt({ children, className }: { children: ReactNode; className?: string }) {
  const ref = usePointerFollow<HTMLDivElement>({ strength: 1, max: 4, mode: "tilt" });
  return (
    <div ref={ref} className={cn("will-change-transform", className)}>
      {children}
    </div>
  );
}
