import express, { type RequestHandler } from "express";
import rateLimit from "express-rate-limit";

const minute = 60_000;

// Per-IP, per running API instance. Distributed limits belong at the edge.
function perIp(limit: number, windowMs = minute, skipSuccessfulRequests = false) {
  return rateLimit({
    limit,
    windowMs,
    skipSuccessfulRequests,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many requests. Please wait and try again." },
  });
}

// Reject excess work immediately instead of building a queue in memory.
function capacity(max: number): RequestHandler {
  let active = 0;
  return (_req, res, next) => {
    if (res.destroyed) return;
    if (active >= max) {
      res.set("Retry-After", "5").status(503).json({
        error: "The site is busy. Please try again in a few seconds.",
      });
      return;
    }
    active++;
    function release() {
      res.off("finish", release);
      res.off("close", release);
      active--;
    }
    res.once("finish", release);
    res.once("close", release);
    next();
  };
}

export function apiProtection() {
  const router = express.Router();
  // Allow short bursts from pages that load several batches of member photos.
  router.use(perIp(60, 10_000), perIp(300), capacity(64));
  router.post("/auth/signin", perIp(10, 15 * minute, true));
  router.post("/auth/signup", perIp(10, 15 * minute));
  router.post("/auth/refresh", perIp(30));
  router.post("/resources", perIp(20));
  router.post(["/profiles/me", "/profiles/admin/:id"], perIp(30));

  // Only signup and profile edits need room for a base64 photo. PDFs have
  // their own authenticated raw-byte parser and a separate 4 MB limit.
  const normal = express.json({ limit: "32kb", inflate: false });
  const profile = express.json({ limit: "1280kb", inflate: false });
  router.use((req, res, next) => {
    const encoding = req.get("content-encoding")?.toLowerCase();
    if (encoding && encoding !== "identity") {
      res.status(415).json({ error: "Send the request without compression." });
      return;
    }
    const withPhoto = req.method === "POST" &&
      /^\/(auth\/signup|profiles\/(me|admin\/[^/]+))\/?$/i.test(req.path);
    (withPhoto ? profile : normal)(req, res, next);
  });

  // Keep capacity available for ordinary reads when CPU-heavy routes are busy.
  router.post(
    ["/auth/signup", "/auth/signin", "/auth/create-member", "/password-resets"],
    capacity(8),
  );
  router.post("/resources", capacity(4));
  router.get("/resources/:id/pages/:page", capacity(4));
  return router;
}
