import { useRef, useState } from "react";

const categories = [
  {
    label: "Events",
    entries: [
      [
        "MUN",
        "Samanjasya",
        "Our flagship Model United Nations conference is open to everyone, including delegates who aren’t members of Suvakta.",
      ],
      [
        "MHYS",
        "Miranda House Youth Summit",
        "Members can attend the summit as one of their four official delegations.",
      ],
    ],
  },
  {
    label: "Core Union",
    entries: [
      ["President", "Ms. Kritika Suhani", "Leads the club and works with sponsors."],
      [
        "Vice president",
        "Ms. Aarya Lakhera",
        "Helps members with advice and last-minute decisions.",
      ],
      ["Treasurer", "Ms. Eliza Sneh", "Works with sponsors on behalf of Suvakta."],
      ["Joint Secretary", "Ms. Radhika Bathla", "Keeps the club’s administrative work moving."],
      [
        "MUN Co Ordinator",
        "Ms. Aishee Majumdar",
        "Helps beginners find their feet through training and geopolitics sessions.",
      ],
    ],
  },
  {
    label: "Training",
    entries: [
      [
        "Saturday",
        "In person",
        "Members meet offline for training. No previous MUN experience is required.",
      ],
      ["Sunday", "Online", "The weekend continues with an online training session."],
      [
        "Alternate Mondays",
        "Mock committees",
        "Members practise committee procedure in simulations to prepare for rules of procedure clearance.",
      ],
    ],
  },
];

function Arrow({ previous = false }: { previous?: boolean }) {
  return (
    <svg
      viewBox="0 0 40 80"
      width="40"
      height="80"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      style={{ transform: previous ? "rotate(180deg)" : undefined }}
    >
      <path d="M2 2h7v20l10 10h19v7H16L2 25ZM2 78h7V58l10-10h19v-7H16L2 55Z" />
    </svg>
  );
}

export function Highlights() {
  const [active, setActive] = useState(0);
  const tabs = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const { entries } = categories[active];
  function move(direction: number) {
    const el = rail.current!;
    const distance =
      el.children[1].getBoundingClientRect().left - el.children[0].getBoundingClientRect().left;
    const max = el.scrollWidth - el.clientWidth;
    const next = el.scrollLeft + direction * distance;
    el.scrollTo({
      left:
        direction > 0 && el.scrollLeft >= max - 2
          ? 0
          : direction < 0 && el.scrollLeft < 2
            ? max
            : next,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }
  function select(index: number) {
    setActive(index);
    (tabs.current!.children[index] as HTMLButtonElement).focus({ preventScroll: true });
  }
  return (
    <section className="sa-highlights" aria-label="Club highlights">
      <div className="sa-intro">
        <h2 data-reveal="">Club life</h2>
        <p data-reveal="">Meet the union, explore our conferences and find out when we train.</p>
        <div className="sa-arrows">
          <button aria-label="Previous entry" onClick={() => move(-1)}>
            <Arrow previous />
          </button>
          <button aria-label="Next entry" onClick={() => move(1)}>
            <Arrow />
          </button>
        </div>
      </div>
      <div className="sa-browser">
        <div className="sa-tabs" ref={tabs} role="tablist" aria-label="Browse club life">
          {categories.map(({ label, entries }, index) => (
            <button
              key={label}
              id={"sa-tab-" + index}
              role="tab"
              aria-selected={active === index}
              aria-controls="sa-entries"
              tabIndex={active === index ? 0 : -1}
              onKeyDown={(e) => {
                const count = categories.length;
                const target = (
                  {
                    ArrowLeft: (index + count - 1) % count,
                    ArrowRight: (index + 1) % count,
                    Home: 0,
                    End: count - 1,
                  } as Record<string, number>
                )[e.key];
                if (target !== undefined) {
                  e.preventDefault();
                  select(target);
                }
              }}
              onClick={() => select(index)}
            >
              {label}
              <sup>{entries.length}</sup>
            </button>
          ))}
        </div>
        <div
          ref={rail}
          className="sa-rail"
          key={active}
          id="sa-entries"
          role="tabpanel"
          tabIndex={0}
          aria-labelledby={"sa-tab-" + active}
        >
          {entries.map(([tag, title, copy]) => (
            <article key={title}>
              <strong>{tag}</strong>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
