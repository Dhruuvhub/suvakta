import { useLayoutEffect, useRef, useState } from "react";
import { useLenis } from "lenis/react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { ArrowLeft } from "lucide-react";
import ScrollMorphHero, { CoreTeamHeading } from "@/components/ui/scroll-morph-hero";
import WheelCarousel from "@/components/ui/wheel-carousel";
import { RECAP_IMAGES } from "@/components/ui/InfiniteGallery/galleryData";

// Temporary gallery photos until the Secretariat roster is supplied.
const team = Array.from({ length: 21 }, (_, i) => ({
  image: RECAP_IMAGES[i % RECAP_IMAGES.length].src,
  imageAlt: RECAP_IMAGES[i % RECAP_IMAGES.length].alt,
  label: "Secretariat " + String(i + 1).padStart(2, "0"),
}));
const photos = team.map((item) => item.image);

export const CommunitySection = () => {
  const [expanded, setExpanded] = useState(false);
  const reduced = useReducedMotion();
  const wheel = useRef<HTMLDialogElement>(null);
  const lenis = useLenis();
  const track = useRef<HTMLElement>(null);
  // Begin gathering the photos on approach. The sticky panel releases at 1.
  const { scrollYProgress } = useScroll({ target: track, offset: ["start 55%", "end end"] });
  const progress = useTransform(scrollYProgress, (value) => (reduced ? 0.55 : value));
  const [ready, setReady] = useState(!!reduced);
  useMotionValueEvent(progress, "change", (value) => {
    const inRing = value >= 0.43 && value <= 0.67;
    if (ready !== inRing) setReady(inRing);
  });
  useLayoutEffect(() => {
    const dialog = wheel.current;
    if (!expanded || !dialog) return;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    const wasStopped = lenis?.isStopped;
    lenis?.stop();
    root.style.overflow = "hidden";
    dialog.showModal();
    dialog.querySelector<HTMLElement>("[role=listbox]")?.focus({ preventScroll: true });
    return () => {
      dialog.close();
      root.style.overflow = overflow;
      if (!wasStopped) lenis?.start();
    };
  }, [expanded, lenis]);
  return (
    <section
      id="core-team"
      ref={track}
      className="section-copy relative z-[2] overflow-clip rounded-t-[46.1538px] bg-suvakta-50 motion-safe:h-[calc(100dvh+190svh)] md:rounded-t-[42.6667px]"
    >
      <div className="pointer-events-none absolute left-[-1.92308px] top-[-1.92308px] h-[48.0769px] w-[calc(100%_+_3.84615px)] rounded-t-[92.3077px] border border-b-transparent border-l-suvakta-900 border-r-suvakta-900 border-t-suvakta-900 md:left-[-1.77778px] md:top-[-1.77778px] md:h-[44.4444px] md:w-[calc(100%_+_3.55556px)] md:rounded-t-[85.3333px]" />
      <div className="sticky top-0 grid place-items-center overflow-hidden pt-14 motion-safe:h-[100dvh] motion-reduce:py-8">
        <motion.div
          className="w-full"
          initial={false}
          animate={{ opacity: expanded ? 0 : 1, scale: expanded && !reduced ? 1.14 : 1 }}
          transition={{ duration: reduced ? 0 : 0.38 }}
        >
          <ScrollMorphHero
            images={photos}
            expanded={expanded}
            ready={ready}
            progress={progress}
            onExplore={() => setExpanded(true)}
          />
        </motion.div>
        <dialog
          ref={wheel}
          id="core-team-members"
          aria-label="Our core team"
          data-lenis-prevent
          onCancel={(e) => {
            e.preventDefault();
            setExpanded(false);
          }}
          className="fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none overflow-hidden bg-suvakta-50 p-0 backdrop:bg-transparent"
        >
          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ opacity: 0, scale: reduced ? 1 : 0.91 }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  transition: { delay: reduced ? 0 : 0.18, duration: reduced ? 0 : 0.45 },
                }}
                exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.2 } }}
                className="pointer-events-auto absolute inset-0 mx-auto flex max-w-[900px] flex-col items-center justify-center gap-[clamp(12px,3.6svh,38px)] px-3 py-5 text-suvakta-900"
              >
                <CoreTeamHeading />
                <div className="h-[min(82vw,61svh,480px)] min-h-0 w-full">
                  <WheelCarousel
                    items={team}
                    mode="custom"
                    background="transparent"
                    panelColor="#cfe2e3"
                    selectedColor="#172a2d"
                    textColor="#53777b"
                    markerColor="#e9a638"
                    markerSize={11}
                    markerGap={10}
                    apexInset={22}
                    photoWidth={43}
                    photoRadius={20}
                    visibleItems={4}
                    radius={235}
                    spacing={13}
                    appear={false}
                    itemClassName="aria-selected:font-extrabold transition-colors"
                    photoClassName="border-[4px] md:border-[6px] border-white ring-1 ring-suvakta-900 shadow-[0_6px_0_#172a2d30,0_12px_26px_#172a2d1a]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border-2 border-suvakta-900 bg-white px-5 text-sm font-bold shadow-[0_4px_0_#172a2d40] transition-colors hover:bg-suvakta-200"
                >
                  <ArrowLeft size={16} />
                  Back to overview
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </dialog>
      </div>
    </section>
  );
};
