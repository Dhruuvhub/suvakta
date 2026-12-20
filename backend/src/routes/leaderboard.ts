import { Router } from "express";
import { prisma } from "../db";
import { requireAuth } from "../middleware/auth";
import { registeredMember } from "../lib/club";

const router = Router();
export async function rankings() {
  const [members, past, events] = await Promise.all([
    prisma.user.findMany({
      where: registeredMember,
      select: { id: true, name: true, department: true, year: true, updatedAt: true },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    }),
    prisma.delegation.groupBy({
      by: ["userId"],
      where: { status: "approved" },
      _sum: { points: true },
      _count: true,
    }),
    prisma.attendance.groupBy({
      by: ["userId"],
      where: { attended: true },
      _sum: { points: true },
      _count: true,
    }),
  ]);
  const stats = new Map<
    string,
    { totalPoints: number; totalDelegations: number }
  >();
  for (const row of [...past, ...events]) {
    const total = stats.get(row.userId) ?? {
      totalPoints: 0,
      totalDelegations: 0,
    };
    total.totalPoints += row._sum.points ?? 0;
    total.totalDelegations += row._count;
    stats.set(row.userId, total);
  }
  const sorted = members
    .map((member) => ({
      ...member,
      ...(stats.get(member.id) ?? { totalPoints: 0, totalDelegations: 0 }),
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints);
  let rank = 0;
  return sorted.map((member, i) => {
    if (sorted[i - 1]?.totalPoints !== member.totalPoints) rank = i + 1;
    return { ...member, rank: member.totalPoints > 0 ? rank : null };
  });
}
router.get("/", requireAuth, async (_req, res) => {
  res.json({ leaderboard: await rankings() });
});
export default router;
