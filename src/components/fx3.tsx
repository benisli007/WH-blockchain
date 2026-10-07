"use client";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/* UI v3 — high-interaction effects. Still zero dependencies: two canvas
   engines (ambient particle web + verdict stamp burst) plus magnetic and
   cursor primitives. All canvases pause under prefers-reduced-motion and
   stop cleanly on unmount. */

/** Ambient constellation: drifting dots that link into a web and flee the pointer. */
export function ParticleField({ density = 0.00011, className = "" }: { density?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current; if (!canvas) return;
    const ctx = canvas.getContext("2d"); if (!ctx) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0, height = 0, raf = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const mouse = { x: -9999, y: -9999 };
    type Dot = { x: number; y: number; vx: number; vy: number };
    let dots: Dot[] = [];
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width; height = rect.height;
      canvas.width = Math.max(1, width * dpr); canvas.height = Math.max(1, height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(150, Math.round(width * height * density));
      dots = Array.from({ length: count }, () => ({ x: Math.random() * width, y: Math.random() * height, vx: (Math.random() - .5) * .34, vy: (Math.random() - .5) * .34 }));
    };
    const onMove = (event: PointerEvent) => { const rect = canvas.getBoundingClientRect(); mouse.x = event.clientX - rect.left; mouse.y = event.clientY - rect.top; };
    const onLeave = () => { mouse.x = -9999; mouse.y = -9999; };
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const dot of dots) {
        const dx = dot.x - mouse.x, dy = dot.y - mouse.y, dist2 = dx * dx + dy * dy;
        if (dist2 < 130 * 130) { const dist = Math.sqrt(dist2) || 1; const push = (130 - dist) * .0022; dot.vx += (dx / dist) * push; dot.vy += (dy / dist) * push; }
        if (Math.abs(dot.vx) < .06) dot.vx += (Math.random() - .5) * .015;
        if (Math.abs(dot.vy) < .06) dot.vy += (Math.random() - .5) * .015;
        dot.vx *= .986; dot.vy *= .986;
        dot.x += dot.vx; dot.y += dot.vy;
        if (dot.x < -20) dot.x = width + 20; else if (dot.x > width + 20) dot.x = -20;
        if (dot.y < -20) dot.y = height + 20; else if (dot.y > height + 20) dot.y = -20;
      }
      ctx.lineWidth = 1;
      for (let i = 0; i < dots.length; i++) for (let j = i + 1; j < dots.length; j++) {
        const a = dots[i], b = dots[j]; const dx = a.x - b.x, dy = a.y - b.y; const d2 = dx * dx + dy * dy;
        if (d2 < 115 * 115) { ctx.strokeStyle = `rgba(111,255,200,${((1 - Math.sqrt(d2) / 115) * .2).toFixed(3)})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      ctx.fillStyle = "rgba(140,255,214,.55)";
      for (const dot of dots) { ctx.beginPath(); ctx.arc(dot.x, dot.y, 1.2, 0, Math.PI * 2); ctx.fill(); }
    };
    const step = () => { draw(); raf = requestAnimationFrame(step); };
    resize();
    if (reduce) draw();
    else {
      raf = requestAnimationFrame(step);
      canvas.parentElement?.addEventListener("pointermove", onMove);
      canvas.parentElement?.addEventListener("pointerleave", onLeave);
    }
    const observer = new ResizeObserver(resize); observer.observe(canvas);
    return () => { cancelAnimationFrame(raf); observer.disconnect(); canvas.parentElement?.removeEventListener("pointermove", onMove); canvas.parentElement?.removeEventListener("pointerleave", onLeave); };
  }, [density]);
  return <canvas ref={ref} className={`fx3-particles ${className}`} aria-hidden />;
}

/** Cursor companion ring that stretches toward the pointer and swells on interactive targets. */
export function CursorLens() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia("(pointer: coarse)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current; if (!el) return;
    let x = -100, y = -100, targetX = x, targetY = y, raf = 0, hot = false;
    const move = (event: MouseEvent) => {
      targetX = event.clientX; targetY = event.clientY;
      const target = event.target as Element | null;
      hot = !!target?.closest?.("button, a, summary, input, textarea, canvas.fx3-flow");
    };
    const step = () => {
      x += (targetX - x) * .18; y += (targetY - y) * .18;
      el.style.transform = `translate(${x}px, ${y}px)`;
      el.classList.toggle("fx3-cursor-hot", hot);
      raf = requestAnimationFrame(step);
    };
    addEventListener("mousemove", move, { passive: true });
    raf = requestAnimationFrame(step);
    return () => { removeEventListener("mousemove", move); cancelAnimationFrame(raf); };
  }, []);
  return <div ref={ref} className="fx3-cursor" aria-hidden />;
}

/** Magnetic pull wrapper for primary actions. */
export function Magnet({ children, strength = 16 }: { children: ReactNode; strength?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  return <span ref={ref} className="fx3-magnet" onMouseMove={(event) => { const el = ref.current; if (!el) return; const rect = el.getBoundingClientRect(); const dx = event.clientX - (rect.left + rect.width / 2), dy = event.clientY - (rect.top + rect.height / 2); el.style.transform = `translate(${(dx / strength).toFixed(1)}px, ${(dy / strength).toFixed(1)}px)`; }} onMouseLeave={() => { const el = ref.current; if (el) el.style.transform = ""; }}>{children}</span>;
}

/** Court seal slamming down: stamp ease-in, shockwave ring, ink flecks burst. */
export function CourtStamp({ status }: { status: "verified" | "contested" | "insufficient" }) {
  // Deterministic per-index scatter keeps render pure while reading as random ink.
  const flecks = Array.from({ length: 20 }, (_, index) => ({
    angle: Math.round((index / 20) * 360 + (index * 37) % 16),
    dist: Math.round(64 + (index * 53) % 96),
    delay: Math.round(300 + (index * 29) % 180),
    size: (2 + (index * 13) % 30 / 10).toFixed(1),
  }));
  return <div className={`fx3-stamp fx3-stamp-${status}`} aria-hidden>
    <div className="fx3-stamp-body"><span className="fx3-stamp-org">EVIDENCE COURT · INDEPENDENT VERIFIER</span><span className="fx3-stamp-label">{status === "verified" ? "VERIFIED" : status === "contested" ? "CONTESTED" : "INSUFFICIENT"}</span><span className="fx3-stamp-note">EXACT RECOMPUTATION · NO CONFIDENCE OVERRIDE</span></div>
    <span className="fx3-shockwave" />
    {flecks.map((fleck, index) => <i key={index} style={{ "--a": `${fleck.angle}deg`, "--d": `${fleck.dist}px`, "--s": `${fleck.size}px`, animationDelay: `${fleck.delay}ms` } as CSSProperties} />)}
  </div>;
}
