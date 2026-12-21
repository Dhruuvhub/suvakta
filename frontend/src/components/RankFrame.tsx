import { createContext, useContext, useId, type ReactNode } from "react";
import "./rank-frame.css";

export const MemberRanks = createContext<ReadonlyMap<string, number>>(new Map());

const metals = {
  1: ["Gold", "#a45b06", "#ffcc36", "#fff8ac"],
  2: ["Silver", "#425569", "#b9cedd", "#ffffff"],
  3: ["Bronze", "#77381c", "#ed944c", "#ffe1ab"],
} as const;

function Star({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path className="rank-spark" d="M0 -10 Q1 -1 9 0 Q1 1 0 10 Q-1 1 -9 0 Q-1 -1 0 -10Z" />
    </g>
  );
}

function Laurel({ paint }: { paint: string }) {
  return (
    <g className="rank-laurel">
      {[false, true].map((mirror) => (
        <g key={String(mirror)} transform={mirror ? "translate(100 0) scale(-1 1)" : undefined}>
          <path d="M55 105 C13 103 -21 63 7 17" fill="none" strokeWidth="4" />
          {[0, 1, 2, 3, 4, 5, 6].map(i => (
            <g key={i} transform={`rotate(${-78 + i * 18} 50 50)`} fill={paint}>
              <path d="M-3 51 Q-15 48 -14 34 Q-1 40 -3 51Z" />
              <path d="M-3 51 Q-5 38 6 32 Q8 45 -3 51Z" />
            </g>
          ))}
        </g>
      ))}
      <path fill={paint} d="M40 97 Q50 99 60 97 L50 111Z" />
    </g>
  );
}

function Insignia({ rank }: { rank: 1 | 2 | 3 }) {
  const id = useId();
  const paint = `url(#${id})`;
  const [name, dark, mid, light] = metals[rank];
  return (
    <svg className="rank-art" viewBox="0 0 100 100" role="img"
      aria-label={`${name} frame, leaderboard rank ${rank}`}
      stroke={dark} strokeWidth="2" strokeLinejoin="round" fill={paint}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0.9" y2="1">
          <stop stopColor={mid} />
          <stop offset=".29" stopColor={light} />
          <stop offset=".55" stopColor={mid} />
          <stop offset=".8" stopColor={light} />
          <stop offset="1" stopColor={mid} />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="50" fill="none" strokeWidth="10" />
      <circle cx="50" cy="50" r="50" fill="none" stroke={paint} strokeWidth="6.5" />
      {rank === 1 && (
        <>
          <g className="rank-crown" strokeWidth="2.6">
            <path d="M29 6 L23 -16 L39 -6 L50 -23 L61 -6 L77 -16 L71 6Z" />
            <rect x="28" y="3" width="44" height="7" rx="3" />
            <circle cx="23" cy="-16" r="3.6" />
            <circle cx="50" cy="-23" r="3.6" />
            <circle cx="77" cy="-16" r="3.6" />
            <path d="M50 -11 L55 -5 L50 1 L45 -5Z" strokeWidth="1.6" fill="#138080" />
          </g>
          <Star x={6} y={18} size={1.2} />
          <Star x={99} y={32} size={1.05} />
          <Star x={18} y={90} size={0.85} />
        </>
      )}
      {rank === 2 && <Laurel paint={paint} />}
      {rank === 3 && (
        <>
          <Star x={12} y={15} size={1.05} />
          <Star x={98} y={34} size={0.9} />
          <g className="rank-medal">
            <path d="M65 88 L59 111 L70 107 L76 115 L82 93 L95 112 L100 103 L111 105 L97 81Z" fill="#b34c2d" />
            <circle cx="83" cy="84" r="22" strokeWidth="3" />
            <circle cx="83" cy="84" r="16.5" fill={mid} />
            <path d="M83 71 L87 79 L96 80 L89 87 L91 96 L83 91 L75 96 L77 87 L70 80 L79 79Z" fill={light} />
          </g>
        </>
      )}
    </svg>
  );
}

type FrameProps = {
  memberId?: string;
  rank?: number | null;
  community?: boolean;
  children: ReactNode;
};

export function RankFrame({ memberId, rank, community, children }: FrameProps) {
  const ranks = useContext(MemberRanks);
  const place = rank === undefined && memberId ? ranks.get(memberId) : rank;
  const podium = place === 1 || place === 2 || place === 3;
  return (
    <span className={community ? "rank-frame rank-community" : "rank-frame"}
      data-rank={podium ? place : undefined}>
      {children}
      {podium && <Insignia rank={place} />}
    </span>
  );
}
