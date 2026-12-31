import { Link } from "react-router-dom";
import { Eye } from "./Eye";

export function Mark() {
  return (
    <svg className="sa-mark" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
      {[0, 90, 180, 270].map((angle) => (
        <path key={angle} transform={"rotate(" + angle + " 50 50)"} d="M0 0H22L44 22 22 44V22H0Z" />
      ))}
    </svg>
  );
}

// The B and US cross the cut on opposite sides. Reuse the same outlines so
// the two halves meet exactly at every viewport width, even before fonts load.
function Title() {
  return (
    <h1 className="sa-title">
      <span className="sr-only">About us</span>
      <svg
        className="sa-top"
        aria-hidden="true"
        viewBox="0 0 944 136"
        fill="currentColor"
        fillRule="evenodd"
        preserveAspectRatio="none"
      >
        <defs>
          <path
            id="sa-b"
            d="M151 0H209Q253 0 253 35Q253 53 238 62Q260 70 260 97Q260 136 207 136H151ZM179 25V55H207Q226 55 226 40Q226 25 206 25ZM179 77V111H209Q232 111 232 94Q232 77 209 77Z"
          />
          <path
            id="sa-u"
            d="M421 0H449V77Q449 112 479 112Q509 112 509 77V0H536V78Q536 136 479 136Q421 136 421 78Z"
          />
          <g id="sa-us">
            <use href="#sa-u" x="282" />
            <path d="M938 40H911Q908 23 885 23Q865 23 865 37C865 62 942 43 942 94Q942 136 889 136Q838 136 833 94H861Q866 112 890 112Q914 112 914 98C914 71 837 92 837 40Q837 0 886 0Q934 0 938 40Z" />
          </g>
          <g id="sa-word">
            <path d="M0 136L53 0H84L136 136H106L97 112H39L30 136ZM47 88H89L68 29Z" />
            <use href="#sa-b" />
            <path d="M339 0C429 0 429 136 339 136S249 0 339 0ZM339 25C287 25 287 111 339 111S391 25 339 25Z" />
            <use href="#sa-u" />
            <path d="M550 0H661V25H619V136H591V25H550Z" />
            <use href="#sa-us" />
          </g>
          <clipPath id="sa-above">
            <rect width="944" height="68" />
          </clipPath>
          <clipPath id="sa-below">
            <rect y="68" width="944" height="68" />
          </clipPath>
        </defs>
        <use href="#sa-word" clipPath="url(#sa-above)" />
        <use href="#sa-b" className="sa-extension" />
      </svg>
      <svg
        className="sa-bottom"
        aria-hidden="true"
        viewBox="0 0 944 136"
        fill="currentColor"
        fillRule="evenodd"
        preserveAspectRatio="none"
      >
        <use href="#sa-word" clipPath="url(#sa-below)" />
        <use href="#sa-us" className="sa-extension" />
      </svg>
    </h1>
  );
}

export function Hero() {
  return (
    <section className="sa-hero" aria-label="About Suvakta">
      <Link className="sa-logo" to="/">
        Suvakta
      </Link>
      <nav className="sa-crumbs" aria-label="Breadcrumb">
        <Link to="/">Home ↱</Link>
        <span aria-current="page">About us ↱</span>
      </nav>
      <Title />
      <div className="sa-band" aria-hidden="true">
        <Eye view="band" />
        {/* Reuse the title outlines inside the moving aperture to keep the overlap legible. */}
        <div className="sa-title">
          {["sa-b", "sa-us"].map((id, i) => (
            <svg
              key={id}
              className={i === 0 ? "sa-top" : "sa-bottom"}
              viewBox="0 0 944 136"
              fill="currentColor"
              fillRule="evenodd"
              preserveAspectRatio="none"
            >
              <use href={"#" + id} className="sa-extension" />
            </svg>
          ))}
        </div>
      </div>
      <div className="sa-hairline" />
      <Mark />
      <img
        className="sa-brand"
        src="/assets/mobile/suvakta-wordmark.webp"
        alt="Suvakta"
        width="540"
        height="115"
      />
    </section>
  );
}
