import { useEffect, useRef, useState } from "react";
import { easeInOut, motion, useReducedMotion, useTransform, type MotionValue } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

function pose(x: number, y: number, angle: number, scale: number) {
  return `translate3d(${x}px, ${y}px, 0px) rotate(${angle}deg) scale(${scale})`;
}
function FlipCard({
  src,
  index,
  total,
  size,
  viewWidth,
  viewHeight,
  progress,
  canFlip,
}: {
  src: string;
  index: number;
  total: number;
  size: number;
  viewWidth: number;
  viewHeight: number;
  progress: MotionValue<number>;
  canFlip: boolean;
}) {
  const slot = index - (total - 1) / 2;
  const angle = (slot * 360) / total;
  const rad = (angle * Math.PI) / 180;
  const radius = size * 0.405;
  const x = Math.sin(rad) * radius;
  const y = -Math.cos(rad) * radius;
  const ringWidth = (radius * 4.7) / total;

  // Fold the strip into staggered rows so each photo stays legible on narrow screens.
  const rows = viewWidth > viewHeight * 1.45 ? 2 : viewWidth > viewHeight ? 3 : 5;
  const columns = Math.ceil(total / rows);
  const row = index % rows;
  const count = Math.ceil((total - row) / rows);
  const pitch = Math.min((viewWidth * 0.94) / columns, (viewHeight * 0.9) / (rows * 1.41));
  const startX = (Math.floor(index / rows) - (count - 1) / 2) * pitch;
  const startY = (row - (rows - 1) / 2) * pitch * 1.41;
  const tilt = Math.sin(index * 2.4);
  // Lay out the image at its largest size so the animation only scales it down.
  const stackWidth = size * 0.27;
  const width = Math.max(stackWidth, pitch * 0.86 * 1.3);
  const startScale = (pitch * 0.86) / width;
  const strip = pose(startX, startY, tilt * 4, startScale);
  const circle = pose(x, y, angle, ringWidth / width);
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
  // The outside cards peel off first. The middle card lands on top of the stack.
  const order = Math.abs(slot) / Math.max(1, (total - 1) / 2);
  const delay = (1 - order) * 0.09;
  const stack = pose(tilt * size * 0.014, 0, slot === 0 ? -2 : tilt * 12, stackWidth / width);
  const transform = useTransform(
    progress,
    [0, 0.17, 0.26, 0.44, 0.64, 0.78, 0.79 + delay, 0.89 + delay, 1],
    [
      pose(
        startX * 1.12 + Math.cos(index * 2.4) * pitch * 0.25,
        startY * 1.14 + tilt * pitch * 0.4,
        tilt * 33,
        startScale * 1.3,
      ),
      strip,
      strip,
      circle,
      circle,
      arc,
      arc,
      stack,
      stack,
    ],
    { ease: easeInOut },
  );
  const opacity = useTransform(progress, [0, 0.09], [0, 1]);

  return (
    <motion.div
      className="absolute"
      style={{
        width,
        height: width * 1.41,
        transform,
        opacity,
        perspective: 900,
        zIndex: total - Math.floor(Math.abs(slot)),
      }}
      aria-hidden="true"
    >
      <motion.div
        className="relative h-full w-full"
        style={{ transformStyle: "preserve-3d" }}
        whileHover={canFlip ? { rotateY: 180 } : undefined}
        transition={{ type: "spring", stiffness: 240, damping: 22 }}
      >
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          className="absolute inset-0 h-full w-full rounded-[18%/13%] object-cover shadow-md"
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
  const [{ size, viewWidth, viewHeight }, setDimensions] = useState({
    size: 0,
    viewWidth: 0,
    viewHeight: 0,
  });
  const opacity = useTransform(progress, [0.39, 0.46, 0.64, 0.72], [0, 1, 1, 0]);
  const y = useTransform(opacity, [0, 1], [14, 0]);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setDimensions({ size: Math.min(width, height), viewWidth: width, viewHeight: height });
    });
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={stage}
      className="relative mx-auto flex w-full items-center justify-center"
      style={{ height: "min(1150px, calc(100svh - 64px))" }}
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
            viewHeight={viewHeight}
            progress={progress}
            canFlip={!reduced && ready}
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
