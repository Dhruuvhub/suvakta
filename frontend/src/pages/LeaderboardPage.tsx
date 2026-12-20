import {
  Avatar,
  Portal,
  useClubData,
  type Standing,
} from "@/components/Portal";
import { useMemberPhotos } from "@/hooks/useMemberPhotos";
import { useAuth } from "@/context/AuthContext";
import { Trophy } from "lucide-react";
export function LeaderboardPage() {
  const { user } = useAuth();
  const { data, status } = useClubData<{ leaderboard: Standing[] }>(
    "/api/leaderboard",
    20000,
  );
  const photos = useMemberPhotos(data?.leaderboard);
  return (
    <Portal>
      <div className="club-hero">
        <div>
          <small>Suvakta · All time</small>
          <h1>Leaderboard</h1>
        </div>
        <Trophy size={44} />
      </div>
      <section className="club-panel">
        <p>
          Club points from recorded attendance and approved delegations. Members
          with equal points share a rank.
        </p>
        {status}
        {data &&
          (!data.leaderboard.length ? (
            <p className="club-empty">No members yet.</p>
          ) : (
            data.leaderboard.map((row) => (
              <div
                className={
                  "club-row club-standing" +
                  (user?.id === row.id ? " club-me" : "")
                }
                key={row.id}
              >
                <strong className="club-rank">
                  {row.rank ? "#" + row.rank : "—"}
                </strong>
                <Avatar src={photos.get(row.id)?.avatarUrl} />
                <div className="club-grow">
                  <h3>
                    {row.name || "Member"}{" "}
                    {user?.id === row.id && (
                      <span className="club-good">You</span>
                    )}
                  </h3>
                  <p>{row.department}</p>
                </div>
                <div className="club-end">
                  <strong>{row.totalPoints} pts</strong>
                  <p>{row.totalDelegations} attended</p>
                </div>
              </div>
            ))
          ))}
      </section>
    </Portal>
  );
}
