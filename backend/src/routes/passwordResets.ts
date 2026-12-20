import { Router } from "express";
import rateLimit from "express-rate-limit";
import bcrypt from "bcrypt";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "../db";
import { text } from "../lib/club";
import { requireAuth } from "../middleware/auth";
import { requireAdmin } from "../middleware/admin";

const router = Router();
const day = 24 * 60 * 60 * 1000;
const digest = (code: string) =>
  createHash("sha256").update(code).digest("hex");
function normalize(value: unknown) {
  return typeof value === "string"
    ? value.replace(/[\s-]/g, "").toUpperCase()
    : "";
}
function limit(max: number) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many attempts. Try again later." },
  });
}
router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

router.post("/", limit(6), async (req, res) => {
  const { email, password, confirmPassword } = req.body ?? {};
  if (!text(email, 254) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
    return void res.status(400).json({ error: "Enter your sign-in email." });
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password) > 72 ||
    !password.trim()
  )
    return void res
      .status(400)
      .json({ error: "Use at least 8 characters and at most 72 bytes." });
  if (password !== confirmPassword)
    return void res.status(400).json({ error: "Passwords do not match." });

  // Always do the expensive work and return the same receipt shape, including for
  // unknown addresses and administrators. A public request never replaces another.
  const pendingHash = await bcrypt.hash(password, 12);
  const code = randomBytes(8).toString("hex").toUpperCase();
  const expiresAt = new Date(Date.now() + day);
  const address = email.trim().toLowerCase();
  await prisma.passwordReset.deleteMany({
    where: { expiresAt: { lte: new Date() } },
  });
  await prisma.$transaction(async (tx) => {
    const [member] = await tx.$queryRaw<
      { id: string }[]
    >`SELECT id FROM "User" WHERE email=${address} AND role='member' AND "passwordHash" IS NOT NULL FOR UPDATE`;
    if (!member) return;
    const count = await tx.passwordReset.count({
      where: {
        userId: member.id,
        status: "requested",
        expiresAt: { gt: new Date() },
      },
    });
    if (count >= 3) return;
    await tx.passwordReset.create({
      data: {
        userId: member.id,
        codeHash: digest(code),
        reference: code.slice(0, 4),
        pendingHash,
        expiresAt,
      },
      select: { id: true },
    });
  });
  res.status(202).json({ code: code.match(/.{4}/g)!.join("-"), expiresAt });
});

router.post("/status", limit(60), async (req, res) => {
  const code = normalize(req.body?.code);
  if (!/^[0-9A-F]{16}$/.test(code))
    return void res.status(400).json({ error: "Enter the full request code." });
  const item = await prisma.passwordReset.findUnique({
    where: { codeHash: digest(code), expiresAt: { gt: new Date() } },
    select: { status: true, reason: true },
  });
  // Never confirm a public email lookup. Only a completed review reveals a decision.
  res.json(item ?? { status: "requested", reason: null });
});

router.put("/:id", requireAuth, requireAdmin, limit(60), async (req, res) => {
  const { decision, reason, verified } = req.body ?? {};
  if (decision !== "approved" && decision !== "rejected")
    return void res.status(400).json({ error: "Choose approve or reject." });
  if (decision === "rejected" && !text(reason, 500))
    return void res
      .status(400)
      .json({ error: "Give a reason for rejection (up to 500 characters)." });
  const code = normalize(req.body?.code);
  if (
    decision === "approved" &&
    (verified !== true || !/^[A-F0-9]{16}$/.test(code))
  )
    return void res
      .status(400)
      .json({ error: "Verify the member's identity and enter the full code." });

  const id = String(req.params.id);
  const reviewerId = req.user!.userId;
  const outcome = await prisma.$transaction(async (tx) => {
    const item = await tx.passwordReset.findUnique({
      where: { id },
      select: { userId: true },
    });
    if (!item || item.userId === reviewerId) return "stale";
    const userId = item.userId;
    // Lock the account first so two different requests cannot both be approved.
    const [member] = await tx.$queryRaw<
      { id: string }[]
    >`SELECT id FROM "User" WHERE id=${userId} AND role='member' FOR UPDATE`;
    if (!member) return "stale";
    const now = new Date();
    const active = { id, userId, status: "requested", expiresAt: { gt: now } };
    const pending = await tx.passwordReset.findFirst({
      where: active,
      select: { pendingHash: true, codeHash: true },
    });
    if (!pending?.pendingHash) return "stale";
    if (decision === "approved" && digest(code) !== pending.codeHash)
      return "invalid";
    const changed = await tx.passwordReset.updateMany({
      where: active,
      data: {
        status: decision,
        pendingHash: null,
        reviewedAt: now,
        reviewerId,
        reason: decision === "rejected" ? reason.trim() : null,
      },
    });
    if (!changed.count) return "stale";
    if (decision === "approved") {
      await tx.user.update({
        where: { id: userId, role: "member" },
        data: {
          passwordHash: pending.pendingHash,
          sessionVersion: { increment: 1 },
        },
        select: { id: true },
      });
      await tx.passwordReset.updateMany({
        where: { userId, status: "requested" },
        data: {
          pendingHash: null,
          status: "rejected",
          reason: "Another password reset was approved.",
          reviewedAt: now,
          reviewerId,
        },
      });
    }
    return decision;
  });
  if (outcome === "invalid")
    return void res
      .status(400)
      .json({ error: "The code doesn't match this request." });
  if (outcome === "stale")
    return void res
      .status(409)
      .json({
        error: "Request expired or already reviewed. Refresh the list.",
      });
  res.json({ status: outcome });
});
export default router;
