import FlowingMenu from "@/components/ui/FlowingMenu/FlowingMenu";

const ITEMS = [
  {
    link: "#",
    text: "Expert Talks",
    image: "/assets/gallery/du-images/du-image-1.jpeg",
  },
  {
    link: "#",
    text: "Training Sessions",
    image: "/assets/gallery/du-images/du-image-2.jpeg",
  },
  {
    link: "#",
    text: "Career Opportunities",
    image: "/assets/gallery/du-images/du-image-3.jpeg",
  },
  {
    link: "#",
    text: "Public Speaking",
    image: "/assets/gallery/du-images/du-image-4.jpeg",
  },
];

export const ExpectationsSection = () => {
  return (
    <section
      id="expectations"
      className="section-copy relative -my-[46.1538px] overflow-visible bg-suvakta-800 py-[46.1538px] text-white md:-my-[42.6667px] md:py-[42.6667px]"
    >
      {/* Upward-arching top edge — SVG positioned above the section */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 56"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          position: "absolute",
          top: "-55px",
          left: 0,
          width: "100%",
          height: "56px",
          display: "block",
          pointerEvents: "none",
        }}
      >
        {/* Fills from the arch peak down to the bottom of the SVG (=section top edge) */}
        <path d="M0,56 Q720,0 1440,56 L1440,56 L0,56 Z" fill="#1A3D42" />
      </svg>
      <div className="section-container">
        <div className="flex min-h-[min(430.769px,70vh)] w-full flex-col md:min-h-[398.222px] md:flex-row">
          {/* Title */}
          <div className="flex w-full items-center justify-center py-[clamp(2.5rem,10vw,5.75rem)] pr-0 md:w-1/5 md:py-0 md:pr-[56.8889px]">
            <h2 className="text-center font-sugar_peachy text-[clamp(2rem,8vw,3.375rem)] leading-[1.1] md:text-[56.8889px] md:leading-[51.2px] md:max-h-[227.556px]">
              What to Expect
            </h2>
          </div>

          {/* FlowingMenu */}
          <div className="relative flex w-full flex-1 flex-col md:w-4/5">
            <FlowingMenu
              items={ITEMS}
              speed={18}
              bgColor="transparent"
              textColor="#ffffff"
              marqueeBgColor="#ffffff"
              marqueeTextColor="#120F17"
              borderColor="rgba(255,255,255,0.15)"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
