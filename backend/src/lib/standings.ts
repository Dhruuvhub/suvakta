export const scoring = { attendance: 10, winBonus: 20 } as const;

type MunTotals = { munsAttended: number; munsWon: number };

export function rankMembers<T extends MunTotals>(members: readonly T[]) {
  // Wins are included in attendance, so only the bonus is added for a win.
  const sorted = members
    .map((member) => ({
      ...member,
      totalPoints:
        member.munsAttended * scoring.attendance +
        member.munsWon * scoring.winBonus,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints);

  let rank = 0;
  return sorted.map((member, i) => {
    if (sorted[i - 1]?.totalPoints !== member.totalPoints) rank = i + 1;
    return { ...member, rank: member.totalPoints > 0 ? rank : null };
  });
}
