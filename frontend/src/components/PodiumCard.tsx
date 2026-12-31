import { useId, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useLenis } from "lenis/react";
import { ArrowUpRight, Trophy, X } from "lucide-react";
import { PublicMemberButton } from "./PublicMemberCard";
import type { Standing } from "./Portal";
import { PhotoButton } from "./ProfilePhoto";
import ReflectiveCard from "./ui/ReflectiveCard";
import "./podium-card.css";

const finishes = {
  1: { label: "Gold", tint: "#ffda80" },
  2: { label: "Silver", tint: "#e3efff" },
  3: { label: "Bronze", tint: "#f7b384" },
} as const;

type PodiumCardProps = {
  member: Standing & { rank: 1 | 2 | 3 };
  photo?: string | null;
  onClose: () => void;
};

export default function PodiumCard({ member, photo, onClose }: PodiumCardProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const lenis = useLenis();
  const finish = finishes[member.rank];
  const name = member.name || "Member";

  useLayoutEffect(() => {
    const node = dialog.current!;
    const resume = lenis && !lenis.isStopped;
    if (resume) lenis.stop();
    node.showModal();
    return () => {
      node.close();
      if (resume) lenis.start();
    };
  }, [lenis]);

  return createPortal(
    <dialog
      ref={dialog}
      className="podium-dialog"
      data-lenis-prevent=""
      data-finish={finish.label}
      aria-labelledby={heading}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="podium-stage">
        <ReflectiveCard
          className="podium-card"
          theme="light"
          tint={finish.tint}
          width="100%"
          height="auto"
          radius={26}
          tiltStrength={8}
          roughness={0.35}
          shine={0.88}
          glare={0.38}
          webcam={false}
        >
          <div className="podium-content">
            <div className="podium-masthead">
              <Trophy aria-hidden size={18} strokeWidth={1.8} />
              Suvakta
              <button type="button" onClick={onClose} aria-label="Close member card">
                <X aria-hidden size={20} />
              </button>
            </div>

            <div className="podium-portrait">
              {photo ? (
                <PhotoButton src={photo} className="podium-photo" />
              ) : (
                <span className="podium-photo" aria-hidden="true">
                  {name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase()}
                </span>
              )}
            </div>

            <div className="podium-identity">
              <div className="podium-place">
                {finish.label} · Rank {member.rank}
              </div>
              <h2 id={heading}>{name}</h2>
            </div>

            <dl className="podium-numbers">
              <div><dt>MUNs attended</dt><dd>{member.munsAttended}</dd></div>
              <div><dt>Wins</dt><dd>{member.munsWon}</dd></div>
              <div><dt>Total score</dt><dd>{member.totalPoints}</dd></div>
            </dl>
            <PublicMemberButton id={member.id} className="podium-profile">
              View public profile <ArrowUpRight size={16} aria-hidden />
            </PublicMemberButton>
          </div>
        </ReflectiveCard>
      </div>
    </dialog>,
    document.body,
  );
}
