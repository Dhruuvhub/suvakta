import { Router, raw } from "express";
import rateLimit from "express-rate-limit";
import { prisma } from "../db";
import { requireAuth } from "../middleware/auth";
import { requireAdmin } from "../middleware/admin";
import { text } from "../lib/club";
import { isReadablePdf, renderResourcePage } from "../lib/resourcePdf";

const router = Router();
const maxBytes = 4_000_000;
const categories = [
  "MUN basics",
  "Research",
  "Rules of procedure",
  "Position papers",
  "Committee guides",
  "GSL",
  "Sample Articles (IP)",
  "Other",
];
const metadata = {
  id: true,
  title: true,
  category: true,
  size: true,
  createdAt: true,
  uploader: { select: { name: true } },
} as const;

router.use(requireAuth, (req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  if (!["admin", "member"].includes(req.user!.role)) {
    res.status(403).json({ error: "A club account is required." });
    return;
  }
  next();
});

// Never include file bytes, email addresses or moderation notes in the library.
router.get("/", async (req, res) => {
  const { userId, role } = req.user!;
  const [library, mine, pending] = await Promise.all([
    prisma.resource.findMany({
      where: { status: "approved" },
      select: metadata,
      orderBy: { reviewedAt: "desc" },
    }),
    prisma.resource.findMany({
      where: { uploaderId: userId },
      select: { ...metadata, status: true, reason: true },
      orderBy: { createdAt: "desc" },
    }),
    role === "admin"
      ? prisma.resource.findMany({
          where: { status: "pending" },
          select: metadata,
          orderBy: { createdAt: "asc" },
        })
      : [],
  ]);
  res.json({ library, mine, pending, categories, maxBytes });
});

const uploadLimit = rateLimit({
  windowMs: 15 * 60_000,
  max: 12,
  keyGenerator: (req) => req.user!.userId,
  message: { error: "Upload limit reached. Please try again in 15 minutes." },
});

// Transfer the PDF as bytes so base64 overhead doesn't reduce the file allowance.
router.post(
  "/",
  uploadLimit,
  raw({ type: "application/pdf", limit: maxBytes, inflate: false }),
  async (req, res) => {
    const pdf = req.body;
    if (
      !req.is("application/pdf") ||
      !Buffer.isBuffer(pdf) ||
      !/^%PDF-\d\.\d/.test(pdf.toString("latin1", 0, 8)) ||
      !/startxref\s+\d+\s+%%EOF\s*$/.test(pdf.toString("latin1", Math.max(0, pdf.length - 1024)))
    ) {
      res.status(400).json({ error: "Choose a complete PDF file." });
      return;
    }
    let title: string;
    try {
      title = decodeURIComponent(req.get("X-Resource-Title") || "").trim();
    } catch {
      title = "";
    }
    const category = req.get("X-Resource-Category") ?? "";
    if (!text(title, 120) || /[\x00-\x1f\x7f]/.test(title) || !categories.includes(category)) {
      res.status(400).json({ error: "Enter a title and select a category." });
      return;
    }
    if (!(await isReadablePdf(pdf))) {
      res.status(400).json({ error: "Choose a readable PDF without password protection." });
      return;
    }
    const resource = await prisma.resource.create({
      data: {
        title,
        category,
        pdf: new Uint8Array(pdf),
        size: pdf.length,
        uploaderId: req.user!.userId,
      },
      select: { id: true, status: true },
    });
    res.status(201).json(resource);
  },
);

const pageLimit = rateLimit({
  windowMs: 60_000,
  max: 60,
  keyGenerator: (req) => req.user!.userId,
  message: { error: "Too many page requests. Try again in a minute." },
});

router.get<{ id: string; page: string }>("/:id/pages/:page", pageLimit, async (req, res) => {
  if (!/^[1-9]\d{0,7}$/.test(req.params.page)) {
    res.status(404).json({ error: "Page not found." });
    return;
  }
  const { userId, role } = req.user!;
  const file = await prisma.resource.findFirst({
    where: {
      id: req.params.id,
      OR: [
        { status: "approved" },
        { uploaderId: userId },
        ...(role === "admin" ? [{ status: "pending" }] : []),
      ],
    },
    select: { pdf: true },
  });
  if (!file) {
    res.status(404).json({ error: "PDF not found." });
    return;
  }
  try {
    const page = await renderResourcePage(file.pdf, Number(req.params.page), userId);
    if (!page) {
      res.status(404).json({ error: "Page not found." });
      return;
    }
    res.set("X-Page-Count", String(page.count)).type("image/webp").send(page.image);
  } catch {
    res.status(422).json({ error: "This page could not be displayed." });
  }
});

router.put<{ id: string }>("/:id/review", requireAdmin, async (req, res) => {
  const status = req.body?.status;
  const reason = req.body?.reason;
  if (status !== "approved" && status !== "rejected") {
    res.status(400).json({ error: "Choose approve or reject." });
    return;
  }
  if (status === "rejected" && !text(reason, 500)) {
    res.status(400).json({ error: "Give the uploader a reason for rejection." });
    return;
  }
  // Two reviewers cannot overwrite each other's decisions.
  const result = await prisma.resource.updateMany({
    where: { id: req.params.id, status: "pending" },
    data: {
      status,
      reason: status === "rejected" ? reason.trim() : null,
      reviewerId: req.user!.userId,
      reviewedAt: new Date(),
    },
  });
  if (!result.count) {
    res.status(409).json({ error: "This PDF is no longer waiting for review." });
    return;
  }
  res.json({ status });
});

export default router;
