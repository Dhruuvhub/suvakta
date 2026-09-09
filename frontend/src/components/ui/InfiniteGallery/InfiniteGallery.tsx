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
  const isMobile = vw < 768;
  
  if (isMobile) {
    const tileW = vw * 0.44; 
    const tileH = tileW * 0.75; 
    return {
      tileW, tileH, gap: 12,
      domeR: 450, 
      persp: 2000, 
      maxDist: 600,
      blurMax: 0.007, 
      caMax: 0.002, 
      instructionText: "DRAG TO EXPLORE"
    };
  }
  
  return {
    tileW: 220, tileH: 165, gap: 10,
    domeR: 900, persp: 1800, maxDist: 1000,
    blurMax: 0.015, caMax: 0.006,
    instructionText: "DRAG · SCROLL · CLICK TO OPEN"
  };
}

export function InfiniteGallery() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef    = useRef<HTMLCanvasElement>(null);
  const rendererRef  = useRef<GalleryWebGLRenderer | null>(null);

  const panX = useRef(0); const panY = useRef(0);
  const velX = useRef(0); const velY = useRef(0);
  const isDragging   = useRef(false);
  const hasDragged   = useRef(false);
  const lastPointerX = useRef(0);
  const lastPointerY = useRef(0);

  const [instructionText, setInstructionText] = useState("DRAG · SCROLL · CLICK TO OPEN");
  const [showInstruction, setShowInstruction] = useState(true);

  const tiles     = useRef<TileData[]>([]);
  const tickerRef = useRef<gsap.TickerCallback | null>(null);

  const [lightboxImage, setLightboxImage] = useState<GalleryImage | null>(null);
  const [lightboxRect,  setLightboxRect]  = useState<DOMRect | null>(null);
  const lightboxIndexRef = useRef(0);

  const imageSrcs = GALLERY_IMAGES.map(img => img.src);

  const tick = useCallback(() => {
    const container = containerRef.current;
    const renderer  = rendererRef.current;
    if (!container || !renderer) return;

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

    const isMobile = vpW < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    canvas.width  = Math.round(vpW * dpr);
    canvas.height = Math.round(vpH * dpr);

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
      for (const img of GALLERY_IMAGES) renderer.loadTexture(img.src);
    } catch (err) {
      console.error("[InfiniteGallery] WebGL init failed:", err);
      return;
    }

    const ro = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      renderer.resize(width, height);
      setInstructionText(getResponsiveConfig(width).instructionText);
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

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    isDragging.current = true; hasDragged.current = false;
    lastPointerX.current = e.clientX; lastPointerY.current = e.clientY;
    velX.current = 0; velY.current = 0;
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
    const maxVel = window.innerWidth < 768 ? 40 : 80;
    if (Math.abs(velX.current) > maxVel) velX.current = Math.sign(velX.current) * maxVel;
    if (Math.abs(velY.current) > maxVel) velY.current = Math.sign(velY.current) * maxVel;
    
    panX.current += dx; panY.current += dy;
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
      {/* Mobile Header Placeholder */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 absolute top-0 left-0 w-full z-50 pointer-events-none" style={{ paddingTop: "max(12px, env(safe-area-inset-top))" }}>
         <div className="text-white/80 font-medium text-sm pointer-events-auto">GALLERY</div>
         <div className="w-8 h-8 rounded-full border border-white/20 bg-white/10 backdrop-blur-md pointer-events-auto flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M3 12h18M3 6h18M3 18h18" /></svg>
         </div>
      </div>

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
           position: "absolute", bottom: "40px", left: "50%", transform: "translateX(-50%)", zIndex: 101,
           color: "rgba(255,255,255,0.4)", fontSize: "11px", letterSpacing: "0.15em", pointerEvents: "none",
           opacity: showInstruction ? 1 : 0, transition: "opacity 0.6s ease"
        }}
      >
        {instructionText}
      </div>

      <GalleryLightbox isOpen={lightboxImage !== null} startIndex={lightboxIndexRef.current} originRect={lightboxRect} onClose={handleLightboxClose} />
    </div>
  );
}
