import type { Request, Response, NextFunction } from "express";
import { verifyAccessToken, type TokenPayload } from "../lib/tokens";
import { prisma } from "../db";
import { canSignIn } from "../lib/club";

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload & { role: string };
    }
  }
}

/**
 * Middleware: verifies JWT Bearer token from Authorization header.
 * Deleted accounts and sessions issued before a password reset are invalid.
 * On failure, responds with 401.
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing or invalid authorization header" });
    return;
  }

  const token = authHeader.slice(7); // strip "Bearer "

  let payload: TokenPayload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
    return;
  }
  const account = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { sessionVersion: true, role: true },
  });
  // Tokens issued before the migration belong to the initial version.
  if (!account || !canSignIn(account.role) || account.sessionVersion !== (payload.sessionVersion ?? 0)) {
    res.status(401).json({ error: "Session ended. Please sign in again." });
    return;
  }
  req.user = { ...payload, role: account.role };
  next();
}
