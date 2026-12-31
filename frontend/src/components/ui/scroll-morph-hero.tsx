import { useEffect, useRef, useState } from "react";
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";

type Phase = "scatter" | "line" | "circle";

function FlipCard({
  src,
  index,
  total,
  phase,
  size,
  progress,
  reduced,
}: {
  src: string;
  index: number;
  total: number;
  phase: Phase;
  size: number;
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

  // As the section leaves the viewport, unfold the ring into a moving arc.
  const arcAngle = useTransform(progress, (p) => ((slot * 6.5 - p * 42) * Math.PI) / 180);
  const dx = useTransform(() => (Math.sin(arcAngle.get()) * size * 1.12 - x) * progress.get());
  const dy = useTransform(
    () => ((1.34 - Math.cos(arcAngle.get()) * 1.12) * size - y) * progress.get(),
  );
  const turn = useTransform(() => ((arcAngle.get() * 180) / Math.PI - angle) * progress.get());
  const scale = useTransform(progress, [0, 1], [1, 1.45]);
  const scatter = index * 2.4;
  const target =
    phase === "scatter"
      ? {
          x: Math.cos(scatter) * size * 0.62,
          y: Math.sin(scatter) * size * 0.55,
          rotate: Math.sin(scatter) * 100,
          scale: 0.6,
          opacity: 0,
        }
      : phase === "line"
        ? { x: (slot * size * 0.94) / total, y: 0, rotate: 0, scale: 0.46, opacity: 1 }
        : { x, y, rotate: angle, scale: 1, opacity: 1 };

  return (
    <motion.div
      className="absolute"
      style={{ width, height: width * 1.41, x: dx, y: dy }}
      aria-hidden="true"
    >
      <motion.div
        className="h-full w-full"
        initial={false}
        animate={target}
        transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 64, damping: 15 }}
      >
        <motion.div className="h-full w-full" style={{ rotate: turn, scale, perspective: 900 }}>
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
      </motion.div>
    </motion.div>
  );
}

export default function ScrollMorphHero({
  images,
  onExplore,
  expanded,
}: {
  images: string[];
  onExplore: () => void;
  expanded: boolean;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const visible = useInView(stage, { once: true, amount: 0.18 });
  const reduced = !!useReducedMotion();
  const [size, setSize] = useState(0);
  const [phase, setPhase] = useState<Phase>("scatter");
  const { scrollYProgress } = useScroll({ target: stage, offset: ["center 42%", "end start"] });
  const morph = useSpring(scrollYProgress, { stiffness: 110, damping: 23 });
  const progress = useTransform(morph, (v) => (reduced ? 0 : Math.min(1, Math.max(0, v))));
  const opacity = useTransform(progress, [0.12, 0.55], [1, 0]);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      setSize(Math.min(entry.contentRect.width, entry.contentRect.height));
    });
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || reduced) return;
    const line = window.setTimeout(() => setPhase("line"), 60);
    const circle = window.setTimeout(() => setPhase("circle"), 980);
    return () => {
      window.clearTimeout(line);
      window.clearTimeout(circle);
    };
  }, [visible, reduced]);

  const ready = reduced || phase === "circle";
  return (
    <div
      ref={stage}
      className="relative mx-auto flex w-full max-w-[1000px] items-center justify-center"
      style={{ height: "min(110vw, 1000px, 92svh)", minHeight: "min(110vw, 480px)" }}
    >
      {size > 0 &&
        images.map((src, index) => (
          <FlipCard
            key={index}
            src={src}
            index={index}
            total={images.length}
            phase={reduced ? "circle" : phase}
            size={size}
            progress={progress}
            reduced={reduced}
          />
        ))}
      <motion.div className="relative text-center" style={{ opacity }}>
        <motion.div
          initial={false}
          animate={{ opacity: ready ? 1 : 0, y: ready ? 0 : 14 }}
          transition={{ duration: reduced ? 0 : 0.55, delay: reduced ? 0 : 0.38 }}
        >
          <h2
            className="font-medium leading-tight tracking-[-0.045em]"
            style={{ fontSize: size * 0.061 }}
          >
            OUR CORE TEAM
          </h2>
          <button
            type="button"
            onClick={onExplore}
            disabled={!ready}
            aria-expanded={expanded}
            aria-controls="core-team-members"
            className="min-h-11 rounded-full px-3 font-bold tracking-[0.18em] text-suvakta-500 transition-colors hover:text-suvakta-900 focus-visible:outline"
            style={{ fontSize: Math.max(10, size * 0.018) }}
          >
            CLICK TO EXPLORE
          </button>
        </motion.div>
      </motion.div>
    </div>
  );
}
