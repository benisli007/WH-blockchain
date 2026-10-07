"use client";
import { useEffect, useRef, useState } from "react";

/* Interactive money-flow canvas: transfer edges as animated beziers with
   USDC particles travelling along them, hover tooltips, click-to-evidence.
   Pure Canvas2D, DPR-aware, pauses particle motion under reduced motion. */

type TransferLike = { id: string; from: string; to: string; amount: string };
type Node = { address: string; x: number; y: number; actor: boolean };
type Edge = { id: string; from: number; to: number; amount: number; inflow: boolean; ax: number; ay: number; bx: number; by: number; cx: number; cy: number; width: number };
type Particle = { edge: number; t: number; speed: number };

const short = (value: string) => `${value.slice(0, 6)}…${value.slice(-4)}`;
const bez = (a: number, c: number, b: number, t: number) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * c + t * t * b;

export function FlowGraph({ actor, transfers, highlightIds, onEvidence }: {
  actor: string;
  transfers: TransferLike[];
  highlightIds: string[];
  onEvidence?: (evidenceId: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef({ nodes: [] as Node[], edges: [] as Edge[], w: 0, h: 0, zoom: 1 });
  const [zoom, setZoom] = useState(1);
  const [tip, setTip] = useState<{ x: number; y: number; title: string; sub: string; clickable: boolean } | null>(null);
  const hoverRef = useRef<{ edge: number; node: number }>({ edge: -1, node: -1 });
  const zoomRef = useRef(1);
  useEffect(() => { zoomRef.current = zoom; }, [zoom]);
  const highlightKey = highlightIds.join(",");

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext("2d"); if (!ctx) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0, height = 0, raf = 0, time = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const mouse = { x: -9999, y: -9999 };
    let particles: Particle[] = [];

    const layout = () => {
      const view = viewRef.current;
      view.w = width; view.h = height;
      const others = [...new Set(transfers.flatMap((t) => [t.from, t.to]))].filter((a) => a.toLowerCase() !== actor.toLowerCase());
      const cx = width / 2, cy = height / 2 + 6;
      const rx = Math.min(width * 0.37, 430), ry = Math.min(height * 0.34, 230);
      const nodes: Node[] = [{ address: actor, x: cx, y: cy, actor: true }];
      others.forEach((address, index) => {
        // Two counterparties read best left/right of the actor; otherwise fan from the top.
        const angle = others.length === 2 ? Math.PI * index : -Math.PI / 2 + (index / others.length) * Math.PI * 2;
        nodes.push({ address, x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry, actor: false });
      });
      const indexOf = new Map(nodes.map((node, index) => [node.address.toLowerCase(), index]));
      const edges: Edge[] = transfers.map((transfer) => {
        const from = indexOf.get(transfer.from.toLowerCase()) ?? 0;
        const to = indexOf.get(transfer.to.toLowerCase()) ?? 0;
        const a = nodes[from], b = nodes[to];
        const value = Number.parseFloat(transfer.amount) || 0;
        const inflow = b.actor;
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        const dx = b.x - a.x, dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const side = inflow ? 1 : -1;
        const bend = len * 0.16 * side;
        return { id: transfer.id, from, to, amount: value, inflow, ax: a.x, ay: a.y, bx: b.x, by: b.y, cx: mx + (-dy / len) * bend, cy: my + (dx / len) * bend, width: 1.2 + Math.min(3.2, Math.log10(value + 1) / 2.3) };
      });
      view.nodes = nodes; view.edges = edges;
      particles = edges.flatMap((_, edge) => [0, .34, .67].map((offset) => ({ edge, t: (offset + Math.random() * .12) % 1, speed: .085 + Math.random() * .03 })));
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width; height = rect.height;
      canvas.width = Math.max(1, width * dpr); canvas.height = Math.max(1, height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      layout();
    };

    const pick = () => {
      const view = viewRef.current;
      let edge = -1, node = -1;
      const zx = (mouse.x - width / 2) / view.zoom + width / 2, zy = (mouse.y - height / 2) / view.zoom + height / 2;
      view.nodes.forEach((n, index) => { if (Math.hypot(zx - n.x, zy - n.y) < 26) node = index; });
      if (node === -1) {
        let best = 15;
        view.edges.forEach((e, index) => {
          for (let s = 0; s <= 24; s++) {
            const t = s / 24;
            const d = Math.hypot(zx - bez(e.ax, e.cx, e.bx, t), zy - bez(e.ay, e.cy, e.by, t));
            if (d < best) { best = d; edge = index; }
          }
        });
        if (edge !== -1 && node !== -1) node = -1;
      }
      if (hoverRef.current.edge !== edge || hoverRef.current.node !== node) {
        hoverRef.current = { edge, node };
        const e = edge >= 0 ? view.edges[edge] : null;
        const n = node >= 0 ? view.nodes[node] : null;
        if (n) setTip({ x: mouse.x, y: mouse.y, title: n.actor ? "SELECTED ACTOR" : short(n.address), sub: n.actor ? n.address : n.actor ? "" : n.address, clickable: false });
        else if (e) setTip({ x: mouse.x, y: mouse.y, title: `${e.inflow ? "INFLOW →" : "OUTFLOW →"} ${e.amount.toLocaleString("en-US")} USDC`, sub: `${short(view.nodes[e.from].address)} → ${short(view.nodes[e.to].address)} · click to open raw log`, clickable: true });
        else setTip(null);
        canvas.style.cursor = e ? "pointer" : "default";
      } else setTip((current) => current ? { ...current, x: mouse.x, y: mouse.y } : current);
    };

    const draw = () => {
      const view = viewRef.current;
      const zoomNow = view.zoom = zoomRef.current;
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.translate(width / 2, height / 2); ctx.scale(zoomNow, zoomNow); ctx.translate(-width / 2, -height / 2);
      const highlight = new Set(highlightIds);
      for (let index = 0; index < view.edges.length; index++) {
        const e = view.edges[index];
        const hovered = hoverRef.current.edge === index;
        const lit = hovered || highlight.has(e.id);
        const color = e.inflow ? "111,255,200" : "231,185,94";
        ctx.strokeStyle = `rgba(${color},${lit ? .95 : .38})`;
        ctx.lineWidth = e.width * (lit ? 1.7 : 1);
        ctx.setLineDash([7, 9]);
        ctx.lineDashOffset = reduce ? 0 : -time * 26;
        ctx.beginPath(); ctx.moveTo(e.ax, e.ay); ctx.quadraticCurveTo(e.cx, e.cy, e.bx, e.by); ctx.stroke();
        if (lit) { ctx.strokeStyle = `rgba(${color},.12)`; ctx.lineWidth = e.width * 6; ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(e.ax, e.ay); ctx.quadraticCurveTo(e.cx, e.cy, e.bx, e.by); ctx.stroke(); }
      }
      ctx.setLineDash([]);
      if (!reduce) for (const p of particles) {
        const e = view.edges[p.edge];
        const color = e.inflow ? "111,255,200" : "231,185,94";
        for (let trail = 0; trail < 3; trail++) {
          const tt = (p.t - trail * .022 + 1) % 1;
          const alpha = (1 - trail / 3) * (trail === 0 ? .95 : .3);
          ctx.fillStyle = `rgba(${color},${alpha})`;
          ctx.beginPath(); ctx.arc(bez(e.ax, e.cx, e.bx, tt), bez(e.ay, e.cy, e.by, tt), trail === 0 ? 2.6 : 1.7, 0, Math.PI * 2); ctx.fill();
        }
      }
      for (const n of view.nodes) {
        const hovered = hoverRef.current.node >= 0 && view.nodes[hoverRef.current.node] === n;
        const pulse = n.actor && !reduce ? 1 + Math.sin(time * 2.2) * .12 : 1;
        const r = (n.actor ? 17 : 10) * pulse;
        if (n.actor || hovered) { ctx.fillStyle = n.actor ? "rgba(231,185,94,.13)" : "rgba(154,140,255,.13)"; ctx.beginPath(); ctx.arc(n.x, n.y, r + 12, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = "#08120f";
        ctx.strokeStyle = n.actor ? "rgba(231,185,94,.95)" : "rgba(154,140,255,.8)";
        ctx.lineWidth = n.actor ? 2.4 : 1.6;
        ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = n.actor ? "#e7b95e" : "#b9a8ff";
        ctx.beginPath(); ctx.arc(n.x, n.y, n.actor ? 5 : 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(236,245,240,.82)";
        ctx.font = "10px Consolas, monospace"; ctx.textAlign = "center";
        ctx.fillText(n.actor ? "ACTOR · " + short(n.address) : short(n.address), n.x, n.y + r + 16);
      }
      ctx.restore();
    };

    const step = () => {
      time += 1 / 60;
      for (const p of particles) { p.t += p.speed / 60; if (p.t > 1) p.t -= 1; }
      draw(); pick();
      raf = requestAnimationFrame(step);
    };

    const onMove = (event: PointerEvent) => { const rect = canvas.getBoundingClientRect(); mouse.x = event.clientX - rect.left; mouse.y = event.clientY - rect.top; };
    const onLeave = () => { mouse.x = -9999; mouse.y = -9999; hoverRef.current = { edge: -1, node: -1 }; setTip(null); };
    const onClick = () => { const view = viewRef.current; if (hoverRef.current.edge >= 0 && onEvidence) onEvidence(view.edges[hoverRef.current.edge].id); };

    resize();
    if (reduce) draw();
    else raf = requestAnimationFrame(step);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("click", onClick);
    const observer = new ResizeObserver(resize); observer.observe(canvas);
    return () => {
      cancelAnimationFrame(raf); observer.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("click", onClick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actor, transfers, highlightKey]);

  return <div className="fx3-flow">
    <canvas ref={canvasRef} className="fx3-flow-canvas" />
    {tip && <div className={`fx3-tip ${tip.clickable ? "clickable" : ""}`} style={{ left: tip.x, top: tip.y }}><b>{tip.title}</b>{tip.sub && <span>{tip.sub}</span>}</div>}
    <div className="canvas-tools">
      <button aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(1.5, +(z + .1).toFixed(2)))}>＋</button>
      <button aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(.6, +(z - .1).toFixed(2)))}>−</button>
      <button aria-label="Reset zoom" onClick={() => setZoom(1)}>⌖</button>
    </div>
    {!transfers.length && <p className="fx3-flow-empty">No supported USDC transfers in this receipt.</p>}
  </div>;
}
