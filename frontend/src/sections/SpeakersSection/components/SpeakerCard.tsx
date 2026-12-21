import { useRef, useEffect } from "react";
import gsap from "gsap";

export type SpeakerCardProps = {
  className?: string;
  category: string;
  imageUrl: string;
  speakerName: string;
  description: React.ReactNode;
};

export const SpeakerCard = (props: SpeakerCardProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const tag = tagRef.current;
    if (!container || !tag) return;

    // Use quickTo for performant tracking
    const xTo = gsap.quickTo(tag, "x", { duration: 0.4, ease: "power3.out" });
    const yTo = gsap.quickTo(tag, "y", { duration: 0.4, ease: "power3.out" });

    // Base centering is handled by CSS left: 50% and GSAP xPercent: -50
    gsap.set(tag, { xPercent: -50, x: 0, y: 0 });

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      // tag.offsetLeft/Top give the base un-transformed CSS position
      const originX = tag.offsetLeft - (tag.offsetWidth / 2);
      const originY = tag.offsetTop;

      // Target position: cursor + slight offset to bottom-right
      const x = (mouseX + 16) - originX;
      const y = (mouseY + 24) - originY;

      xTo(x);
      yTo(y);
    };

    const handleMouseLeave = () => {
      // Release magnetic pull, return to CSS base position
      xTo(0);
      yTo(0);
    };

    container.addEventListener("mousemove", handleMouseMove);
    container.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      container.removeEventListener("mousemove", handleMouseMove);
      container.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);

  return (
    <div
      className={`section-copy relative mx-auto grid w-full min-w-0 max-w-lg grid-cols-[32%_minmax(0,1fr)] items-center gap-3 rounded-2xl border border-suvakta-900 bg-white p-3 shadow-[0_4px_0_#173d4126] md:block md:max-w-none md:rounded-none md:border-0 md:bg-transparent md:p-0 md:shadow-none ${props.className ?? ""}`}
    >
      <div className="relative contents w-full flex-col items-center md:flex">
        <div className="relative z-[2] hidden items-center justify-center border border-suvakta-900 bg-white md:mb-[-19.5556px] md:flex md:h-[39.1111px] md:px-[14.2222px] md:rounded-[7.11111px]">
          <span className="text-center font-bold">{props.category}</span>
        </div>
        <div className="relative w-full">
          {/* Hanging strings */}
          <div className="hidden md:contents">
          <div className="absolute bottom-full left-0 z-0 h-[150vh] w-[1px] bg-suvakta-900/15" />
          <div className="absolute bottom-full right-0 z-0 h-[150vh] w-[1px] bg-suvakta-900/15" />
          <div className="absolute top-full left-0 z-0 h-[150vh] w-[1px] bg-suvakta-900/15" />
          <div className="absolute top-full right-0 z-0 h-[150vh] w-[1px] bg-suvakta-900/15" />
          <div className="absolute left-0 top-0 z-[1] h-[17.3077px] w-[17.3077px] -translate-x-1/2 -translate-y-1/2 border border-suvakta-900 bg-white md:h-4 md:w-4" />
          <div className="absolute left-full top-0 z-[1] h-[17.3077px] w-[17.3077px] -translate-x-1/2 -translate-y-1/2 border border-suvakta-900 bg-white md:h-4 md:w-4" />
          <div className="absolute left-0 top-full z-[1] h-[17.3077px] w-[17.3077px] -translate-x-1/2 -translate-y-1/2 border border-suvakta-900 bg-white md:h-4 md:w-4" />
          <div className="absolute left-full top-full z-[1] h-[17.3077px] w-[17.3077px] -translate-x-1/2 -translate-y-1/2 border border-suvakta-900 bg-white md:h-4 md:w-4" />
          </div>
          <div
            ref={containerRef}
            className="relative overflow-hidden rounded-xl border border-suvakta-900 bg-white md:overflow-visible md:rounded-none md:shadow-[rgba(0,0,0,0.15)_5.33333px_5.33333px_0px_0px]"
            style={{ cursor: "url('https://c.animaapp.com/mrxuckkzwKTRkk/assets/icon-28.svg'), pointer" }}
          >
            <div className="pt-[112.5%]" />
            <picture>
              <source
                media="(max-width: 767px)"
                type="image/webp"
                srcSet={props.imageUrl.replace("/homepage/", "/mobile/").replace(".png", ".webp")}
              />
              <img
                src={props.imageUrl}
                loading="lazy"
                decoding="async"
                alt={props.speakerName}
                className="pointer-events-none absolute left-0 top-0 h-full w-full max-w-full object-cover"
              />
            </picture>
            
            {/* The single magnetic tag */}
            <div
              ref={tagRef}
              className="pointer-events-none absolute left-1/2 z-[10] hidden items-center justify-center border-2 border-solid border-suvakta-900 bg-[#EE7A43] text-white md:flex md:bottom-[14.2222px] md:h-8 md:px-[10.6667px] md:rounded-[17.7778px]"
            >
              <span className="font-bold whitespace-nowrap">{props.speakerName}</span>
            </div>
          </div>
        </div>
        <div className="border-suvakta-900 bg-white md:mt-[-1.77778px] md:w-[calc(100%_-_42.6667px)] md:border md:px-[14.2222px] md:py-[17.7778px] md:text-center">
          <div className="mb-2 md:hidden">
            <span className="text-xs font-bold uppercase tracking-wide text-suvakta-600">{props.category}</span>
            <h3 className="text-base font-bold leading-tight">{props.speakerName}</h3>
          </div>
          <p className="text-sm leading-5 md:text-[15.1111px] md:leading-[19.6444px]">
            {props.description}
          </p>
        </div>
      </div>
    </div>
  );
};
