import { Router } from "express";
import { prisma } from "../db";
import { requireAuth } from "../middleware/auth";
import { requireAdmin } from "../middleware/admin";
import { registeredMember, text, today, validDate } from "../lib/club";
import { rankings } from "./leaderboard";

const router = Router();
router.use(requireAuth);

router.get("/community", async (_req, res) => {
  const members = await prisma.user.findMany({
    where: registeredMember,
    orderBy: [{ name: "asc" }, { id: "asc" }],
    take: 6,
    select: { id: true, name: true, updatedAt: true },
  });
  res.set("Cache-Control", "private, no-store").json({ members });
});

router.get("/dashboard", async (req, res) => {
  const userId = req.user!.userId;
  const [events, legacy, board] = await Promise.all([
    prisma.clubEvent.findMany({
      orderBy: { date: "asc" },
      include: {
        attendance: {
          where: { userId },
          select: {
            attended: true,
            points: true,
            award: true,
            placement: true,
          },
        },
      },
    }),
    prisma.delegation.findMany({
      where: { userId, status: "approved" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        munName: true,
        hostCollege: true,
        points: true,
        awardsWon: true,
      },
    }),
    rankings(),
  ]);
  res.json({
    today: today(),
    standing: board.find((m) => m.id === userId) ?? null,
    events: events.map(({ attendance, ...event }) => ({
      ...event,
      result: attendance[0] ?? null,
    })),
    legacy,
  });
});

router.use("/admin", requireAdmin);
router.put("/admin/homepage-message", async (req, res) => {
  const value = req.body?.message;
  if (!text(value, 60) || /[\x00-\x1f\x7f\u2028\u2029]/.test(value)) {
    res.status(400).json({ error: "Enter a single line of up to 60 characters." });
    return;
  }
  const message = value.trim();
  const saved = await prisma.homepageMessage.upsert({
    where: { id: 1 },
    create: { id: 1, message },
    update: { message },
    select: { message: true },
  });
  res.json(saved);
});

router.get("/admin", async (_req, res) => {
  const [members, events, applicants] = await Promise.all([
    prisma.user.findMany({
      where: registeredMember,
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        updatedAt: true,
        profileRequests: {
          where: { status: "requested" },
          orderBy: { createdAt: "desc" },
          select: { id: true, createdAt: true },
        },
        passwordResets: {
          where: { status: "requested", expiresAt: { gt: new Date() } },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            reference: true,
            createdAt: true,
            expiresAt: true,
          },
        },
        department: true,
        year: true,
      },
    }),
    prisma.clubEvent.findMany({
      orderBy: { date: "desc" },
      include: { attendance: true },
    }),
    prisma.user.findMany({
      where: { role: "applicant" },
      orderBy: { createdAt: "asc" },
      select: {
        id: true, name: true, email: true, collegeEmail: true,
        course: true, year: true, department: true, academicDepartment: true,
        batch: true, joinedOn: true, createdAt: true,
      },
    }),
  ]);
  res
    .set("Cache-Control", "private, no-store")
    .json({ today: today(), members, events, applicants });
});

router.put("/admin/applicants/:id", async (req, res) => {
  const decision = req.body?.decision;
  if (decision !== "approve" && decision !== "decline") {
    return void res.status(400).json({ error: "Choose approve or decline." });
  }
  // Check the role in the write itself. A stale decision cannot remove a member.
  const where = { id: req.params.id, role: "applicant" };
  const result = decision === "approve"
    ? await prisma.user.updateMany({ where, data: { role: "member" } })
    : await prisma.user.deleteMany({ where });
  if (!result.count) {
    return void res.status(409).json({ error: "This signup has already been reviewed." });
  }
  res.json({ status: decision === "approve" ? "approved" : "declined" });
});

router.delete("/admin/members/:id", async (req, res) => {
  // Keep the role check in the delete itself, including during concurrent changes.
  const email = req.body?.email;
  if (!text(email, 254) || req.params.id === req.user!.userId)
    return void res
      .status(400)
      .json({ error: "Confirm the member's sign-in email." });
  const result = await prisma.user.deleteMany({
    where: {
      id: req.params.id,
      role: "member",
      email: email.trim().toLowerCase(),
    },
  });
  if (!result.count)
    return void res.status(404).json({
      error: "No matching member. Check the email and refresh the list.",
    });
  res.json({ deleted: true });
});

function eventDetails(body: any) {
  const { title, venue, date, kind } = body ?? {};
  if (
    !text(title, 140) ||
    (venue != null && venue !== "" && !text(venue, 140)) ||
    !validDate(date) ||
    !["Conference", "Activity"].includes(kind)
  )
    return null;
  return {
    title: title.trim(),
    venue: venue?.trim() || null,
    date: new Date(date),
    kind,
  };
}

router.post("/admin/events/batch", async (req, res) => {
  const events = req.body?.events;
  if (!Array.isArray(events) || !events.length || events.length > 20)
    return void res.status(400).json({ error: "Create 1 to 20 events at a time." });
  const data = events.map(eventDetails);
  const invalid = data.indexOf(null);
  if (invalid !== -1)
    return void res.status(400).json({ error: `Check the name, venue, type and date for event ${invalid + 1}.` });

  // Insert the whole schedule in one atomic write.
  const created = await prisma.clubEvent.createManyAndReturn({
    data: data.filter((event) => event !== null),
  });
  res.status(201).json(created);
});

router.post("/admin/events", async (req, res) => {
  const data = eventDetails(req.body);
  if (!data)
    return void res
      .status(400)
      .json({ error: "Check the event name, venue, type and date." });
  res.status(201).json(await prisma.clubEvent.create({ data }));
});

router.put("/admin/events/:id", async (req, res) => {
  const data = eventDetails(req.body);
  if (!data)
    return void res
      .status(400)
      .json({ error: "Check the event name, venue, type and date." });
  const result = await prisma.clubEvent.updateMany({
    where: {
      id: req.params.id,
      ...(req.body.date > today() ? { attendance: { none: {} } } : {}),
    },
    data,
  });
  if (!result.count)
    return void res.status(409).json({
      error:
        "Event unavailable. Clear attendance before moving an event into the future.",
    });
  res.json({ saved: true });
});

router.delete("/admin/events/:id", async (req, res) => {
  await prisma.clubEvent.deleteMany({ where: { id: req.params.id } });
  res.json({ removed: true });
});

router.put("/admin/events/:id/members/:memberId", async (req, res) => {
  const { id: eventId, memberId: userId } = req.params;
  const { attended, award, placement, points } = req.body ?? {};
  const [event, member] = await Promise.all([
    prisma.clubEvent.findUnique({ where: { id: eventId } }),
    prisma.user.findFirst({
      where: { id: userId, ...registeredMember },
      select: { id: true },
    }),
  ]);
  if (!event || !member)
    return void res.status(404).json({ error: "Event or member not found." });
  if (attended === null) {
    await prisma.attendance.deleteMany({ where: { eventId, userId } });
    return void res.json({ removed: true });
  }
  if (event.date > new Date(today()))
    return void res
      .status(400)
      .json({ error: "Attendance opens on the event date." });
  if (
    typeof attended !== "boolean" ||
    !Number.isInteger(points) ||
    points < 0 ||
    points > 100000 ||
    (award != null && award !== "" && !text(award)) ||
    (placement != null && placement !== "" && !text(placement))
  ) {
    return void res
      .status(400)
      .json({ error: "Check the attendance, result and whole-number points." });
  }
  const data = {
    attended,
    award: attended ? award?.trim() || null : null,
    placement: attended ? placement?.trim() || null : null,
    points: attended ? points : 0,
  };
  res.json(
    await prisma.attendance.upsert({
      where: { eventId_userId: { eventId, userId } },
      create: { eventId, userId, ...data },
      update: data,
    }),
  );
});
export default router;
