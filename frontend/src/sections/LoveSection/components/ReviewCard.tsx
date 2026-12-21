import { Quote } from "lucide-react";

type ReviewCardProps = {
  name: string;
  role: string;
  text: string;
  avatarColor: string;
  rotation: string;
  number: number;
  total: number;
};

export function ReviewCard({
  name,
  role,
  text,
  avatarColor,
  rotation,
  number,
  total,
}: ReviewCardProps) {
  const initials = name.split(" ").map((part) => part[0]).join("");

  return (
    <figure
      className={`relative flex min-h-[16.5rem] w-full max-w-[26.9rem] flex-col justify-between gap-4 rounded-[2rem] border border-suvakta-900 bg-white p-[clamp(1.25rem,6vw,2rem)] font-dm-sans shadow-[0_7px_0_rgba(0,0,0,0.15)] md:min-h-[320px] md:max-w-[540.444px] md:rounded-[42.6667px] md:px-9 md:py-8 ${rotation}`}
    >
      <figcaption className="flex items-center gap-3 md:gap-4">
        <span
          aria-hidden="true"
          className={`grid size-11 shrink-0 place-items-center rounded-full border border-suvakta-900 text-base font-bold md:size-16 md:text-2xl ${avatarColor}`}
        >
          {initials}
        </span>
        <span>
          <strong className="block text-base leading-tight md:text-[22px]">{name}</strong>
          <span className="text-xs text-suvakta-600 md:text-base">{role}</span>
        </span>
        <Quote aria-hidden="true" className="ml-auto size-7 shrink-0 fill-current text-suvakta-500 md:size-10" />
      </figcaption>
      <blockquote className="text-[clamp(1rem,4.4vw,1.2rem)] font-medium leading-[1.35] tracking-[-0.015em] md:text-[22px]">
        {text}
      </blockquote>
      <div className="flex items-center justify-between border-t border-suvakta-100 pt-3 text-xs font-semibold text-suvakta-600 md:text-sm">
        <span>Suvakta · Sample review</span>
        <span className="tabular-nums">{number} / {total}</span>
      </div>
    </figure>
  );
}
