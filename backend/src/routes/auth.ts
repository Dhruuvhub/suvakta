import { Router } from "express";
import type { Request, Response } from "express";
import bcrypt from "bcrypt";
import rateLimit from "express-rate-limit";
import { prisma } from "../db";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "../lib/tokens";
import { requireAuth } from "../middleware/auth";
import { requireAdmin } from "../middleware/admin";
import { canSignIn, photoError, profileFields, text, today, validDate, validPhoto } from "../lib/club";

const router = Router();

const SALT_ROUNDS = 12;
const REFRESH_COOKIE = "suvakta_refresh";
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days

// ---------- helpers ----------

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function setRefreshCookie(res: Response, token: string) {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  });
}

// ---------- POST /api/auth/signup ----------

router.post("/signup", async (req: Request, res: Response) => {
  try {
    const { name, email, password, confirmPassword, department, year, collegeEmail, course, joinedOn, avatarUrl, academicDepartment,batch } = req.body ?? {};

    // Validation
    if (!text(name)) {
      res.status(400).json({ error: "Student name is required." });
      return;
    }
    if (!text(email, 254) || !isValidEmail(email)) {
      res.status(400).json({ error: "A valid email address is required." });
      return;
    }
    if (collegeEmail != null && collegeEmail !== "" && (!text(collegeEmail,254) || !isValidEmail(collegeEmail))) {
      res.status(400).json({ error: "Enter a valid college email or leave it blank." });
      return;
    }
    if (!text(course) || !text(department) || !text(year, 32) || !validDate(joinedOn) || joinedOn > today()) {
      res.status(400).json({ error: "Enter your course, position, year and a valid joining date." });
      return;
    }
    if ((academicDepartment && !text(academicDepartment)) || (batch && !text(batch))) return void res.status(400).json({error:"Check academic department and batch."});
    if (!validPhoto(avatarUrl)) {
      res.status(400).json({ error: photoError });
      return;
    }
    if (!password || typeof password !== "string" || password.length < 8) {
      res.status(400).json({ error: "Password must be at least 8 characters." });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: "Passwords do not match." });
      return;
    }

    // Check uniqueness
    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (existing) {
      res.status(409).json({ error: "An account with this email already exists." });
      return;
    }

    if (collegeEmail) {
      const existingCollege = await prisma.user.findUnique({ where: { collegeEmail: collegeEmail.toLowerCase().trim() } });
      if (existingCollege) {
        res.status(409).json({ error: "An account with this college email already exists." });
        return;
      }
    }

    // Reserve both email addresses without granting a session or membership.
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    await prisma.user.create({
      data: {
        email: email.toLowerCase().trim(),
        name: name.trim(),
        passwordHash,
        role: "applicant",
        department: department.trim(),
        year: year.trim(),
        course: course.trim(),
        academicDepartment:academicDepartment?academicDepartment.trim():null, batch:batch?batch.trim():null,
        joinedOn: new Date(joinedOn),
        avatarUrl: avatarUrl ?? null,
        collegeEmail: collegeEmail?.toLowerCase().trim() || null,
      },
      select: { id: true },
    });

    res.status(202).json({ status: "pending" });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ error: "Internal server error." });
  }
});

// ---------- POST /api/auth/signin ----------

router.post("/signin", async (req: Request, res: Response) => {
  try {
    const { email, password, adminOnly } = req.body ?? {};

    if (!text(email,254) || !isValidEmail(email)) {
      res.status(400).json({ error: "A valid email address is required." });
      return;
    }
    if (!password || typeof password !== "string") {
      res.status(400).json({ error: "Password is required." });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      select: { ...profileFields, passwordHash:true, sessionVersion: true },
    });

    if (!user || !user.passwordHash) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }

    const { passwordHash, sessionVersion, ...profile } = user;
    const valid = await bcrypt.compare(password, passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }

    if (!canSignIn(user.role)) {
      res.status(403).json({ error: "Your account is awaiting admin approval. Please sign in after approval." });
      return;
    }
    if (adminOnly && user.role !== "admin") {
      res.status(403).json({error:"This account does not have admin access."});
      return;
    }
    const payload = { userId: user.id, email: user.email, sessionVersion };
    setRefreshCookie(res, generateRefreshToken(payload));
    res.json({accessToken: generateAccessToken(payload), user: profile});
  } catch (err) {
    console.error("Signin error:", err);
    res.status(500).json({ error: "Internal server error." });
  }
});

const passwordChangeLimit = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  keyGenerator: (req) => req.user!.userId,
  skipSuccessfulRequests: true,
  message: { error: "Too many attempts. Try again in 15 minutes." },
});

router.post("/change-password", requireAuth, requireAdmin, passwordChangeLimit, async (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body ?? {};
  if (typeof currentPassword !== "string" || !currentPassword)
    return void res.status(400).json({ error: "Enter your current password." });
  if (typeof newPassword !== "string" || !newPassword.trim() ||
      newPassword.length < 8 || Buffer.byteLength(newPassword) > 72)
    return void res.status(400).json({ error: "Use at least 8 characters and at most 72 bytes." });
  if (newPassword !== confirmPassword)
    return void res.status(400).json({ error: "The new passwords do not match." });

  const id = req.user!.userId;
  const sessionVersion = req.user!.sessionVersion ?? 0;
  const account = await prisma.user.findUnique({
    where: { id, role: "admin", sessionVersion },
    select: { email: true, passwordHash: true, updatedAt: true },
  });
  if (!account?.passwordHash || !(await bcrypt.compare(currentPassword, account.passwordHash)))
    return void res.status(403).json({ error: "Your current password is incorrect." });
  if (await bcrypt.compare(newPassword, account.passwordHash))
    return void res.status(400).json({ error: "Choose a different password." });

  // Replace the hash and invalidate prior sessions in the same conditional write.
  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  const saved = await prisma.user.updateMany({
    where: { id, role: "admin", sessionVersion, updatedAt: account.updatedAt },
    data: { passwordHash, sessionVersion: { increment: 1 } },
  });
  if (saved.count !== 1)
    return void res.status(409).json({ error: "Your account changed. Reload and try again." });

  const payload = { userId: id, email: account.email, sessionVersion: sessionVersion + 1 };
  setRefreshCookie(res, generateRefreshToken(payload));
  res.set("Cache-Control", "no-store").json({ accessToken: generateAccessToken(payload) });
});

// ---------- POST /api/auth/refresh ----------

router.post("/refresh", async (req: Request, res: Response) => {
  try {
    const token = req.cookies?.[REFRESH_COOKIE];

    if (!token) {
      res.status(401).json({ error: "No refresh token." });
      return;
    }

    const payload = verifyRefreshToken(token);

    // Verify user still exists
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, sessionVersion: true, role: true },
    });
    if (!user || !canSignIn(user.role) || user.sessionVersion !== (payload.sessionVersion ?? 0)) {
      res.clearCookie(REFRESH_COOKIE, { path: "/" });
      res.status(401).json({ error: "Session ended. Please sign in again." });
      return;
    }

    const newPayload = { userId: user.id, email: user.email, sessionVersion: user.sessionVersion };
    const accessToken = generateAccessToken(newPayload);
    const refreshToken = generateRefreshToken(newPayload);

    setRefreshCookie(res, refreshToken);

    res.json({ accessToken });
  } catch {
    res.status(401).json({ error: "Invalid or expired refresh token." });
  }
});

// ---------- POST /api/auth/signout ----------

router.post("/signout", (_req: Request, res: Response) => {
  res.clearCookie(REFRESH_COOKIE, { path: "/" });
  res.json({ message: "Signed out." });
});

// ---------- GET /api/auth/me ----------

router.get("/me", requireAuth, async (req: Request, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: profileFields,
    });

    if (!user) {
      res.status(404).json({ error: "User not found." });
      return;
    }

    res.json({ user });
  } catch (err) {
    console.error("Me error:", err);
    res.status(500).json({ error: "Internal server error." });
  }
});

// Older clients must not bypass the profile review flow.
router.put("/profile",requireAuth,(_req,res)=>{
 res.status(403).json({error:"Submit changes through My profile for admin review."});
});

// ---------- POST /api/auth/create-member ----------
// Admin-only: create a new member or admin account

router.post("/create-member", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const { email, password, name, role, department, year, collegeEmail } = req.body;

    if (!email || !password || !name) {
      res.status(400).json({ error: "Email, password, and name are required." });
      return;
    }

    if (password.length < 8) {
      res.status(400).json({ error: "Password must be at least 8 characters." });
      return;
    }

    // Check uniqueness
    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (existing) {
      res.status(409).json({ error: "An account with this email already exists." });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase().trim(),
        name: name.trim(),
        passwordHash,
        role: role === "admin" ? "admin" : "applicant",
        ...(department && { department: department.trim() }),
        ...(year && { year: year.trim() }),
        ...(collegeEmail && { collegeEmail: collegeEmail.toLowerCase().trim() }),
      },
      select: {
        id: true, email: true, name: true, role: true,
        department: true, year: true, collegeEmail: true,
        createdAt: true,
      },
    });

    if (user.role === "applicant") {
      res.status(202).json({ status: "pending", user });
      return;
    }
    res.status(201).json({ message: "User created successfully.", user });
  } catch (err) {
    console.error("Create member error:", err);
    res.status(500).json({ error: "Internal server error." });
  }
});

export default router;
