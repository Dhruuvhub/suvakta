import type Lenis from "lenis";

export function scrollToSection(id: string, lenis?: Lenis | null) {
  const el = document.getElementById(id);
  if (!el) return;
  // Center the conference details below the fixed header, including on phones.
  const inset = id === "samanjasya"
    ? Math.max(80, (window.innerHeight + 64 - el.offsetHeight) / 2)
    : 80;
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(el, { offset: -inset });
  } else {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: el.getBoundingClientRect().top + window.scrollY - inset,
      behavior: reduced ? "auto" : "smooth",
    });
  }
}
