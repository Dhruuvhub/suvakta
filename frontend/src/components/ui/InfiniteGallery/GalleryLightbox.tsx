import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { GALLERY_IMAGES } from "./galleryData";
// @ts-ignore
import MorphSlider from "../MorphSlider/MorphSlider";

const slides = GALLERY_IMAGES.map(img => ({ image: img.src, caption: img.alt }));

interface GalleryLightboxProps {
  isOpen: boolean;
  startIndex: number;
  originRect: DOMRect | null;
  onClose: () => void;
}

export function GalleryLightbox({
  isOpen,
  startIndex,
  originRect,
  onClose,
}: GalleryLightboxProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const imgWrapRef = useRef<HTMLDivElement>(null);

  // Open animation
  useEffect(() => {
    if (!isOpen || !backdropRef.current || !imgWrapRef.current) return;
    const backdrop = backdropRef.current;
    const wrap = imgWrapRef.current;

    const bounds = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const width = Math.min(vw * 0.9, 1100);
      const height = Math.min(vh * 0.88, 760, vw < 768 ? width * 1.18 : Infinity);
      return { x: (vw - width) / 2, y: (vh - height) / 2, width, height };
    };
    const target = bounds();

    gsap.set(backdrop, { autoAlpha: 0 });
    gsap.set(wrap, {
      autoAlpha: 0,
      x: originRect?.left ?? target.x,
      y: originRect?.top ?? target.y,
      width: originRect?.width ?? target.width,
      height: originRect?.height ?? target.height,
      borderRadius: "20px",
    });

    const tl = gsap.timeline();
    tl.to(backdrop, { autoAlpha: 1, duration: 0.35, ease: "power2.out" })
      .to(
        wrap,
        {
          autoAlpha: 1,
          ...target,
          borderRadius: "16px",
          duration: 0.55,
          ease: "expo.out",
        },
        "<0.05"
      );

    const resize = () => {
      tl.progress(1);
      gsap.set(wrap, bounds());
    };
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      tl.kill();
    };
  }, [isOpen, originRect]);

  // Close animation helper
  const animateClose = (callback: () => void) => {
    if (!backdropRef.current || !imgWrapRef.current) {
      callback();
      return;
    }
    const tl = gsap.timeline({ onComplete: callback });
    tl.to(imgWrapRef.current, { autoAlpha: 0, scale: 0.93, duration: 0.3, ease: "power2.in" })
      .to(backdropRef.current, { autoAlpha: 0, duration: 0.25, ease: "power2.in" }, "<0.05");
  };

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") animateClose(onClose);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        pointerEvents: isOpen ? "all" : "none",
        touchAction: "none"
      }}
    >
      {/* Backdrop */}
      <div
        ref={backdropRef}
        onClick={() => animateClose(onClose)}
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(0,0,0,0.4)",
          backdropFilter: "blur(24px)",
          cursor: "pointer",
        }}
      />

      {/* Image wrapper — GSAP animates position/size */}
      <div
        ref={imgWrapRef}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          overflow: "hidden",
          boxShadow: "0 40px 120px rgba(0,0,0,0.7)",
          borderRadius: "16px",
          willChange: "transform",
          zIndex: 1,
        }}
      >
        <MorphSlider
          items={slides}
          globalKeyboard
          startIndex={startIndex}
          transition="melt"
          intensity={0.55}
          aberration={0.4}
          drift={0.4}
          duration={0.6}
          showCaptions={false}
        />
      </div>

      {/* Close button */}
      <button
        onClick={() => animateClose(onClose)}
        style={{
          position: "absolute",
          top: 20,
          right: 24,
          zIndex: 3,
          width: 44,
          height: 44,
          borderRadius: "50%",
          background: "rgba(255,255,255,0.1)",
          backdropFilter: "blur(10px)",
          border: "1px solid rgba(255,255,255,0.2)",
          color: "#fff",
          fontSize: 20,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transition: "background 0.2s",
        }}
        aria-label="Close lightbox"
        onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.22)")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.1)")}
      >
        ✕
      </button>
    </div>,
    document.body
  );
}
