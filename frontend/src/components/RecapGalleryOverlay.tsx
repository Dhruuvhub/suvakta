import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLenis } from "lenis/react";
import "./RecapGalleryOverlay.css";
import { X } from "lucide-react";
import FlexCarousel from "@/components/ui/FlexCarousel/FlexCarousel";
import { GALLERY_IMAGES } from "@/components/ui/InfiniteGallery/galleryData";

const captions = [
  ["A full house", "Audience seated in the Miranda House auditorium"],
  ["In the afternoon sun", "Members gathered against a sunlit brick wall"],
  ["On campus", "Group portrait under the palms"],
  ["Between sessions", "Black and white photo of members laughing in the auditorium"],
  ["Taking the floor", "Speakers at the lectern beside the event backdrop"],
  ["A moment of recognition", "A presentation on stage at Miranda House"],
  ["From the front row", "A view across the auditorium from the front row"],
  ["Voices that inspire", "Group photo in front of the Her Story banner"],
  ["At the lectern", "Members sharing the microphone on stage"],
];

const photos = Array.from(new Set(GALLERY_IMAGES.map(image => image.src)), (src, index) => ({
  src,
  title: captions[index]?.[0] ?? "Samanjasya 2024",
  alt: captions[index]?.[1] ?? `Recap photo ${index + 1}`,
}));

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
        items={photos}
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
