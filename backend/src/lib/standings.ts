export const scoring = {
  bestDelegate: 10,
  executiveBoard: 8,
  highCommendation: 5,
  specialMention: 3,
  honourableMention: 2,
  verbalMention: 1,
} as const;

type MunTotals = Record<keyof typeof scoring, number>;
export const awardKeys = Object.keys(scoring) as (keyof MunTotals)[];
export const awardFields = {
  bestDelegate: true,
  executiveBoard: true,
  highCommendation: true,
  specialMention: true,
  honourableMention: true,
  verbalMention: true,
} satisfies Record<keyof MunTotals, true>;

export function rankMembers<T extends MunTotals>(members: readonly T[]) {
  const sorted = members
    .map((member) => ({
      ...member,
      totalPoints: awardKeys.reduce((sum, key) => sum + member[key] * scoring[key], 0),
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints);

  let rank = 0;
  return sorted.map((member, i) => {
    if (sorted[i - 1]?.totalPoints !== member.totalPoints) rank = i + 1;
    return { ...member, rank: member.totalPoints > 0 ? rank : null };
  });
}
