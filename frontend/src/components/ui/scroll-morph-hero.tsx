import { useEffect, useRef, useState } from "react";
import {
  easeInOut,
  motion,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { ArrowUpRight } from "lucide-react";

// Projected x/y from the centre and width at the near camera position.
// Fixed, irregular positions let the same photos retrace their paths on reverse scroll.
const field = [
  [0.06, 0.48, 0.31],
  [-0.08, 0.24, 0.11],
  [-0.23, 0.38, 0.19],
  [-0.42, 0.32, 0.35],
  [-0.17, 0.09, 0.09],
  [-0.32, 0.02, 0.16],
  [-0.48, -0.13, 0.34],
  [-0.14, -0.09, 0.13],
  [-0.27, -0.35, 0.23],
  [-0.07, -0.28, 0.1],
  [0.02, -0.46, 0.29],
  [0.03, -0.12, 0.17],
  [0.18, -0.32, 0.12],
  [0.36, -0.31, 0.32],
  [0.19, -0.06, 0.09],
  [0.47, 0.08, 0.37],
  [0.29, 0.14, 0.14],
  [0.08, 0.1, 0.11],
  [0.18, 0.27, 0.13],
  [0.38, 0.43, 0.27],
  [-0.02, 0.02, 0.065],
] as const;
function FlipCard({
  src,
  index,
  total,
  size,
  viewWidth,
  viewHeight,
  progress,
  canFlip,
  pointerX,
  pointerY,
}: {
  src: string;
  index: number;
  total: number;
  size: number;
  viewWidth: number;
  viewHeight: number;
  progress: MotionValue<number>;
  canFlip: boolean;
  pointerX: MotionValue<number>;
  pointerY: MotionValue<number>;
}) {
  const slot = index - (total - 1) / 2;
  const angle = (slot * 360) / total;
  const rad = (angle * Math.PI) / 180;
  const radius = size * 0.405;
  const x = Math.sin(rad) * radius;
  const y = -Math.cos(rad) * radius;
  const ringWidth = (radius * 4.7) / total;

  const portrait = viewHeight > viewWidth;
  const shot = (i: number) => {
    const [u, v, w] = field[i % field.length]!;
    // Rotate the arrangement on portrait screens to use the taller axis.
    const depth = ringWidth / (size * w);
    return {
      x: (portrait ? -v : u) * viewWidth * depth,
      y: (portrait ? u : v) * viewHeight * depth,
      depth,
    };
  };
  const opening = shot(index);
  const closing = shot(index + 2);
  const width = size * Math.max(0.18, ringWidth / (size * Math.min(opening.depth, closing.depth)));
  const transform = useTransform(() => {
    const p = progress.get();
    const entering = p < 0.55;
    const photo = entering ? opening : closing;
    const blend = entering
      ? easeInOut(Math.min(1, Math.max(0, (p - 0.24) / 0.19)))
      : 1 - easeInOut(Math.min(1, Math.max(0, (p - 0.67) / 0.16)));
    const loose = 1 - blend;
    // A common camera displacement changes the apparent size of near cards fastest.
    const travel = entering ? (p - 0.2) * 0.66 : (0.87 - p) * 1.4;
    const depth = Math.max(0.07, blend + loose * (photo.depth + travel));
    const offsetX = photo.x - pointerX.get() * size * 0.009;
    const offsetY = photo.y - pointerY.get() * size * 0.009;
    const px = (x * blend + offsetX * loose) / depth;
    const py = (y * blend + offsetY * loose) / depth;
    const tilt = angle * blend + Math.sin(index * 2.4) * 5 * loose;
    return `translate3d(${px}px, ${py}px, 0) rotate(${tilt}deg) scale(${ringWidth / (width * depth)})`;
  });
  const zIndex = useTransform(progress, (p) =>
    Math.round(100 / (p < 0.55 ? opening.depth : closing.depth)),
  );
  const opacity = useTransform(progress, [0, 0.07], [0, 1]);
  return (
    <motion.div
      className="absolute"
      style={{
        width,
        height: width * 1.41,
        transform,
        opacity,
        perspective: 900,
        zIndex,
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
  const pointerX = useSpring(0, { stiffness: 90, damping: 20 });
  const pointerY = useSpring(0, { stiffness: 90, damping: 20 });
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
      onPointerMove={(event) => {
        if (reduced || event.pointerType !== "mouse") return;
        const box = event.currentTarget.getBoundingClientRect();
        pointerX.set(((event.clientX - box.left) * 2) / box.width - 1);
        pointerY.set(((event.clientY - box.top) * 2) / box.height - 1);
      }}
      onPointerLeave={() => {
        pointerX.set(0);
        pointerY.set(0);
      }}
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
            pointerX={pointerX}
            pointerY={pointerY}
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
