import { EventBadge } from "@/sections/Hero/components/EventBadge";
import { HeroHeading } from "@/sections/Hero/components/HeroHeading";
import { HeroImageShuffle } from "@/sections/Hero/components/HeroImageShuffle";

export const Hero = () => {
  return (
    <section className="section-copy relative z-[1] overflow-hidden pt-[clamp(5.5rem,13svh,7.5rem)] lg:pt-[215.778px]">
      <div className="section-container">
        <div className="relative z-[2] flex flex-col items-center justify-center gap-y-[clamp(1rem,5vw,1.75rem)] md:gap-y-[35.5556px]">
          <div className="relative w-full">
            <EventBadge />
          </div>
          <HeroHeading />
        </div>
        <HeroImageShuffle />
      </div>
    </section>
  );
};
