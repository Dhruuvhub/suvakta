import { Router } from "express";
import type { Request, Response } from "express";
import { prisma } from "../db";
import { registeredMember } from "../lib/club";
import { rankings } from "./leaderboard";

const router = Router();

router.get("/members/:id", async (req, res) => {
  res.set("Cache-Control", "no-store");
  const member = await prisma.user.findFirst({
    where: { ...registeredMember, id: req.params.id },
    select: {
      name: true, department: true, avatarUrl: true,
      bestDelegate: true, highCommendation: true,
      specialMention: true, honourableMention: true,
    },
  });
  const standing = member && (await rankings()).find(row => row.id === req.params.id);
  if (!member || !standing) {
    return void res.status(404).json({ error: "This member profile is unavailable." });
  }
  const { rank, totalPoints, munsAttended, munsWon } = standing;
  res.json({ ...member, rank, totalPoints, munsAttended, munsWon });
});

router.get("/homepage-message", async (_req, res) => {
  const saved = await prisma.homepageMessage.findUnique({
    where: { id: 1 },
    select: { message: true },
  });
  res.set("Cache-Control", "no-store").json({ message: saved?.message ?? null });
});

// ---------- GET /api/public/team ----------
// Returns team members ordered by displayOrder. No auth required.

router.get("/team", async (_req: Request, res: Response) => {
  try {
    const team = await prisma.teamMember.findMany({
      orderBy: { displayOrder: "asc" },
    });

    res.json({ team });
  } catch (err) {
    console.error("Team fetch error:", err);
    res.status(500).json({ error: "Internal server error." });
  }
});

export default router;
