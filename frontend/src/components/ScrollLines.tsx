import { useScrollLines } from "@/hooks/useScrollLines";
import { RainbowSides } from "@/components/RainbowSides";

/**
 * Drop-in replacement for Anima icon-5 / icon-6 imgs.
 * Same layout classes — paths are separate so GSAP can stagger them.
 */
export const ScrollLines = () => {
  useScrollLines();

  return (
    <div className="pointer-events-none absolute inset-0 hidden h-full min-h-[512.769px] w-full overflow-hidden lg:fixed lg:block lg:h-dvh lg:min-h-dvh">
      <RainbowSides
        side="right"
        className="absolute right-[-48.7131px] top-0 w-[205.749px] lg:right-[-67.5556px] lg:w-[285.333px]"
      />
      <RainbowSides
        side="left"
        className="absolute bottom-0 left-[-48.7131px] w-[205.749px] -scale-100 lg:left-[-67.5556px] lg:w-[285.333px]"
      />
    </div>
  );
};
