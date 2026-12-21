import { LoveHeading } from "./components/LoveHeading";
import { ReviewCard } from "./components/ReviewCard";
import "./reviews.css";

const reviews = [
  {
    name: "Aditi Sharma",
    role: "First-time delegate",
    text: "Before Samanjasya, I practised my opening speech in front of the mirror. By lunch, I was asking for more speaking time.",
    avatarColor: "bg-suvakta-200",
    rotation: "rotate-[4deg]",
  },
  {
    name: "Meera Nair",
    role: "Suvakta member",
    text: "At my first Suvakta workshop, we had to argue both sides of the same motion. I still use that trick to prep for committee.",
    avatarColor: "bg-amber-200",
    rotation: "rotate-[2deg]",
  },
  {
    name: "Kabir Mehta",
    role: "Samanjasya delegate",
    text: "The delegate who challenged every clause I wrote at Samanjasya ended up co-writing my favourite one. We’re friends now.",
    avatarColor: "bg-indigo-200",
    rotation: "",
  },
  {
    name: "Zoya Khan",
    role: "International Press",
    text: "My favourite bit of Samanjasya? Interviewing three delegates about the same vote and getting three completely different stories.",
    avatarColor: "bg-rose-200",
    rotation: "rotate-[-2deg]",
  },
  {
    name: "Ishita Sen",
    role: "Suvakta member",
    text: "I joined Suvakta for the debates. I stayed for the post-committee chai and the friends who’ll read a draft at midnight.",
    avatarColor: "bg-orange-200",
    rotation: "rotate-[-4deg]",
  },
];

export const LoveSection = () => {
  return (
    <section className="section-copy relative z-[1] overflow-x-clip bg-suvakta-50 pb-[clamp(5rem,18vw,8.6rem)] md:overflow-visible md:pb-[177.778px]">
      <div className="review-layout section-container relative">
        <div className="review-title sticky top-0 z-[0] flex w-full flex-col items-center justify-center pt-[clamp(4rem,18vw,7.2rem)] md:pt-[100px] pointer-events-none">
          <LoveHeading />
        </div>
        <div className="review-stack relative z-[1] -mt-[clamp(8rem,25vw,14rem)] md:-mt-[220px]">
          {reviews.map((review, index) => (
            <div
              key={review.name}
              className="sticky top-0 flex w-full flex-col items-center justify-center pt-[clamp(12rem,40vw_+_3rem,19.5rem)] md:pt-[284px]"
            >
              <ReviewCard {...review} number={index + 1} total={reviews.length} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
