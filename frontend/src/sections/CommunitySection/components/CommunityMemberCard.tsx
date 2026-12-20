import { PhotoButton } from "@/components/ProfilePhoto";

type CommunityMemberCardProps = {
  imageUrl?: string | null;
  name: string;
};

export function CommunityMemberCard({
  imageUrl,
  name,
}: CommunityMemberCardProps) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
  return (
    <div className="section-copy flex min-w-0 flex-col items-center gap-2">
      {imageUrl ? (
        <PhotoButton
          src={imageUrl}
          className="aspect-square w-full cursor-zoom-in overflow-hidden rounded-3xl border border-suvakta-900 [&>img]:h-full [&>img]:w-full [&>img]:object-cover"
        />
      ) : (
        <div
          aria-hidden="true"
          className="grid aspect-square w-full place-items-center rounded-3xl border border-suvakta-900 bg-suvakta-500 text-3xl font-bold text-white"
        >
          {initials}
        </div>
      )}
      <span className="max-w-full text-sm font-bold [overflow-wrap:anywhere]">
        {name}
      </span>
    </div>
  );
}
