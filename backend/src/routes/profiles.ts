import { Router } from "express";
import bcrypt from "bcrypt";
import rateLimit from "express-rate-limit";
import { isDeepStrictEqual } from "node:util";
import type { Prisma } from "../../generated/prisma/client";
import { prisma } from "../db";
import { requireAuth } from "../middleware/auth";
import { requireAdmin } from "../middleware/admin";
import { awardFields, awardKeys } from "../lib/standings";
import {
  photoError,
  profileFields,
  registeredMember,
  text,
  today,
  validDate,
  validPhoto,
} from "../lib/club";

const router = Router();
router.use(requireAuth);
router.use("/admin", requireAdmin);

const results = ["munsWon", ...awardKeys] as const;
const counts = [
  "munsAttended",
  "officialDelegations",
  "unofficialDelegations",
  ...results,
] as const;
const strings = [
  "name",
  "course",
  "department",
  "academicDepartment",
  "batch",
  "year",
  "designation",
] as const;
const selection = {
  ...profileFields,
  updatedAt: true,
  academicDepartment: true,
  batch: true,
  designation: true,
  munsAttended: true,
  munsWon: true,
  officialDelegations: true,
  unofficialDelegations: true,
  ...awardFields,
  conferences: {
    orderBy: { position: "asc" },
    select: { conference: true, committee: true, portfolio: true, positionAcquired: true },
  },
} as const;
type Profile = Prisma.UserGetPayload<{ select: typeof selection }>;
type Field =
  | (typeof counts)[number]
  | (typeof strings)[number]
  | "joinedOn"
  | "email"
  | "collegeEmail"
  | "avatarUrl"
  | "conferences";
type Changes = Partial<Record<Field, Prisma.InputJsonValue | null>>;
class Problem extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
function check(
  condition: unknown,
  message: string,
  code = 400,
): asserts condition {
  if (!condition) throw new Problem(code, message);
}
function optional(value: unknown, limit = 100) {
  if (value == null || value === "") return null;
  check(
    text(value, limit),
    "Check the length and content of your text fields.",
  );
  return value.trim();
}
function parse(body: unknown): Changes {
  check(
    body && typeof body === "object" && !Array.isArray(body),
    "Profile details are required.",
  );
  const changes: Changes = {};
  for (const [field, value] of Object.entries(body)) {
    const key = field as Field;
    if ((counts as readonly string[]).includes(key)) {
      check(
        Number.isInteger(value) && value >= 0 && value <= 100000,
        "Counts must be whole numbers from 0 to 100,000.",
      );
      changes[key] = value;
    } else if ((strings as readonly string[]).includes(key)) {
      if (key === "name") check(text(value), "Full name is required.");
      changes[key] = optional(value);
    } else if (key === "email") {
      check(
        text(value, 254) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()),
        "Enter a valid sign-in email.",
      );
      changes.email = value.trim().toLowerCase();
    } else if (key === "collegeEmail") {
      const email = optional(value, 254)?.toLowerCase() ?? null;
      check(
        !email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
        "Enter a valid college email or leave it blank.",
      );
      changes.collegeEmail = email;
    } else if (key === "joinedOn") {
      check(
        value === null || (validDate(value) && value <= today()),
        "Enter a valid joining date.",
      );
      changes.joinedOn = value;
    } else if (key === "avatarUrl") {
      check(validPhoto(value), photoError);
      changes.avatarUrl = value;
    } else if (key === "conferences") {
      check(
        Array.isArray(value) && value.length <= 200,
        "Enter up to 200 conferences.",
      );
      changes.conferences = value.map((row) => {
        check(
          row && text(row.conference, 160),
          "Each entry needs a conference name.",
        );
        return {
          conference: row.conference.trim(),
          committee: optional(row.committee, 160),
          portfolio: optional(row.portfolio, 160),
          positionAcquired: optional(row.positionAcquired, 160),
        };
      });
    } else throw new Problem(400, "Unsupported profile field.");
  }
  return changes;
}
function validateTotals(current: Profile, patch: Changes) {
  const total = Number(patch.munsAttended ?? current.munsAttended);
  check(
    results.every((key) => Number(patch[key] ?? current[key]) <= total),
    "Wins and each award count cannot exceed MUNs attended.",
  );
}
function snapshot(profile: Profile, changes: Changes): Changes {
  const result: Changes = {};
  for (const field of Object.keys(changes) as Field[]) {
    result[field] =
      field === "joinedOn"
        ? (profile.joinedOn?.toISOString().slice(0, 10) ?? null)
        : profile[field];
  }
  return result;
}

async function lockProfile(
  tx: Prisma.TransactionClient,
  id: string,
  memberOnly: boolean,
) {
  await tx.$queryRaw`SELECT id FROM "User" WHERE id=${id} FOR UPDATE`;
  const user = await tx.user.findUnique({
    where: { id, ...(memberOnly ? registeredMember : {}) },
    select: selection,
  });
  check(
    user && (!memberOnly || user.role === "member"),
    "Member not found.",
    404,
  );
  return user;
}
async function apply(
  tx: Prisma.TransactionClient,
  user: Profile,
  changes: Changes,
) {
  validateTotals(user, changes);
  const { conferences, joinedOn, ...fields } = changes;
  const data: Prisma.UserUpdateInput = {
    ...(fields as Pick<
      Prisma.UserUpdateInput,
      | (typeof counts)[number]
      | (typeof strings)[number]
      | "avatarUrl"
      | "email"
      | "collegeEmail"
    >),
    updatedAt: new Date(),
  };
  if (joinedOn !== undefined)
    data.joinedOn = joinedOn ? new Date(String(joinedOn)) : null;
  if (Array.isArray(conferences)) {
    await tx.munConference.deleteMany({ where: { userId: user.id } });
    if (conferences.length)
      await tx.munConference.createMany({
        data: conferences.map((row, position) => ({
          ...row,
          userId: user.id,
          position,
        })),
      });
  }
  await tx.user.update({ where: { id: user.id }, data });
  if (changes.email) {
    // A reset requested under the previous address must not change the password later.
    await tx.passwordReset.updateMany({
      where: { userId: user.id, status: "requested" },
      data: {
        status: "rejected", pendingHash: null, reviewedAt: new Date(),
        reason: "Sign-in email changed. Request a new reset with your current email.",
      },
    });
  }
}
// Keep lists small even when every member has a photograph. Only return
// approved pictures, never pending requests or private profile fields.
router.get("/photos", async (req, res) => {
  const ids = typeof req.query.ids === "string" ? req.query.ids.split(",") : [];
  check(
    ids.length > 0 && ids.length <= 5 && ids.every((id) => text(id)),
    "Choose up to 5 members.",
  );
  const photos = await prisma.user.findMany({
    where: { ...registeredMember, id: { in: ids } },
    select: { id: true, avatarUrl: true },
  });
  res.set("Cache-Control", "private, no-store").json({ photos });
});

// Decision history doesn't need a copy of old or rejected images.
function withoutPhoto(input: Prisma.JsonValue) {
  const fields = { ...(input as Changes) };
  delete fields.avatarUrl;
  return fields;
}

const decisionVisibilityMs = 7 * 24 * 60 * 60 * 1000;
const summary = {
  id: true,
  status: true,
  createdAt: true,
  reviewedAt: true,
  reason: true,
} as const;
router.get(["/me", "/admin/:id"], async (req, res) => {
  const id = req.params.id ? String(req.params.id) : req.user!.userId;
  const profile = await prisma.user.findUnique({
    where: { id, ...(req.params.id ? registeredMember : {}) },
    select: selection,
  });
  check(
    profile && (!req.params.id || profile.role === "member"),
    "Member not found.",
    404,
  );
  const [pending, history] = await Promise.all([
    prisma.profileRequest.findMany({
      where: { userId: id, status: "requested" },
      orderBy: { createdAt: "desc" },
      select: { ...summary, changes: true },
    }),
    prisma.profileRequest.findMany({
      where: {
        userId: id,
        status: { in: ["approved", "rejected"] },
        reviewedAt: { gt: new Date(Date.now() - decisionVisibilityMs) },
      },
      orderBy: { reviewedAt: "desc" },
      take: 10,
      select: summary,
    }),
  ]);
  res
    .set("Cache-Control", "private, no-store")
    .json({ profile, pending, history });
});

// Keep password confirmation separate from profile patches and review history.
const emailChangeLimit = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  keyGenerator: (req) => req.user!.userId,
  skipSuccessfulRequests: true,
  message: { error: "Too many attempts. Try again in 15 minutes." },
});

router.post("/me/email", requireAdmin, emailChangeLimit, async (req, res) => {
  const { email, currentPassword, version } = req.body ?? {};
  const address = parse({ email }).email;
  check(typeof address === "string", "Enter a valid sign-in email.");
  check(typeof currentPassword === "string" && currentPassword.length > 0,
    "Enter your current password.");

  const id = req.user!.userId;
  const account = await prisma.user.findUnique({
    where: { id, role: "admin" },
    select: { email: true, passwordHash: true, updatedAt: true },
  });
  check(account?.passwordHash && await bcrypt.compare(currentPassword, account.passwordHash),
    "Your current password is incorrect.", 403);
  check(address !== account.email.toLowerCase(), "Enter a different sign-in email.");
  const stale = "Your profile changed. Reload before editing.";
  check(account.updatedAt.toISOString() === version, stale, 409);

  // Recheck the account version after bcrypt without holding a database lock.
  const result = await prisma.user.updateMany({
    where: { id, role: "admin", updatedAt: account.updatedAt, sessionVersion: req.user!.sessionVersion ?? 0 },
    data: { email: address },
  });
  check(result.count === 1, stale, 409);
  res.json({ status: "saved" });
});

router.post(["/me", "/admin/:id"], async (req, res) => {
  const actor = req.user!.userId;
  const id = req.params.id ? String(req.params.id) : actor;
  const patch = parse(req.body?.changes);
  const result = await prisma.$transaction(async (tx) => {
    const user = await lockProfile(tx, id, !!req.params.id);
    check(
      user.updatedAt.toISOString() === req.body.version,
      "The record changed. Reload before editing.",
      409,
    );
    const before = snapshot(user, patch);
    for (const field of Object.keys(patch) as Field[]) {
      if (isDeepStrictEqual(before[field], patch[field])) {
        delete patch[field];
        delete before[field];
      }
    }
    check(Object.keys(patch).length, "No changes to save.");
    validateTotals(user, patch);
    if (patch.email) {
      check(user.role === "member", "Only member sign-in emails can be changed.", 403);
      const taken = await tx.user.findUnique({
        where: { email: String(patch.email) },
        select: { id: true },
      });
      check(!taken, "This sign-in email is already in use.", 409);
    }
    if (patch.collegeEmail) {
      const taken = await tx.user.findFirst({
        where: { collegeEmail: String(patch.collegeEmail), id: { not: id } },
        select: { id: true },
      });
      check(!taken, "This college email is already in use.", 409);
    }
    if (req.params.id || user.role === "admin") {
      await apply(tx, user, patch);
      return { status: "saved" };
    }
    // Member photos are self-service. Split them out even for clients that
    // submit a photo alongside other fields. Only the photo can bypass review.
    if ("avatarUrl" in patch) {
      const saved = await tx.user.update({
        where: { id: actor },
        data: { avatarUrl: patch.avatarUrl as string | null },
        select: { updatedAt: true },
      });
      delete patch.avatarUrl;
      delete before.avatarUrl;
      if (!Object.keys(patch).length)
        return { status: "saved", updatedAt: saved.updatedAt };
    }
    return tx.profileRequest.create({
      data: { userId: id, changes: patch, original: before },
      select: summary,
    });
  });
  res.json(result);
});

router.put("/admin/requests/:id", async (req, res) => {
  const { decision, reason } = req.body ?? {};
  check(
    decision === "approved" || decision === "rejected",
    "Choose approve or reject.",
  );
  if (decision === "rejected")
    check(
      text(reason, 1000),
      "Give a reason for rejection (up to 1,000 characters).",
    );
  const reviewerId = req.user!.userId;
  await prisma.$transaction(async (tx) => {
    const request = await tx.profileRequest.findUnique({
      where: { id: req.params.id },
    });
    check(
      request && request.status === "requested",
      "This request is no longer pending.",
      409,
    );
    check(
      request.userId !== reviewerId,
      "You cannot review your own request.",
      403,
    );
    const member = await lockProfile(tx, request.userId, true);
    const decisionResult = await tx.profileRequest.updateMany({
      where: { id: request.id, status: "requested" },
      data: {
        status: decision,
        original: withoutPhoto(request.original),
        changes: withoutPhoto(request.changes),
        reviewerId,
        reviewedAt: new Date(),
        reason: decision === "rejected" ? reason.trim() : null,
      },
    });
    check(
      decisionResult.count === 1,
      "This request has already been reviewed.",
      409,
    );
    if (decision === "approved") {
      const changes = parse(request.changes);
      // Older pending requests predate the optional position field.
      const original = request.original as Prisma.JsonObject;
      if (Array.isArray(original.conferences)) {
        original.conferences = original.conferences.map((entry) => ({
          positionAcquired: null,
          ...(entry as Prisma.JsonObject),
        }));
      }
      check(
        isDeepStrictEqual(snapshot(member, changes), original),
        "A requested field has changed since submission. Reject this request and ask for an updated one.",
        409,
      );
      await apply(tx, member, changes);
    }
  });
  res.json({ status: decision });
});

router.use(
  (
    err: any,
    _req: import("express").Request,
    res: import("express").Response,
    next: import("express").NextFunction,
  ) => {
    if (err instanceof Problem)
      return void res.status(err.status).json({ error: err.message });
    if (err.code === "P2002")
      return void res.status(409).json({
        error: "That email is already in use. Choose another address.",
      });
    next(err);
  },
);
export default router;
