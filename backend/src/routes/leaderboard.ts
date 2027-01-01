import { Router } from "express";
import { prisma } from "../db";
import { requireAuth } from "../middleware/auth";
import { registeredMember } from "../lib/club";
import { awardFields, rankMembers, scoring } from "../lib/standings";

const router = Router();
export async function rankings() {
  // Only approved career totals count. Club records can describe the same MUN.
  const members = await prisma.user.findMany({
    where: registeredMember,
    select: {
      id: true,
      name: true,
      department: true,
      year: true,
      updatedAt: true,
      munsAttended: true,
      munsWon: true,
      ...awardFields,
    },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
  return rankMembers(members);
}
router.get("/", requireAuth, async (_req, res) => {
  res.set("Cache-Control", "private, no-store").json({
    leaderboard: await rankings(),
    scoring,
  });
});
router.get("/podium", requireAuth, async (_req, res) => {
  const board = await rankings();
  const podium = board
    .filter(({ rank }) => rank !== null && rank <= 3)
    .map(({ id, rank }) => ({ id, rank }));
  res.set("Cache-Control", "private, no-store").json({ podium });
});
export default router;
