import { useEffect, useRef, useState, useCallback } from "react";
import gsap from "gsap";
import { GALLERY_IMAGES, TOTAL_IMAGES, IMG_COLS, IMG_ROWS } from "./galleryData";
import type { GalleryImage } from "./galleryData";
import { GalleryLightbox } from "./GalleryLightbox";
import { GalleryWebGLRenderer } from "./GalleryWebGLRenderer";
import type { TileRenderData } from "./GalleryWebGLRenderer";

const COLS    = 14;
const ROWS    = 10;
const FRICTION        = 0.96;
const WHEEL_FACTOR    = 0.6;
const MAX_WHEEL_DELTA = 120;
const MIN_VEL         = 0.01;
const DESKTOP_HINT = "DRAG · SCROLL · ARROW KEYS · CLICK TO OPEN";

interface TileData {
  col: number; row: number;
  wrapOffsetX: number; wrapOffsetY: number;
  virtualCol: number; virtualRow: number;
  imageIndex: number;
}

function mod(n: number, m: number): number { return ((n % m) + m) % m; }

function imageIndexFromVirtual(vc: number, vr: number): number {
  return (mod(vc, IMG_COLS) + mod(vr, IMG_ROWS) * IMG_COLS) % TOTAL_IMAGES;
}

function getResponsiveConfig(vw: number) {
  const isMobile = vw < 1024;
  
  if (isMobile) {
    const tileW = Math.min(vw * 0.4, 210);
    const tileH = tileW * 0.75; 
    return {
      tileW, tileH, gap: 12,
      domeR: 450, 
      persp: 2000, 
      maxDist: 600,
      blurMax: 0.007, 
      caMax: 0.002, 
      instructionText: "DRAG TO EXPLORE · TAP TO OPEN"
    };
  }
  
  return {
    tileW: 220, tileH: 165, gap: 10,
    domeR: 900, persp: 1800, maxDist: 1000,
    blurMax: 0.015, caMax: 0.006,
    instructionText: DESKTOP_HINT
  };
}

export function InfiniteGallery() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef    = useRef<HTMLCanvasElement>(null);
  const rendererRef  = useRef<GalleryWebGLRenderer | null>(null);

  const panX = useRef(0); const panY = useRef(0);
  const velX = useRef(0); const velY = useRef(0);
  const keyPan = useRef({ x: 0, y: 0 });
  const isDragging   = useRef(false);
  const hasDragged   = useRef(false);
  const lastPointerX = useRef(0);
  const lastPointerY = useRef(0);

  const [instructionText, setInstructionText] = useState(DESKTOP_HINT);
  const [showInstruction, setShowInstruction] = useState(true);

  const tiles     = useRef<TileData[]>([]);
  const needsDraw = useRef(true);
  const tickerRef = useRef<gsap.TickerCallback | null>(null);

  const [lightboxImage, setLightboxImage] = useState<GalleryImage | null>(null);
  const [lightboxRect,  setLightboxRect]  = useState<DOMRect | null>(null);
  const lightboxIndexRef = useRef(0);

  const imageSrcs = GALLERY_IMAGES.map(img => img.src);

  const tick = useCallback((_time: number, deltaMs: number) => {
    const container = containerRef.current;
    const renderer  = rendererRef.current;
    if (!container || !renderer) return;
    // Leave the last frame on screen while the gallery is idle.
    const remaining = keyPan.current;
    if (!needsDraw.current && !velX.current && !velY.current && !remaining.x && !remaining.y) return;
    needsDraw.current = false;

    const vpW = container.clientWidth;
    const vpH = container.clientHeight;
    
    const config = getResponsiveConfig(vpW);
    const STRIDE_X = config.tileW + config.gap;
    const STRIDE_Y = config.tileH + config.gap;
    const TOTAL_W = COLS * STRIDE_X;
    const TOTAL_H = ROWS * STRIDE_Y;
    const PAD_X = config.tileW + config.gap * 2;
    const PAD_Y = config.tileH + config.gap * 2;

    if (!isDragging.current) {
      velX.current *= FRICTION;
      velY.current *= FRICTION;
      if (Math.abs(velX.current) < MIN_VEL) velX.current = 0;
      if (Math.abs(velY.current) < MIN_VEL) velY.current = 0;
    }
    panX.current += velX.current;
    panY.current += velY.current;

    // Ease each keyboard step to an exact stop, independent of display refresh rate.
    if (remaining.x || remaining.y) {
      const fraction = 1 - Math.exp(-deltaMs / 75);
      const dx = Math.abs(remaining.x) < 0.5 ? remaining.x : remaining.x * fraction;
      const dy = Math.abs(remaining.y) < 0.5 ? remaining.y : remaining.y * fraction;
      panX.current += dx;
      panY.current += dy;
      remaining.x -= dx;
      remaining.y -= dy;
    }

    const rightBound  = vpW + PAD_X;
    const bottomBound = vpH + PAD_Y;
    const leftBound   = -PAD_X;
    const topBound    = -PAD_Y;

    for (const tile of tiles.current) {
      let sx = tile.col * STRIDE_X + tile.wrapOffsetX + panX.current;
      let sy = tile.row * STRIDE_Y + tile.wrapOffsetY + panY.current;

      while (sx < leftBound)   { tile.wrapOffsetX += TOTAL_W; tile.virtualCol += COLS; sx += TOTAL_W; tile.imageIndex = imageIndexFromVirtual(tile.virtualCol, tile.virtualRow); }
      while (sx > rightBound)  { tile.wrapOffsetX -= TOTAL_W; tile.virtualCol -= COLS; sx -= TOTAL_W; tile.imageIndex = imageIndexFromVirtual(tile.virtualCol, tile.virtualRow); }
      while (sy < topBound)    { tile.wrapOffsetY += TOTAL_H; tile.virtualRow += ROWS; sy += TOTAL_H; tile.imageIndex = imageIndexFromVirtual(tile.virtualCol, tile.virtualRow); }
      while (sy > bottomBound) { tile.wrapOffsetY -= TOTAL_H; tile.virtualRow -= ROWS; sy -= TOTAL_H; tile.imageIndex = imageIndexFromVirtual(tile.virtualCol, tile.virtualRow); }
    }

    const renderData: TileRenderData[] = tiles.current.map(tile => ({
      screenX:  tile.col * STRIDE_X + tile.wrapOffsetX + panX.current,
      screenY:  tile.row * STRIDE_Y + tile.wrapOffsetY + panY.current,
      imageSrc: imageSrcs[tile.imageIndex],
    }));

    renderer.drawFrame(renderData, config.tileW, config.tileH, vpW, vpH, config.domeR, config.persp, config.maxDist, config.blurMax, config.caMax);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const container = containerRef.current;
    const canvas    = canvasRef.current;
    if (!container || !canvas) return;

    const vpW = container.clientWidth;
    const vpH = container.clientHeight;
    const config = getResponsiveConfig(vpW);
    setInstructionText(config.instructionText);

    const STRIDE_X = config.tileW + config.gap;
    const STRIDE_Y = config.tileH + config.gap;
    const TOTAL_W = COLS * STRIDE_X;
    const TOTAL_H = ROWS * STRIDE_Y;

    panX.current = (vpW - TOTAL_W) / 2;
    panY.current = (vpH - TOTAL_H) / 2;

    tiles.current = [];
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        tiles.current.push({ col, row, wrapOffsetX: 0, wrapOffsetY: 0, virtualCol: col, virtualRow: row, imageIndex: imageIndexFromVirtual(col, row) });
      }
    }

    let renderer: GalleryWebGLRenderer;
    try {
      renderer = new GalleryWebGLRenderer(canvas);
      rendererRef.current = renderer;
      const invalidate = () => { needsDraw.current = true; };
      for (const img of GALLERY_IMAGES) renderer.loadTexture(img.src, invalidate);
    } catch (err) {
      console.error("[InfiniteGallery] WebGL init failed:", err);
      return;
    }

    const ro = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      renderer.resize(width, height);
      const next = getResponsiveConfig(width);
      // Wrapped tiles must keep their grid positions when the phone rotates.
      for (const tile of tiles.current) {
        tile.wrapOffsetX = (tile.virtualCol - tile.col) * (next.tileW + next.gap);
        tile.wrapOffsetY = (tile.virtualRow - tile.row) * (next.tileH + next.gap);
      }
      needsDraw.current = true;
      setInstructionText(next.instructionText);
    });
    ro.observe(container);

    tickerRef.current = tick;
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      if (tickerRef.current) gsap.ticker.remove(tickerRef.current);
      ro.disconnect();
      renderer.destroy();
      rendererRef.current = null;
    };
  }, [tick]);

  useEffect(() => {
    if (lightboxImage) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey ||
          event.metaKey || event.shiftKey || isDragging.current) return;
      const target = event.target;
      if (target instanceof HTMLElement &&
          (target.isContentEditable || target.matches("input, textarea, select"))) return;
      const x = event.key === "ArrowRight" ? -1 : event.key === "ArrowLeft" ? 1 : 0;
      const y = event.key === "ArrowDown" ? -1 : event.key === "ArrowUp" ? 1 : 0;
      if ((!x && !y) || document.querySelector('.sg-nav[data-nav="open"]')) return;
      event.preventDefault();
      setShowInstruction(false);
      velX.current = velY.current = 0;
      const { tileW, tileH, gap } = getResponsiveConfig(containerRef.current!.clientWidth);
      const step = event.repeat ? 0.15 : 1;
      keyPan.current.x += x * (tileW + gap) * step;
      keyPan.current.y += y * (tileH + gap) * step;
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxImage]);

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    isDragging.current = true; hasDragged.current = false;
    lastPointerX.current = e.clientX; lastPointerY.current = e.clientY;
    velX.current = 0; velY.current = 0;
    keyPan.current.x = keyPan.current.y = 0;
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    e.currentTarget.style.cursor = "grabbing";
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging.current) return;
    const dx = e.clientX - lastPointerX.current;
    const dy = e.clientY - lastPointerY.current;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
       hasDragged.current = true;
       if (showInstruction) setShowInstruction(false);
    }
    velX.current = velX.current * 0.5 + dx * 0.5;
    velY.current = velY.current * 0.5 + dy * 0.5;
    
    // Cap maximum velocity for touch devices to prevent wild spinning
    const maxVel = window.innerWidth < 1024 ? 40 : 80;
    if (Math.abs(velX.current) > maxVel) velX.current = Math.sign(velX.current) * maxVel;
    if (Math.abs(velY.current) > maxVel) velY.current = Math.sign(velY.current) * maxVel;
    
    panX.current += dx; panY.current += dy;
    needsDraw.current = true;
    lastPointerX.current = e.clientX; lastPointerY.current = e.clientY;
  }, [showInstruction]);

  const onPointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    isDragging.current = false;
    e.currentTarget.style.cursor = "grab";
    
    if (!hasDragged.current) {
      const rect = e.currentTarget.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      
      const config = getResponsiveConfig(rect.width);
      const STRIDE_X = config.tileW + config.gap;
      const STRIDE_Y = config.tileH + config.gap;
      
      for (const tile of tiles.current) {
        const sx = tile.col * STRIDE_X + tile.wrapOffsetX + panX.current;
        const sy = tile.row * STRIDE_Y + tile.wrapOffsetY + panY.current;
        if (mx >= sx && mx < sx + config.tileW && my >= sy && my < sy + config.tileH) {
          lightboxIndexRef.current = tile.imageIndex;
          setLightboxRect(new DOMRect(rect.left + sx, rect.top + sy, config.tileW, config.tileH));
          setLightboxImage(GALLERY_IMAGES[tile.imageIndex]);
          break;
        }
      }
    }
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      keyPan.current.x = keyPan.current.y = 0;
      velX.current -= Math.sign(e.deltaX) * Math.min(Math.abs(e.deltaX), MAX_WHEEL_DELTA) * WHEEL_FACTOR;
      velY.current -= Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), MAX_WHEEL_DELTA) * WHEEL_FACTOR;
      if (showInstruction) setShowInstruction(false);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [showInstruction]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const prevent = (e: TouchEvent) => e.preventDefault();
    el.addEventListener("touchmove", prevent, { passive: false });
    return () => el.removeEventListener("touchmove", prevent);
  }, []);

  const handleLightboxClose = useCallback(() => { setLightboxImage(null); setLightboxRect(null); }, []);

  return (
    <div style={{ position: "relative", width: "100%", height: "100dvh", background: "#090909" }}>
      <div
        ref={containerRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={{ position: "absolute", inset: 0, overflow: "hidden", cursor: "grab", userSelect: "none", touchAction: "none" }}
      >
        <canvas
          ref={canvasRef}
          style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", display: "block" }}
        />
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 100, background: "radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.45) 80%, rgba(0,0,0,0.75) 100%)" }} />
      </div>

      <div 
        style={{ 
           position: "absolute", bottom: "max(20px, env(safe-area-inset-bottom))", whiteSpace: "nowrap", left: "50%", transform: "translateX(-50%)", zIndex: 101,
           color: "rgba(255,255,255,0.85)", textShadow: "0 1px 4px black", fontSize: "11px", letterSpacing: "0.15em", pointerEvents: "none",
           opacity: showInstruction ? 1 : 0, transition: "opacity 0.6s ease"
        }}
      >
        {instructionText}
      </div>

      <GalleryLightbox isOpen={lightboxImage !== null} startIndex={lightboxIndexRef.current} originRect={lightboxRect} onClose={handleLightboxClose} />
    </div>
  );
}
