"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

/* Lightweight React Bits-style motion primitives. No external animation
   dependency: every effect is CSS or a small rAF/timeout loop. All text
   components render their final content on the server and only animate
   after mount, so hydration stays stable. */

const GLYPHS = "!<>-_/[]{}=+*^?#01EF";

/** Scramble-then-reveal text (React Bits "DecryptedText" style). */
export function DecodeText({ text, className, delay = 0, perChar = 24 }: { text: string; className?: string; delay?: number; perChar?: number }) {
  const [output, setOutput] = useState(text);
  useEffect(() => {
    let timer = 0, cancelled = false;
    const tick = (settled: number) => {
      if (cancelled) return;
      setOutput(text.split("").map((ch, index) => index < settled || ch === " " ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]).join(""));
      if (settled <= text.length) timer = window.setTimeout(() => tick(settled + 1), perChar);
    };
    timer = window.setTimeout(() => tick(0), delay);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [text, delay, perChar]);
  return <span className={className}>{output}</span>;
}

/** Eased count-up for verdict amounts (React Bits "CountUp" style). */
export function CountUp({ to, decimals = 0, suffix = "", duration = 1300, delay = 250, className }: { to: number; decimals?: number; suffix?: string; duration?: number; delay?: number; className?: string }) {
  const [value, setValue] = useState(to);
  useEffect(() => {
    let raf = 0;
    const start = performance.now() + delay;
    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      setValue(to * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, duration, delay]);
  return <span className={className}>{value.toLocaleString("en-US", { maximumFractionDigits: decimals })}{suffix}</span>;
}

/** Mouse-tracking radial highlight (React Bits "SpotlightCard" style). */
export function Spotlight({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  return <div ref={ref} className={`fx-spotlight ${className}`} onMouseMove={(event) => { const el = ref.current; if (!el) return; const rect = el.getBoundingClientRect(); el.style.setProperty("--mx", `${event.clientX - rect.left}px`); el.style.setProperty("--my", `${event.clientY - rect.top}px`); }}>{children}</div>;
}

/** Mount reveal: blur + rise, staggered with animationDelay. */
export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  return <div className={`fx-reveal ${className}`} style={{ animationDelay: `${delay}ms` }}>{children}</div>;
}

/** Layered ambient background: drifting orbs, grid, noise. */
export function Aurora() {
  return <div className="fx-aurora" aria-hidden><span className="fx-orb fx-orb-a" /><span className="fx-orb fx-orb-b" /><span className="fx-orb fx-orb-c" /><span className="fx-grid" /><span className="fx-noise" /></div>;
}
