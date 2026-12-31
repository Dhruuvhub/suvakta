import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import ScrollMorphHero from "@/components/ui/scroll-morph-hero";
import WheelCarousel from "@/components/ui/wheel-carousel";
import { GALLERY_IMAGES } from "@/components/ui/InfiniteGallery/galleryData";

// Temporary gallery photos until the Secretariat roster is supplied.
const team = GALLERY_IMAGES.slice(0, 21).map(({ src }, i) => ({
  image: src,
  imageAlt: "Suvakta event",
  label: "Secretariat " + String(i + 1).padStart(2, "0"),
}));
const photos = team.map((item) => item.image);

export const CommunitySection = () => {
  const [expanded, setExpanded] = useState(false);
  const reduced = useReducedMotion();
  const ring = useRef<HTMLDivElement>(null);
  function toggle(open: boolean) {
    setExpanded(open);
    ring.current?.toggleAttribute("inert", open);
    if (open)
      ring.current?.parentElement?.scrollIntoView({
        block: "center",
        behavior: reduced ? "instant" : "smooth",
      });
    else ring.current?.querySelector("button")?.focus({ preventScroll: true });
  }
  return (
    <section
      id="core-team"
      className="section-copy relative z-[2] overflow-hidden rounded-t-[46.1538px] bg-suvakta-50 py-8 md:rounded-t-[42.6667px]"
    >
      <div className="pointer-events-none absolute left-[-1.92308px] top-[-1.92308px] h-[48.0769px] w-[calc(100%_+_3.84615px)] rounded-t-[92.3077px] border border-b-transparent border-l-suvakta-900 border-r-suvakta-900 border-t-suvakta-900 md:left-[-1.77778px] md:top-[-1.77778px] md:h-[44.4444px] md:w-[calc(100%_+_3.55556px)] md:rounded-t-[85.3333px]" />
      <div
        className="relative"
        onKeyDown={(e) => {
          if (expanded && e.key === "Escape") toggle(false);
        }}
      >
        <motion.div
          ref={ring}
          initial={false}
          animate={{ opacity: expanded ? 0 : 1, scale: expanded && !reduced ? 1.14 : 1 }}
          transition={{ duration: reduced ? 0 : 0.38 }}
        >
          <ScrollMorphHero images={photos} expanded={expanded} onExplore={() => toggle(true)} />
        </motion.div>
        <div id="core-team-members">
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
                className="absolute inset-0 mx-auto flex max-w-[940px] flex-col items-center justify-center px-4 text-suvakta-900"
              >
                <h2 className="text-center text-[clamp(24px,4vw,48px)] font-medium leading-tight tracking-[-0.045em]">
                  OUR CORE TEAM
                </h2>
                <div
                  className="h-[67%] max-h-[540px] w-full"
                  ref={(el) => {
                    if (el && !el.contains(document.activeElement))
                      el.querySelector<HTMLElement>("[role=listbox]")?.focus({
                        preventScroll: true,
                      });
                  }}
                >
                  <WheelCarousel
                    items={team}
                    mode="custom"
                    background="transparent"
                    panelColor="#cfe2e3"
                    selectedColor="#173d41"
                    textColor="#53777b"
                    markerColor="#e9a638"
                    markerSize={10}
                    markerGap={8}
                    apexInset={25}
                    photoWidth={39}
                    photoRadius={20}
                    visibleItems={4}
                    radius={235}
                    spacing={13}
                    appear={false}
                    photoClassName="shadow-lg"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => toggle(false)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-suvakta-900 px-5 text-sm font-bold hover:bg-white"
                >
                  <ArrowLeft size={16} />
                  Back to overview
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};
