import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { apiProtection } from "./middleware/traffic";
import authRoutes from "./routes/auth";
import passwordResets from "./routes/passwordResets";
import delegationRoutes from "./routes/delegations";
import leaderboardRoutes from "./routes/leaderboard";
import publicRoutes from "./routes/public";
import profiles from "./routes/profiles";
import clubRoutes from "./routes/club";
import resourceRoutes from "./routes/resources";

const app = express();
const PORT = parseInt(process.env.PORT || "5000", 10);
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

// --------------- Security middleware ---------------

// Helmet — sensible HTTP security headers
app.use(helmet());

if (process.env.VERCEL === "1") {
  // Vercel forwards the client IP. Keep the auth limit per visitor.
  app.set("trust proxy", 1);
} else {
  app.use(cors({ origin: FRONTEND_URL, credentials: true }));
}

// Check traffic before parsing cookies, looking up sessions or querying the DB.
app.use("/api", apiProtection());
app.use(cookieParser());

// --------------- Routes ---------------

app.use("/api/auth", authRoutes);
app.use("/api/password-resets", passwordResets);
app.use("/api/profiles",profiles);
app.use("/api/club", clubRoutes);
app.use("/api/resources", resourceRoutes);
app.use("/api/delegations", delegationRoutes);
app.use("/api/leaderboard", leaderboardRoutes);
app.use("/api/public", publicRoutes);

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API route not found." });
});

// --------------- Global Error Handler ---------------

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err instanceof SyntaxError && "status" in err && err.status === 400 && "body" in err) {
    res.status(400).json({ error: "Invalid JSON format" });
    return;
  }
  
  if (err.type === "entity.too.large") {
    res.status(413).json({ error: "Payload too large. Please use a smaller file." });
    return;
  }
  if (err.status === 415) {
    res.status(415).json({ error: "Unsupported request encoding." });
    return;
  }
  if (err.status === 400) {
    res.status(400).json({ error: "Invalid request." });
    return;
  }
  
  console.error("API request failed", req.method, req.path, err.code);
  res.status(500).json({ error: "We couldn't load your data. Please try again." });
});

// --------------- Start ---------------

const server = app.listen(PORT, () => {
  console.log(`🚀 Suvakta API running on http://localhost:${PORT}`);
});

// Vercel manages its own incoming connections.
if (process.env.VERCEL !== "1") {
  server.headersTimeout = 10_000;
  server.requestTimeout = 60_000;
  server.keepAliveTimeout = 5_000;
}
