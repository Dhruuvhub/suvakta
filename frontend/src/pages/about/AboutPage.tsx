import { useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useAppNavigate } from "@/hooks/useAppNavigate";
import { NAV_LINKS } from "@/sections/Navbar/navLinks";
import { GALLERY_IMAGES } from "@/components/ui/InfiniteGallery/galleryData";
import { Eye } from "./Eye";
import { Hero, Mark } from "./Hero";
import { Highlights } from "./Highlights";
import { useAboutMotion } from "./useAboutMotion";
import "./about.css";

function SiteLink({ to, children }: { to: string; children: ReactNode }) {
  const navigate = useAppNavigate();
  return (
    <Link
      to={to}
      onClick={(event) => {
        if (
          to.startsWith("/#") ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          event.button !== 0
        )
          return;
        event.preventDefault();
        navigate(to);
      }}
    >
      {children}
    </Link>
  );
}

function useDestinations() {
  const { user, isAuthenticated } = useAuth();
  const account = isAuthenticated
    ? { label: "My profile", to: user?.role === "admin" ? "/admin" : "/dashboard" }
    : { label: "Members only", to: "/login" };
  const links = [
    { label: "Home", to: "/" },
    ...NAV_LINKS.filter(
      (link) =>
        link.label !== "About" &&
        (isAuthenticated || !["Resources", "Leaderboard"].includes(link.label)),
    ),
    account,
  ];
  return { links, account };
}

function Controls() {
  const { links, account } = useDestinations();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <header
      className="sa-controls"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <SiteLink to={account.to}>
        {account.label} <ArrowUpRight aria-hidden="true" />
      </SiteLink>
      <button
        ref={toggle}
        aria-expanded={open}
        aria-controls="sa-menu"
        onClick={() => setOpen(!open)}
      >
        {open ? (
          <>
            <X size={17} />
            Close
          </>
        ) : (
          <>
            <Menu size={17} />
            Menu
          </>
        )}
      </button>
      <nav id="sa-menu" hidden={!open} aria-label="Main">
        {links.map(({ to, label }) => (
          <SiteLink key={to} to={to}>
            {label}
            <ArrowUpRight aria-hidden="true" />
          </SiteLink>
        ))}
      </nav>
    </header>
  );
}

const milestones = [
  {
    label: "2024",
    title: "Samanjasya",
    copy: "Miranda House’s premier Model United Nations conference, where delegates debate, deliberate, and drive change.",
    photo: 4,
    alt: "Speakers at the lectern at Miranda House",
  },
  {
    label: "MHYS",
    title: "Miranda House Youth Summit",
    copy: "Suvakta also organises the Miranda House Youth Summit. Members can count either conference towards their four official delegations.",
    photo: 0,
    alt: "Audience seated in the Miranda House auditorium",
  },
];

function History() {
  return (
    <section className="sa-history" data-dark="">
      <h2 data-reveal="">History</h2>
      <div className="sa-milestones">
        {milestones.map((item) => (
          <article key={item.label}>
            <div className="sa-label" data-reveal="">
              {item.label}
            </div>
            <h3 data-reveal="">{item.title}</h3>
            <p data-reveal="">{item.copy}</p>
            <div className="sa-film" data-reveal="">
              <img
                loading="lazy"
                decoding="async"
                src={GALLERY_IMAGES[item.photo].src}
                alt={item.alt}
              />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

const figures = [
  [5, "MUN conferences in total"],
  [4, "official delegations"],
  [1, "unofficial MUN"],
  [65, "attendance required for a certificate"],
] as const;

function Identity() {
  return (
    <>
      <section className="sa-identity" aria-label="About Suvakta">
        <h2>
          <span data-reveal="">
            Suvakta.{" "}
            <span className="sa-tags">
              <span>Diplomacy</span>
              <span>Dialogue</span>
              <span>Democratic discourse</span>
            </span>
          </span>
          <span data-reveal="">
            We see <span className="sa-eye-inset"><Eye view="detail" /></span> every
          </span>
          <span data-reveal="">side.</span>
        </h2>
        <p data-reveal="">
          SUVAKTA is the official Model United Nations (MUN) Club of Miranda House, University of
          Delhi. Rooted in the principles of diplomacy, dialogue, and democratic discourse, Suvakta
          is a confluence of young minds committed to understanding the forces that shape our world
          and engaging with them through informed and purposeful deliberation.
        </p>
        <p data-reveal="">
          At its core, Suvakta seeks to nurture globally conscious young leaders who can question
          with curiosity, negotiate with conviction, and articulate with clarity. It provides a
          space where diverse perspectives converge, ideas are challenged, and discourse becomes a
          means of developing intellectual rigour and a nuanced understanding of global affairs.
        </p>
        <p data-reveal="">
          The club is committed to creating an intellectually vibrant environment that extends
          beyond conventional simulations, encouraging engagement with the political, social,
          economic, and humanitarian questions that define our times. Suvakta encourages speakers
          and delegates to examine these complex issues from multiple perspectives.
        </p>
        <p data-reveal="">
          Through its conferences, workshops, training programmes, simulations, and other academic
          engagements, Suvakta continues to foster a culture of dialogue, diplomacy, and intellectual
          curiosity—preparing young minds to participate meaningfully in the conversations that
          transcend borders and shape the future.
        </p>
        <Mark />
      </section>
      <section className="sa-figures">
        <h2 data-reveal="">
          What members
          <br />
          commit to.
        </h2>
        <p data-reveal="">
          Members attend five MUNs across official delegations and an unofficial conference.
        </p>
        <dl>
          {figures.map(([number, label], i) => (
            <div key={label} className="sa-row">
              <dt>
                <span aria-hidden="true">[0{i + 1}]</span>
                {label}
              </dt>
              <dd>
                <span data-number={number}>{number}</span>
                {number === 65 ? "%" : ""}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}

const stages = [
  [
    "Train",
    "Learn how a committee works before you take the floor.",
    [
      "Saturday sessions in person",
      "Sunday sessions online",
      "Mock committees on alternate Mondays",
    ],
  ],
  [
    "Debate",
    "Represent Miranda House at Model United Nations conferences.",
    ["Research your portfolio", "Speak in committee", "Negotiate with other delegates"],
  ],
  [
    "Organise",
    "Bring a conference to life at Miranda House.",
    ["Plan Samanjasya", "Volunteer at club events", "Help run the Youth Summit"],
  ],
] as const;

function Process() {
  return (
    <section className="sa-process" data-dark="" aria-label="Club activities">
      <div className="sa-pin">
        <div className="sa-orb" aria-hidden="true" />
        <h2>
          {stages.map(([name]) => (
            <span className="sa-stage" key={name}>
              <span className="sr-only">{name} </span>
              {Array.from(name, (letter, i) => (
                <span key={i} aria-hidden="true">
                  {letter}
                </span>
              ))}
            </span>
          ))}
        </h2>
        {stages.map(([name, copy, items]) => (
          <article className="sa-card" key={name} aria-label={name}>
            <h3>{copy}</h3>
            <ul>
              {items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}

const explore = [
  ["Samanjasya", "/#about-blue-card"],
  ["Core Union", "/#speakers"],
  ["Core Team", "/#core-team"],
  ["Gallery", "/gallery"],
];

function Closing() {
  const { links, account } = useDestinations();
  return (
    <footer>
      <div className="sa-panel" data-dark="">
        <Eye view="mosaic" />
        <div className="sa-tiles" aria-hidden="true">
          {Array.from({ length: 40 }, (_, i) => (
            <span key={i} />
          ))}
        </div>
        <nav aria-label="Explore Suvakta">
          {explore.map(([label, to]) => (
            <SiteLink to={to} key={to}>
              {label}
            </SiteLink>
          ))}
        </nav>
        <Mark />
      </div>
      <div className="sa-footer">
        <div>
          <p>
            See you there! Explore Samanjasya or sign in to see your activity, awards and standing.
          </p>
          <SiteLink to={account.to}>
            {account.label}
            <ArrowUpRight aria-hidden="true" />
          </SiteLink>
        </div>
        <nav aria-label="Footer">
          {links.map(({ to, label }) => (
            <SiteLink to={to} key={to}>
              {label}
            </SiteLink>
          ))}
        </nav>
        <small>© Suvakta · Miranda House</small>
      </div>
    </footer>
  );
}

export default function AboutPage() {
  const page = useRef<HTMLDivElement>(null);
  useAboutMotion(page);
  return (
    <div className="sv-about" ref={page}>
      <Controls />
      <main>
        <Hero />
        <History />
        <Identity />
        <Process />
        <Highlights />
      </main>
      <Closing />
    </div>
  );
}
