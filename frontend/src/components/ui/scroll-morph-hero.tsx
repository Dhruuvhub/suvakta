import { useEffect, useRef, useState } from "react";
import { easeInOut, motion, useReducedMotion, useTransform, type MotionValue } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

// One reversible timeline. Flat intervals hold the line, ring and final arc.
const stops = [0, 0.2, 0.24, 0.46, 0.68, 0.95];
function pose(x: number, y: number, angle: number, scale: number) {
  return `translate3d(${x}px, ${y}px, 0px) rotate(${angle}deg) scale(${scale})`;
}
function FlipCard({
  src,
  index,
  total,
  size,
  viewWidth,
  progress,
  reduced,
}: {
  src: string;
  index: number;
  total: number;
  size: number;
  viewWidth: number;
  progress: MotionValue<number>;
  reduced: boolean;
}) {
  const slot = index - (total - 1) / 2;
  const angle = (slot * 360) / total;
  const rad = (angle * Math.PI) / 180;
  const radius = size * 0.405;
  const x = Math.sin(rad) * radius;
  const y = -Math.cos(rad) * radius;
  const width = (radius * 4.7) / total;

  const scatter = index * 2.4;
  const line = pose((slot * size * 0.94) / total, 0, 0, 0.46);
  const circle = pose(x, y, angle, 1);
  // Keep both ends of the arch inside the viewport, including on narrow phones.
  const arcAngle = (slot * 140) / Math.max(1, total - 1);
  const arcRad = (arcAngle * Math.PI) / 180;
  const arcRadius = Math.min(viewWidth * 0.45, size * 0.86);
  const arc = pose(
    Math.sin(arcRad) * arcRadius,
    (0.68 - Math.cos(arcRad)) * arcRadius,
    arcAngle,
    (arcRadius * 2.04) / (total * width),
  );
  const transform = useTransform(
    progress,
    stops,
    [
      pose(
        Math.cos(scatter) * size * 0.62,
        Math.sin(scatter) * size * 0.55,
        Math.sin(scatter) * 100,
        0.6,
      ),
      line,
      line,
      circle,
      circle,
      arc,
    ],
    { ease: easeInOut },
  );
  const opacity = useTransform(progress, [0, 0.13], [0, 1]);

  return (
    <motion.div
      className="absolute"
      style={{ width, height: width * 1.41, transform, opacity, perspective: 900 }}
      aria-hidden="true"
    >
      {" "}
      <motion.div
        className="relative h-full w-full"
        style={{ transformStyle: "preserve-3d" }}
        whileHover={reduced ? undefined : { rotateY: 180 }}
        transition={{ type: "spring", stiffness: 240, damping: 22 }}
      >
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          className="absolute inset-0 h-full w-full rounded-[18%/13%] object-cover shadow-lg"
          style={{
            backfaceVisibility: "hidden",
            objectPosition: 30 + (index % 3) * 20 + "% center",
          }}
        />
        <span
          className="absolute inset-0 grid place-items-center rounded-[18%/13%] bg-suvakta-600 text-white shadow-lg"
          style={{
            transform: "rotateY(180deg)",
            backfaceVisibility: "hidden",
            fontSize: width * 0.36,
          }}
        >
          {String(index + 1).padStart(2, "0")}
        </span>
      </motion.div>
    </motion.div>
  );
}

export function CoreTeamHeading({ size }: { size?: number }) {
  return (
    <h2
      className="flex shrink-0 items-center justify-center gap-[0.2em] whitespace-nowrap font-sugar_peachy text-[min(9vw,8svh,68px)] font-black leading-none tracking-tight text-suvakta-900"
      style={{ fontSize: size }}
    >
      OUR CORE{" "}
      <span className="-rotate-2 rounded-[0.13em] border border-suvakta-900 bg-suvakta-600 px-[0.21em] py-[0.07em] text-white shadow-[0_0.08em_0_rgba(0,0,0,0.16)]">
        TEAM
      </span>
    </h2>
  );
}

export default function ScrollMorphHero({
  images,
  onExplore,
  expanded,
  ready,
  progress,
}: {
  images: string[];
  onExplore: () => void;
  expanded: boolean;
  ready: boolean;
  progress: MotionValue<number>;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const reduced = !!useReducedMotion();
  const [{ size, viewWidth }, setDimensions] = useState({ size: 0, viewWidth: 0 });
  const opacity = useTransform(progress, [0.37, 0.46, 0.68, 0.78], [0, 1, 1, 0]);
  const y = useTransform(opacity, [0, 1], [14, 0]);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setDimensions({ size: Math.min(width, height), viewWidth: width });
    });
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={stage}
      className="relative mx-auto flex w-full items-center justify-center"
      style={{ height: "min(110vw, 1000px, calc(100svh - 64px))" }}
    >
      {size > 0 &&
        images.map((src, index) => (
          <FlipCard
            key={index}
            src={src}
            index={index}
            total={images.length}
            size={size}
            viewWidth={viewWidth}
            progress={progress}
            reduced={reduced}
          />
        ))}
      <motion.div className="relative text-center" style={{ opacity, y }}>
        <CoreTeamHeading size={size * 0.068} />
        <button
          type="button"
          onClick={onExplore}
          disabled={!ready}
          aria-expanded={expanded}
          aria-controls="core-team-members"
          className="mt-[1.6em] inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-suvakta-900 bg-suvakta-200 px-[1.4em] py-[0.65em] font-bold tracking-[0.07em] shadow-[0_4px_0_#172a2d40] transition-colors hover:bg-white"
          style={{ fontSize: Math.max(10, size * 0.016) }}
        >
          CLICK TO EXPLORE <ArrowUpRight aria-hidden size="1.3em" />
        </button>
      </motion.div>
    </div>
  );
}
