import { useEffect, useRef } from "react";

type View = "band" | "detail" | "mosaic";

// One eye in three crops. Coordinates below are relative to the corners of the lids.
function paint(ctx: CanvasRenderingContext2D, view: View, time: number, grain: CanvasPattern) {
  const { width: w, height: h } = ctx.canvas;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  const closeUp = view !== "band";
  const unit = closeUp ? Math.max(w / 1.75, h / 1.35) : Math.min(w * 0.52, h * 0.96);
  const blink = Math.max(
    0,
    1 - Math.abs((time % 4.7) - 3.75) * 7,
    1 - Math.abs((time % 9.4) - 4.16) * 10,
  );
  const glance = (offset: number) => Math.tanh(9 * Math.sin(time * 1.25 + offset));
  const x = 0.13 * glance(0.5) + 0.085 * glance(3.9) + 0.1 * Math.sin(0.83 * time);
  const y = 0.035 * Math.sin(2 * time) - 0.018 * glance(2);
  ctx.save();
  ctx.translate(w / 2, h * 0.52);
  ctx.scale(unit, unit);
  ctx.rotate(-0.048);
  function glow(cx: number, cy: number, rx: number, ry: number, color: string) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  function disc(cx: number, cy: number, r: number, color: string) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Light on the brow, tear duct, and lower orbital ridge.
  glow(-0.29, 0.34, 1.43, 0.54, "#fff");
  glow(0.56, 0.27, 0.78, 0.4, "#ccc");
  glow(-0.06, -0.38, 0.86, 0.24, closeUp ? "#ddd" : "#626262");
  glow(0, 0.01, 1.15, 0.37, "#000");
  glow(-0.67, 0.11, 0.35, 0.09, "#ddd");
  const lid = 0.23 - 0.58 * (1 - blink);
  ctx.beginPath();
  ctx.moveTo(-0.74, 0.07);
  ctx.bezierCurveTo(-0.33, lid, 0.31, lid - 0.035, 0.72, -0.045);
  ctx.bezierCurveTo(0.34, 0.24, -0.27, 0.23, -0.74, 0.07);
  ctx.closePath();
  ctx.lineWidth = 0.024;
  ctx.strokeStyle = "#000";
  ctx.stroke();
  ctx.save();
  ctx.clip();
  const sclera = ctx.createRadialGradient(0, 0.06, 0.12, 0, 0.08, 0.74);
  sclera.addColorStop(0, "#fff");
  sclera.addColorStop(0.48, "#eee");
  sclera.addColorStop(1, "#555");
  ctx.fillStyle = sclera;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.translate(x, y - 0.045);
  disc(0, 0, 0.293, "#070707");
  disc(0, 0, 0.263, "#242424");
  ctx.save();
  ctx.rotate(time * 0.35);
  for (let i = 0; i < 150; i++) {
    ctx.rotate((Math.PI * 2) / 150);
    ctx.fillStyle = i % 3 ? "#121212" : "#353535";
    ctx.fillRect(0.11, 0, 0.11 + 0.04 * Math.cos(i * 13), 0.005);
  }
  disc(0, 0, 0.205, "#030303");
  if (!closeUp) {
    ctx.rotate(time * 0.65);
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(-0.06, -0.052);
      ctx.lineTo(0.08, -0.052);
      ctx.lineTo(0.165, -0.167);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? "#fff" : "#ccc";
      ctx.fill();
    }
    disc(0, 0, 0.069, "#fff");
  }
  ctx.restore();
  disc(-0.105, -0.07, 0.024, "#fff");
  disc(-0.06, -0.051, 0.009, "#eee");
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(-0.75, 0.07);
  ctx.bezierCurveTo(-0.33, lid, 0.31, lid - 0.035, 0.72, -0.045);
  ctx.strokeStyle = "black";
  ctx.lineWidth = 0.034;
  ctx.stroke();
  // Break up the hard contour with a tapering lash line and a crease.
  ctx.beginPath();
  ctx.moveTo(-0.68, 0.015);
  ctx.bezierCurveTo(-0.27, lid - 0.13, 0.29, lid - 0.09, 0.68, -0.07);
  ctx.strokeStyle = "rgba(0,0,0,.65)";
  ctx.lineWidth = 0.014;
  ctx.stroke();
  ctx.lineWidth = 0.005;
  ctx.beginPath();
  for (let i = 0; i < 88; i++) {
    const t = i / 88,
      s = 1 - t;
    const px = -0.74 * s ** 3 - 0.99 * s * s * t + 0.93 * s * t * t + 0.72 * t ** 3;
    const py = 0.07 * s ** 3 + 3 * s * s * t * lid + 3 * s * t * t * (lid - 0.035) - 0.045 * t ** 3;
    const length = (0.03 + 0.02 * Math.sin(i * 17)) * Math.sin(Math.PI * t);
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(
      px + length * 0.4,
      py - length * 0.2,
      px + length * (t - 0.4),
      py - length,
    );
  }
  ctx.stroke();
  glow(0.04, 0.03, 0.97, 0.44, "rgba(0,0,0," + blink + ")");
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = "overlay";
  ctx.fillStyle = grain;
  ctx.translate(-Math.random() * 120, -Math.random() * 120);
  ctx.fillRect(0, 0, w + 120, h + 120);
  ctx.restore();
}

export function Eye({ view }: { view: View }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    const texture = document.createElement("canvas");
    texture.width = texture.height = 150;
    const noise = texture.getContext("2d")!;
    const pixels = noise.createImageData(150, 150);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const n = Math.random() * 255;
      pixels.data.set([n, n, n, 255], i);
    }
    noise.putImageData(pixels, 0, 0);
    const pattern = ctx.createPattern(texture, "repeat")!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false,
      frame = 0,
      last = 0;
    function draw(now: number) {
      if (now - last >= 1000 / 24 || !last) {
        paint(ctx!, view, motion.matches ? 0 : now / 1000, pattern);
        last = now;
      }
      if (!motion.matches) frame = requestAnimationFrame(draw);
    }
    function update() {
      cancelAnimationFrame(frame);
      if (!visible || document.hidden) return;
      const width = canvas.clientWidth,
        height = canvas.clientHeight;
      if (!width || !height) return;
      const scale = Math.min(
        view === "mosaic" ? 0.55 : devicePixelRatio,
        1200 / width,
        720 / height,
      );
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      last = 0;
      draw(performance.now());
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    const resize = new ResizeObserver(update);
    resize.observe(canvas);
    io.observe(canvas);
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      io.disconnect();
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [view]);
  return <canvas ref={ref} aria-hidden="true" className={"sa-eye sa-eye-" + view} />;
}
