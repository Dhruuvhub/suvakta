import { useState, type ReactNode } from "react";
import { useParams } from "react-router-dom";
import { Award, Check, Expand, Link2, Trophy } from "lucide-react";
import { RankFrame } from "./RankFrame";
import { Portal, useClubData, type Standing } from "./Portal";
import { PhotoButton, PhotoDialog } from "./ProfilePhoto";
import "./public-member.css";

const awards = {
  bestDelegate: "Best Delegate",
  highCommendation: "High Commendation",
  specialMention: "Special Mention",
  honourableMention: "Honourable / Verbal Mention",
};

type Member = Omit<Standing, "id" | "updatedAt"> &
  Record<keyof typeof awards, number> & { avatarUrl: string | null };

export function PublicMemberButton({ id, children, className }: {
  id: string;
  children: ReactNode;
  className: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {children}
      </button>
      {open && (
        <PhotoDialog title="Public profile" close={() => setOpen(false)}>
          <PublicMemberCard key={id} id={id} />
        </PhotoDialog>
      )}
    </>
  );
}

export function PublicMemberPage() {
  const { memberId } = useParams();
  return (
    <Portal guest>
      {memberId && <PublicMemberCard key={memberId} id={memberId} />}
    </Portal>
  );
}

function PublicMemberCard({ id }: { id: string }) {
  const path = "/members/" + encodeURIComponent(id);
  const { data, status } = useClubData<Member>("/api/public" + path);
  const [copy, setCopy] = useState<"idle" | "copied" | "manual">("idle");
  const link = window.location.origin + path;
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setCopy("copied");
    } catch {
      setCopy("manual");
    }
  }
  if (!data) return <div role="status">{status}</div>;
  const earned = (Object.keys(awards) as (keyof typeof awards)[]).filter(key => data[key] > 0);
  const name = data.name?.trim() || "Member";
  const initials = name.split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();
  return (
    <article className="public-member">
      <div className="member-cover">
        <img src="/assets/mobile/logo.webp" alt="" width="26" height="26" />
        Suvakta
      </div>
      <div className="member-identity">
        <div className="member-photo">
          <RankFrame rank={data.rank}>
            {data.avatarUrl ? (
              <PhotoButton className="member-portrait" src={data.avatarUrl} />
            ) : (
              <span className="member-portrait" aria-hidden>{initials}</span>
            )}
          </RankFrame>
          {data.avatarUrl && <Expand className="member-enlarge" size={22} aria-hidden />}
        </div>
        <h2>{name}</h2>
        {data.department && <div className="member-position">{data.department}</div>}
        <div className="member-standing">
          <Trophy size={15} aria-hidden />
          {data.rank ? "Rank #" + data.rank : "Unranked"}
        </div>
      </div>
      <dl className="member-results">
        <div><dt>MUNs attended</dt><dd>{data.munsAttended}</dd></div>
        <div><dt>Wins</dt><dd>{data.munsWon}</dd></div>
        <div><dt>Points</dt><dd>{data.totalPoints}</dd></div>
      </dl>
      {earned.length > 0 && (
        <dl className="member-awards" aria-label="Awards">
          {earned.map(key => (
            <div key={key}>
              <dt><Award size={18} aria-hidden />{awards[key]}</dt>
              <dd>{data[key]}</dd>
            </div>
          ))}
        </dl>
      )}
      {copy === "manual" ? (
        <input aria-label="Public profile link" readOnly value={link} onFocus={event => event.target.select()} />
      ) : (
        <button type="button" className="member-copy" onClick={copyLink} aria-live="polite">
          {copy === "copied" ? <><Check size={17} aria-hidden />Link copied</> : <><Link2 size={17} aria-hidden />Copy profile link</>}
        </button>
      )}
    </article>
  );
}
