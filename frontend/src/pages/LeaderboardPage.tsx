import {
  Avatar,
  Portal,
  useClubData,
  type Standing,
} from "@/components/Portal";
import { useMemberPhotos } from "@/hooks/useMemberPhotos";
import { useAuth } from "@/context/AuthContext";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ChevronRight, Trophy } from "lucide-react";
import { PublicMemberButton } from "@/components/PublicMemberCard";
import { awards, awardKeys } from "@/lib/awards";

const loadPodiumCard = () => import("@/components/PodiumCard");
const PodiumCard = lazy(loadPodiumCard);

function isPodium(row: Standing): row is Standing & { rank: 1 | 2 | 3 } {
  return row.rank === 1 || row.rank === 2 || row.rank === 3;
}

export function LeaderboardPage() {
  const { user } = useAuth();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const { data, status } = useClubData<{
    leaderboard: Standing[];
    scoring: Record<keyof typeof awards, number>;
  }>("/api/leaderboard", 20000);
  const photos = useMemberPhotos(data?.leaderboard);
  // Keep an open card in sync with the refreshed standings, including ties.
  const selected = data?.leaderboard.find((row) => row.id === selectedId);
  const active = selected && isPodium(selected) ? selected : null;
  useEffect(() => {
    if (active) return;
    setSelectedId(null);
    trigger.current?.focus({ preventScroll: true });
    trigger.current = null;
  }, [active]);
  return (
    <Portal rank={data?.leaderboard.find((row) => row.id === user?.id)?.rank}>
      <div className="club-hero">
        <div>
          <small>Suvakta · All time</small>
          <h1>Leaderboard</h1>
        </div>
        <Trophy size={44} />
      </div>
      <section className="club-panel">
        {data && (
          <>
            <p>Only approved profile results count. Equal positive scores share a rank.</p>
            <dl className="club-scoring">
              {awardKeys.map((key) => (
                <div key={key}>
                  <dt>{awards[key]}</dt>
                  <dd>{data.scoring[key]} {data.scoring[key] === 1 ? "pt" : "pts"}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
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
                {isPodium(row) ? (
                  <button
                    type="button"
                    className="club-rank podium-trigger"
                    aria-label={`Open rank ${row.rank} card for ${row.name || "Member"}`}
                    aria-haspopup="dialog"
                    onPointerEnter={loadPodiumCard}
                    onFocus={loadPodiumCard}
                    onClick={(event) => {
                      trigger.current = event.currentTarget;
                      setSelectedId(row.id);
                    }}
                  >
                    #{row.rank}
                    <ChevronRight aria-hidden size={15} />
                  </button>
                ) : (
                  <strong className="club-rank">
                    {row.rank ? "#" + row.rank : "—"}
                  </strong>
                )}
                <Avatar
                  src={photos.get(row.id)?.avatarUrl}
                  rank={row.rank}
                  canEnlarge={false}
                />
                <div className="club-grow">
                  <h3>
                    {isPodium(row) ? (row.name || "Member") : (
                      <PublicMemberButton id={row.id} className="member-trigger">
                        {row.name || "Member"}
                      </PublicMemberButton>
                    )}{" "}
                    {user?.id === row.id && (
                      <span className="club-good">You</span>
                    )}
                  </h3>
                  <p>{row.department}</p>
                </div>
                <div className="club-end">
                  <strong>{row.totalPoints} pts</strong>
                  <p>
                    {row.munsAttended} attended
                    <br />
                    {row.munsWon} won
                  </p>
                </div>
              </div>
            ))
          ))}
      </section>
      {active && (
        <Suspense fallback={null}>
          <PodiumCard
            member={active}
            photo={photos.get(active.id)?.avatarUrl}
            onClose={() => setSelectedId(null)}
          />
        </Suspense>
      )}
    </Portal>
  );
}
