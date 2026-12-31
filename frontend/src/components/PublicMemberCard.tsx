import { useState, type ReactNode } from "react";
import { useParams } from "react-router-dom";
import { Link2, Trophy, UserRound } from "lucide-react";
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
  return (
    <article className="public-member">
      <div className="member-identity">
        {data.avatarUrl
          ? <PhotoButton className="member-portrait" src={data.avatarUrl} />
          : <span className="member-portrait"><UserRound aria-hidden size={26} /></span>}
        <div>
          <small>Suvakta</small>
          <h2>{data.name || "Member"}</h2>
          <div>{data.department || "Member"}</div>
        </div>
      </div>
      <div className="member-standing">
        <Trophy size={17} aria-hidden />
        {data.rank ? "Rank #" + data.rank : "Unranked"}
        <strong>{data.totalPoints} points</strong>
      </div>
      <dl className="member-results">
        <div><dt>MUNs attended</dt><dd>{data.munsAttended}</dd></div>
        <div><dt>Wins</dt><dd>{data.munsWon}</dd></div>
        {earned.map(key => <div key={key}><dt>{awards[key]}</dt><dd>{data[key]}</dd></div>)}
      </dl>
      {copy === "manual" ? (
        <input aria-label="Public profile link" readOnly value={link} onFocus={event => event.target.select()} />
      ) : (
        <button type="button" className="member-copy" onClick={copyLink} aria-live="polite">
          <Link2 size={17} aria-hidden />{copy === "copied" ? "Link copied" : "Copy profile link"}
        </button>
      )}
    </article>
  );
}
