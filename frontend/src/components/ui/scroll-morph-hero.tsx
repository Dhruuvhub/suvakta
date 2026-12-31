import { useEffect, useRef, useState } from "react";
import { easeInOut, motion, useReducedMotion, useTransform, type MotionValue } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

// One reversible timeline. Flat intervals hold the line, ring and completed arch.
const stops = [0, 0.22, 0.27, 0.45, 0.65, 0.9];
function pose(x: number, y: number, angle: number, scale: number, z = 0) {
  return `translate3d(${x}px, ${y}px, ${z}px) rotate(${angle}deg) scale(${scale})`;
}
function FlipCard({
  src,
  index,
  total,
  size,
  viewWidth,
  stageHeight,
  progress,
  reduced,
}: {
  src: string;
  index: number;
  total: number;
  size: number;
  viewWidth: number;
  stageHeight: number;
  progress: MotionValue<number>;
  reduced: boolean;
}) {
  const slot = index - (total - 1) / 2;
  const angle = (slot * 360) / total;
  const rad = (angle * Math.PI) / 180;
  const radius = size * 0.395;
  const x = Math.sin(rad) * radius;
  const y = -Math.cos(rad) * radius;
  const width = (radius * 5.0) / total;
  const cardHeight = width * 1.41;

  // Golden-angle ellipse scatter fills the whole viewport with large depth-layered cards.
  const scatterAngle = index * 2.399963 + 0.4;
  const scatterDepth = 0.44 + 0.56 * Math.sqrt((index + 0.5) / total);
  const scatterX = Math.cos(scatterAngle) * viewWidth * 0.41 * scatterDepth;
  const scatterY = Math.sin(scatterAngle) * stageHeight * 0.34 * scatterDepth;
  const scatterScale = 1.65 + (index % 3) * 0.28;
  const scatterZ = (index % 3) * 24 - 24;
  const scatterTilt = Math.sin(scatterAngle * 1.7) * 28;

  // Wide horizontal line spanning across the viewport instead of clustering tightly.
  const lineSpan = Math.min(viewWidth * 0.92, size * 2.0);
  const lineScale = Math.min(0.96, Math.max(0.45, (lineSpan * 0.88) / (total * width)));
  const line = pose((slot * lineSpan) / Math.max(1, total - 1), 0, 0, lineScale, 0);

  const circle = pose(x, y, angle, 1, 0);

  // Complete 180° elliptical arch filling the stage width & height symmetrically.
  const arcAngle = (slot * 180) / Math.max(1, total - 1);
  const arcRad = (arcAngle * Math.PI) / 180;
  const arcRx = Math.min(viewWidth * 0.43, stageHeight * 0.88);
  const arcRy = Math.min(stageHeight * 0.68, viewWidth * 0.44);
  const arcOffsetY = arcRy / 2 + (cardHeight - width) / 4;
  const arcTangentDeg =
    (Math.atan2(arcRy * Math.sin(arcRad), arcRx * Math.cos(arcRad)) * 180) / Math.PI;
  const arcLength =
    (Math.PI / 2) * (3 * (arcRx + arcRy) - Math.sqrt((3 * arcRx + arcRy) * (arcRx + 3 * arcRy)));
  const arcScale = Math.min(1.18, Math.max(0.55, (arcLength * 0.85) / (total * width)));
  const arc = pose(
    Math.sin(arcRad) * arcRx,
    arcOffsetY - Math.cos(arcRad) * arcRy,
    arcTangentDeg,
    arcScale,
    0,
  );
  const transform = useTransform(
    progress,
    stops,
    [pose(scatterX, scatterY, scatterTilt, scatterScale, scatterZ), line, line, circle, circle, arc],
    { ease: easeInOut },
  );
  const opacity = useTransform(progress, [0, 0.04], [0.92, 1]);

  return (
    <motion.div
      className="absolute"
      style={{
        width,
        height: cardHeight,
        transform,
        opacity,
        perspective: 900,
        zIndex: index % 3,
      }}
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
  const [{ size, viewWidth, stageHeight }, setDimensions] = useState({
    size: 0,
    viewWidth: 0,
    stageHeight: 0,
  });
  const opacity = useTransform(progress, [0.38, 0.45, 0.65, 0.74], [0, 1, 1, 0]);
  const y = useTransform(opacity, [0, 1], [14, 0]);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setDimensions({ size: Math.min(width, height), viewWidth: width, stageHeight: height });
    });
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={stage}
      className="relative mx-auto flex w-full items-center justify-center"
      style={{ height: "min(110vw, 1000px, calc(100svh - 64px))", perspective: 1200 }}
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
            stageHeight={stageHeight}
            progress={progress}
            reduced={reduced}
          />
        ))}
      <motion.div className="relative z-10 text-center" style={{ opacity, y }}>
        <CoreTeamHeading size={size * 0.064} />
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
