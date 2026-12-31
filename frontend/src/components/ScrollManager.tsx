import { useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useLenis } from "lenis/react";
import { scrollToSection } from "@/lib/scrollToSection";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import gsap from "gsap";

gsap.registerPlugin(ScrollTrigger);

/**
 * On route changes:
 * - when leaving home, clear intro overlays + kill home ScrollTriggers
 * - always reset Lenis/window scroll for the new page
 * Never touch the sun/veil on a fresh home load — PageIntro owns those.
 */
export function ScrollManager() {
  const { pathname, hash, key } = useLocation();
  const lenis = useLenis();
  const prevPathRef = useRef(pathname);

  useLayoutEffect(() => {
    const prevPath = prevPathRef.current;
    const leftHome = prevPath === "/" && pathname !== "/";
    prevPathRef.current = pathname;

    // Only strip intro DOM when navigating away from home (SPA).
    // On reload of `/`, PageIntro must keep the sun/veil to animate.
    if (leftHome) {
      document.body.style.overflow = "";
      document.getElementById("page-intro-veil")?.remove();
      document.getElementById("sun-loader")?.remove();
      ScrollTrigger.getAll().forEach((t) => t.kill());
    }

    // Non-home routes: ensure no leftover body lock / intro nodes
    if (pathname !== "/") {
      document.body.style.overflow = "";
      document.getElementById("page-intro-veil")?.remove();
      document.getElementById("sun-loader")?.remove();
    }

    const id = hash.replace(/^#/, "");

    const goTop = () => {
      lenis?.resize();
      lenis?.scrollTo(0, { immediate: true });
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      ScrollTrigger.refresh();
    };

    if (id && pathname === "/") {
      let frame: number;
      const schedule = () => {
        frame = requestAnimationFrame(() => scrollToSection(id, lenis));
      };
      if (document.getElementById("page-intro-veil")) {
        window.addEventListener("page-intro-complete", schedule, { once: true });
      } else {
        schedule();
      }
      return () => {
        window.removeEventListener("page-intro-complete", schedule);
        cancelAnimationFrame(frame);
      };
    }

    // Don't yank scroll on first home paint — intro handles that
    if (pathname === "/" && prevPath === "/") {
      return;
    }

    goTop();
    const frame = requestAnimationFrame(() => {
      lenis?.resize();
      lenis?.scrollTo(0, { immediate: true });
      ScrollTrigger.refresh();
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash, key, lenis]);

  return null;
}
