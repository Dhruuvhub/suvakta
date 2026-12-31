import { useLayoutEffect, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function useAboutMotion(ref: RefObject<HTMLDivElement>) {
  useLayoutEffect(() => {
    const page = ref.current!;
    const find = (selector: string) => page.querySelector<HTMLElement>(selector)!;
    const all = (selector: string) => Array.from(page.querySelectorAll<HTMLElement>(selector));
    const oldTitle = document.title;
    document.title = "About us | Suvakta · Miranda House";

    // Use actual section boundaries, including the full scroll distance of the sticky scene.
    const dark = all("[data-dark]");
    const controls = find(".sa-controls");
    function contrast() {
      const y = controls.offsetTop + controls.offsetHeight / 2;
      controls.classList.toggle(
        "sa-invert",
        dark.some((el) => {
          const box = el.getBoundingClientRect();
          return box.top <= y && box.bottom > y;
        }),
      );
    }
    contrast();
    window.addEventListener("scroll", contrast, { passive: true });
    window.addEventListener("resize", contrast);
    const visibility = new IntersectionObserver((entries) => {
      for (const entry of entries)
        entry.target.classList.toggle("sa-visible", entry.isIntersecting);
    });
    all(".sa-mark,.sa-film,.sa-orb").forEach((item) => visibility.observe(item));

    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const hero = find(".sa-hero");
      // Load plays once. Scrolling only modulates the aperture, never restarts the intro.
      gsap
        .timeline({ delay: 1.85 })
        .to(hero, { "--split": 1, duration: 1.85, ease: "power3.inOut" })
        .to(hero, { "--aperture": 1, duration: 1.45, ease: "power3.inOut" }, "+=0.65");
      gsap.to(hero, {
        "--unfold": 0,
        ease: "none",
        scrollTrigger: {
          trigger: hero,
          start: "top top",
          end: "40% top",
          scrub: true,
        },
      });
      all("[data-reveal]").forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 30,
          clipPath: "inset(0 0 100% 0)",
          ease: "power2.out",
          scrollTrigger: { trigger: el, start: "top 98%", end: "top 72%", scrub: 0.25 },
        });
      });
      const numbers = all("[data-number]");
      numbers.forEach((el) => {
        const row = el.closest(".sa-row")!;
        const target = Number(el.dataset.number);
        const counter = { value: 0 };
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: row,
            start: "top 94%",
            toggleActions: "play none none reverse",
          },
        });
        timeline.from(row, { "--rule": 0, duration: 0.85, ease: "power3.inOut" }).to(
          counter,
          {
            value: target,
            duration: 1,
            ease: "power2.out",
            onUpdate: () => {
              el.textContent = String(Math.round(counter.value));
            },
          },
          0,
        );
      });

      const stages = all(".sa-stage").map((el) => Array.from(el.querySelectorAll("[aria-hidden]")));
      const process = find(".sa-process");
      const cards = all(".sa-card");
      // One scrubbed clock drives both layers, so reversing mid-letter is deterministic.
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: process,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: ({ progress }) => {
            const phase = progress * stages.length;
            stages.forEach((letters, index) =>
              letters.forEach((letter, i) => {
                const delay = (i / letters.length) * 0.22;
                letter.classList.toggle(
                  "sa-serif",
                  phase > index + delay && phase < index + 1 + delay,
                );
              }),
            );
          },
        },
      });
      cards.forEach((card, i) => {
        timeline.fromTo(
          card,
          { y: () => process.firstElementChild!.clientHeight * 1.05 },
          { y: () => -card.offsetHeight - 24, duration: 1, ease: "none" },
          i,
        );
      });
      gsap.to(find(".sa-orb"), {
        rotation: 130,
        ease: "none",
        scrollTrigger: { trigger: process, start: "top bottom", end: "bottom top", scrub: true },
      });
      gsap.fromTo(
        all(".sa-tiles span"),
        { scale: 1.03 },
        {
          scale: 0,
          stagger: { grid: [4, 10], from: "center", amount: 0.65 },
          duration: 0.55,
          ease: "power2.inOut",
          scrollTrigger: {
            trigger: find(".sa-panel"),
            start: "top 98%",
            end: "top 47%",
            scrub: 0.2,
          },
        },
      );
      return () => {
        numbers.forEach((el) => {
          el.textContent = el.dataset.number!;
        });
        stages.flat().forEach((letter) => letter.classList.remove("sa-serif"));
      };
    });
    return () => {
      document.title = oldTitle;
      visibility.disconnect();
      window.removeEventListener("scroll", contrast);
      window.removeEventListener("resize", contrast);
      media.revert();
    };
  }, [ref]);
}
