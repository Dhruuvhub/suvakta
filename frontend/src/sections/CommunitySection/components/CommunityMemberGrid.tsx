import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useClubData } from "@/components/Portal";
import { useMemberPhotos } from "@/hooks/useMemberPhotos";
import { CommunityMemberCard } from "./CommunityMemberCard";

type Member = { id: string; name: string | null; updatedAt: string };

function RegisteredMembers() {
  const { data, status } = useClubData<{ members: Member[] }>(
    "/api/club/community",
    30000,
  );
  const photos = useMemberPhotos(data?.members);
  if (status) return status;
  if (!data?.members.length) return <p>No registered members yet.</p>;
  return (
    <>
      <div className="grid w-full grid-cols-2 gap-4 lg:grid-cols-3">
        {data.members.map((member) => (
          <CommunityMemberCard
            key={member.id}
            memberId={member.id}
            name={member.name || "Member"}
            imageUrl={photos.get(member.id)?.avatarUrl}
          />
        ))}
      </div>
      <Link
        className="font-bold underline underline-offset-4"
        to="/leaderboard"
      >
        See all members on the leaderboard →
      </Link>
    </>
  );
}

export const CommunityMemberGrid = () => {
  const { isAuthenticated, isLoading } = useAuth();
  return (
    <div className="section-copy flex w-full flex-col items-center justify-center gap-5 text-center md:w-6/12">
      {isLoading ? null : isAuthenticated ? (
        <RegisteredMembers />
      ) : (
        <div className="flex flex-col items-center gap-5">
          <p>Sign in to meet the members of Suvakta.</p>
          <Link
            className="rounded-full border border-suvakta-900 bg-suvakta-500 px-8 py-3 font-bold text-white"
            to="/login"
          >
            Member sign in
          </Link>
          <Link className="font-bold underline underline-offset-4" to="/signup">
            Create an account
          </Link>
        </div>
      )}
    </div>
  );
};
