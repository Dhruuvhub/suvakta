import { useEffect, useRef, useState, type ReactNode } from "react";
import { ReactLenis } from "lenis/react";
import type { LenisRef } from "lenis/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "lenis/dist/lenis.css";

gsap.registerPlugin(ScrollTrigger);

const nativeScrollQuery = "(pointer: coarse), (prefers-reduced-motion: reduce)";

type SmoothScrollProps = {
  children: ReactNode;
};

export function SmoothScroll({ children }: SmoothScrollProps) {
  const lenisRef = useRef<LenisRef>(null);
  const [nativeScroll, setNativeScroll] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia(nativeScrollQuery).matches,
  );

  useEffect(() => {
    if ("scrollRestoration" in history) {
      history.scrollRestoration = "manual";
    }
    // ScrollManager owns section links, including direct visits on phones.
    if (!window.location.hash) window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const media = window.matchMedia(nativeScrollQuery);
    setNativeScroll(media.matches);

    const onChange = () => setNativeScroll(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (nativeScroll) return;

    const update = (time: number) => {
      lenisRef.current?.lenis?.raf(time * 1000);
    };

    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(update);
    };
  }, [nativeScroll]);

  useEffect(() => {
    if (nativeScroll) return;

    let cleanup: (() => void) | undefined;

    // Lenis attaches to the ref after ReactLenis mounts
    const frame = requestAnimationFrame(() => {
      const lenis = lenisRef.current?.lenis;
      if (!lenis) return;

      // Re-assert top after Lenis init (browser may have restored scroll)
      if ("scrollRestoration" in history) {
        history.scrollRestoration = "manual";
      }
      if (!window.location.hash) {
        window.scrollTo(0, 0);
        lenis.scrollTo(0, { immediate: true });
      }

      const onScroll = () => ScrollTrigger.update();
      lenis.on("scroll", onScroll);
      ScrollTrigger.refresh();

      cleanup = () => {
        lenis.off("scroll", onScroll);
      };
    });

    return () => {
      cancelAnimationFrame(frame);
      cleanup?.();
    };
  }, [nativeScroll]);

  if (nativeScroll) {
    return <>{children}</>;
  }

  return (
    <ReactLenis
      root
      ref={lenisRef}
      options={{
        autoRaf: false,
        duration: 1.75,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        wheelMultiplier: 0.8,
        // Keep touch gestures native on laptops with touchscreens, too.
        syncTouch: false,
      }}
    >
      {children}
    </ReactLenis>
  );
}
