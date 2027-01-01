import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLenis } from "lenis/react";
import "./RecapGalleryOverlay.css";
import { X } from "lucide-react";
import FlexCarousel from "@/components/ui/FlexCarousel/FlexCarousel";
import { RECAP_IMAGES } from "@/components/ui/InfiniteGallery/galleryData";

type RecapGalleryOverlayProps = {
  open: boolean;
  onClose: () => void;
};

export function RecapGalleryOverlay({ open, onClose }: RecapGalleryOverlayProps) {
  const lenis = useLenis();
  const ref = useRef<HTMLDialogElement>(null);

  const [cardHeight, setCardHeight] = useState(0.5);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    const previousOverflow = document.body.style.overflow;
    const wasStopped = lenis?.isStopped;
    document.body.style.overflow = "hidden";
    lenis?.stop();
    dialog.showModal();
    // Leave part of each neighbouring photo visible on tall phone screens.
    const resize = () => setCardHeight(Math.min(0.5, 0.82 * dialog.clientWidth / dialog.clientHeight));
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(dialog);
    dialog.querySelector<HTMLElement>(".flex-carousel")?.focus({ preventScroll: true });
    return () => {
      observer.disconnect();
      dialog.close();
      document.body.style.overflow = previousOverflow;
      if (!wasStopped) lenis?.start();
    };
  }, [open, lenis]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <dialog
      ref={ref}
      aria-label="2024 Recap gallery"
      data-lenis-prevent=""
      className="recap-dialog font-dm-sans"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
    >
      <FlexCarousel
        items={RECAP_IMAGES}
        preset="liquid"
        intro="rise"
        cardHeight={cardHeight}
        lensWidth={cardHeight < 0.45 ? 0.9 : undefined}
        bend={cardHeight < 0.45 ? 0.2 : undefined}
        gap={12}
        squeeze={0.2}
        focusOnClick
        captions
      />
      <div className="recap-heading">Samanjasya <span>2024 Recap</span></div>
      <button type="button" className="recap-close" aria-label="Close recap gallery" onClick={onClose}>
        <X size={20} />
      </button>
    </dialog>,
    document.body,
  );
}

export default RecapGalleryOverlay;
