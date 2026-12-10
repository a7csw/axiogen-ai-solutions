import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/motion/hooks";

/**
 * The hero's signature: a voice waveform and a transcript that types the same
 * greeting in Arabic, English and Turkish in turn. The greetings are fixed
 * (they are what Nova says), whatever language the site is in.
 */
const GREETINGS = [
  { lang: "ar", dir: "rtl", label: "العربية", text: "أهلاً، شكراً لاتصالك. معك نوفا، كيف يمكنني مساعدتك؟" },
  { lang: "en", dir: "ltr", label: "English", text: "Hello, thanks for calling. This is Nova. How can I help?" },
  { lang: "tr", dir: "ltr", label: "Türkçe", text: "Merhaba, aradığınız için teşekkürler. Ben Nova, nasıl yardımcı olabilirim?" },
] as const;

const CHAR_MS = 38;
const HOLD_MS = 1800;
const GAP_MS = 450;

const HeroVoice = () => {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const speakingRef = useRef(false);
  const [index, setIndex] = useState(0);
  const [chars, setChars] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  // WCAG 2.2.2: the loop runs on its own, so it can be paused.
  const [paused, setPaused] = useState(false);
  const indexRef = useRef(0);
  const animate = !reduced && !paused;

  // Typing loop: type, hold, short silence, next language.
  useEffect(() => {
    if (!animate) {
      // Paused: show the current greeting in full, quietly.
      speakingRef.current = false;
      setSpeaking(false);
      setChars(GREETINGS[indexRef.current].text.length);
      return;
    }
    let timer = 0;
    let li = indexRef.current;
    let n = 0;
    const tick = () => {
      const text = GREETINGS[li].text;
      if (n < text.length) {
        n += 1;
        setChars(n);
        speakingRef.current = true;
        setSpeaking(true);
        timer = window.setTimeout(tick, CHAR_MS + (text[n - 1] === "," || text[n - 1] === "." ? 160 : 0));
        return;
      }
      speakingRef.current = false;
      setSpeaking(false);
      timer = window.setTimeout(() => {
        li = (li + 1) % GREETINGS.length;
        indexRef.current = li;
        n = 0;
        setIndex(li);
        setChars(0);
        timer = window.setTimeout(tick, GAP_MS);
      }, HOLD_MS);
    };
    setChars(0);
    timer = window.setTimeout(tick, 600);
    return () => window.clearTimeout(timer);
  }, [animate]);

  // Waveform: canvas bars, eased toward a speech-shaped envelope.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const color = `hsl(${getComputedStyle(canvas).getPropertyValue("--heading").trim()})`;
    const BAR = 3;
    const GAP = 4;
    let heights: number[] = [];
    let env = animate ? 0.1 : 0.75;
    let raf = 0;
    let visible = true;
    let w = 0;
    let h = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      heights = new Array(Math.floor(w / (BAR + GAP))).fill(2);
    };

    const frame = (time: number, still = false) => {
      const count = heights.length;
      const target = still ? 0.75 : speakingRef.current ? 1 : 0.08;
      env += (target - env) * (still ? 1 : 0.06);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;
      const offset = (w - count * (BAR + GAP) + GAP) / 2;
      for (let i = 0; i < count; i++) {
        const u = count > 1 ? i / (count - 1) : 0.5;
        const taper = Math.pow(Math.sin(Math.PI * u), 0.9);
        const speech =
          0.5 * Math.abs(Math.sin(time * 0.0085 + i * 0.23)) +
          0.35 * Math.abs(Math.sin(time * 0.0041 - i * 0.071)) +
          0.15 * Math.abs(Math.sin(time * 0.017 + i * 0.53));
        const amp = taper * (0.035 + env * speech * 0.92);
        const targetH = Math.max(2, amp * h);
        heights[i] += (targetH - heights[i]) * (still ? 1 : 0.28);
        const bh = heights[i];
        ctx.globalAlpha = 0.3 + 0.7 * taper;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(offset + i * (BAR + GAP), (h - bh) / 2, BAR, bh, 1.5);
        else ctx.rect(offset + i * (BAR + GAP), (h - bh) / 2, BAR, bh);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const loop = (time: number) => {
      frame(time);
      raf = visible ? requestAnimationFrame(loop) : 0;
    };

    resize();
    if (!animate) {
      frame(1200, true);
    } else {
      raf = requestAnimationFrame(loop);
    }

    const ro = new ResizeObserver(() => {
      resize();
      if (!animate) frame(1200, true);
    });
    ro.observe(canvas);

    // Pause the loop when the hero is off screen.
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf && animate) raf = requestAnimationFrame(loop);
    });
    io.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [animate]);

  const current = GREETINGS[index];

  return (
    <figure className="relative rounded-[1.5rem] border border-border bg-surface-1 p-5 sm:p-7">
      <figcaption className="sr-only">{t("home.hero.srSummary")}</figcaption>
      <div className="flex items-center justify-between gap-4">
        {/* State, not decoration: bright and pulsing while Nova speaks, steady muted between lines. */}
        <div
          aria-hidden
          className={cn(
            "flex items-center gap-2.5 text-sm transition-colors duration-200",
            speaking || reduced ? "text-heading" : "text-muted-foreground",
          )}
        >
          <span className={cn("live-dot", !speaking && !reduced && "bg-muted-foreground [animation:none]")} />
          <span>{t("home.hero.speaking")}</span>
        </div>
        {!reduced && (
          <button
            type="button"
            onClick={() => setPaused((v) => !v)}
            aria-label={paused ? t("common.playAnimation") : t("common.pauseAnimation")}
            className="pressable -me-3 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-heading"
          >
            {paused ? <Play className="h-4 w-4" aria-hidden /> : <Pause className="h-4 w-4" aria-hidden />}
          </button>
        )}
      </div>

      <canvas ref={canvasRef} aria-hidden className="mt-6 block h-24 w-full sm:h-28" />

      <div aria-hidden className="mt-6 border-t border-border pt-5">
        <div className="mb-2 flex items-center justify-between gap-4 text-sm">
          <p className="text-muted-foreground">{t("home.hero.transcript")}</p>
          <ol className="flex items-center gap-3">
            {GREETINGS.map((g, i) => (
              <li
                key={g.lang}
                lang={g.lang}
                className={cn(
                  "transition-colors duration-200",
                  reduced || i === index ? "text-heading" : "text-muted-foreground",
                )}
              >
                {g.label}
              </li>
            ))}
          </ol>
        </div>
        {reduced ? (
          <ul className="space-y-3">
            {GREETINGS.map((g) => (
              <li key={g.lang} lang={g.lang} dir={g.dir} className="text-lg leading-snug text-heading">
                {g.text}
              </li>
            ))}
          </ul>
        ) : (
          <p
            lang={current.lang}
            dir={current.dir}
            className="min-h-[5.25rem] text-lg leading-snug text-heading sm:min-h-[3.5rem] sm:text-xl xl:min-h-[5.25rem]"
          >
            {current.text.slice(0, chars)}
            {animate && <span className="caret" />}
          </p>
        )}
      </div>
    </figure>
  );
};

export default HeroVoice;
