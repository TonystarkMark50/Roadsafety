import crypto from "crypto";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { Request, Response, NextFunction } from "express";
import { db, usersTable, sessionsTable, auditLogsTable } from "@workspace/db";
import { eq, and, gt } from "drizzle-orm";

const JWT_SECRET = process.env.JWT_SECRET || "roadsosai_dev_jwt_secret_2026_change_in_production";
const ACCESS_TOKEN_EXPIRY = "7d";
const REFRESH_TOKEN_EXPIRY = "30d";

export const AUTHORITY_INVITE_CODE = process.env.AUTHORITY_INVITE_CODE || "ROAD_AUTH_2026";
export const MAX_FREE_AUTHORITY_SLOTS = 4;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateAccessToken(userId: number, role: string): string {
  return jwt.sign({ userId, role, type: "access" }, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY });
}

export function generateRefreshToken(userId: number): string {
  return jwt.sign({ userId, type: "refresh" }, JWT_SECRET, { expiresIn: REFRESH_TOKEN_EXPIRY });
}

export function verifyAccessToken(token: string): { userId: number; role: string } | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as any;
    if (payload.type !== "access") return null;
    return { userId: payload.userId, role: payload.role };
  } catch {
    return null;
  }
}

export function verifyRefreshToken(token: string): { userId: number } | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as any;
    if (payload.type !== "refresh") return null;
    return { userId: payload.userId };
  } catch {
    return null;
  }
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createSession(
  userId: number,
  refreshToken: string,
  ipAddress?: string,
  deviceInfo?: string,
): Promise<void> {
  const tokenHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await db.insert(sessionsTable).values({ userId, tokenHash, ipAddress, deviceInfo, expiresAt });
}

export async function invalidateSession(tokenHash: string): Promise<void> {
  await db.delete(sessionsTable).where(eq(sessionsTable.tokenHash, tokenHash));
}

export async function logAudit(
  action: string,
  userId?: number,
  ipAddress?: string,
  userAgent?: string,
  metadata?: Record<string, unknown>,
): Promise<void> {
  await db.insert(auditLogsTable).values({
    action,
    userId: userId ?? null,
    ipAddress: ipAddress ?? null,
    userAgent: userAgent ?? null,
    metadata: metadata ? JSON.stringify(metadata) : null,
  });
}

export async function authMiddleware(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    const payload = verifyAccessToken(token);
    if (payload) {
      const [user] = await db.select().from(usersTable).where(eq(usersTable.id, payload.userId));
      if (user) {
        (req as any).user = user;
        return next();
      }
    }
  }

  const refreshToken = (req as any).cookies?.refresh_token;
  if (refreshToken) {
    const payload = verifyRefreshToken(refreshToken);
    if (payload) {
      const tokenHash = hashToken(refreshToken);
      const [session] = await db
        .select()
        .from(sessionsTable)
        .where(and(eq(sessionsTable.tokenHash, tokenHash), eq(sessionsTable.isActive, true), gt(sessionsTable.expiresAt, new Date())));
      if (session) {
        const [user] = await db.select().from(usersTable).where(eq(usersTable.id, payload.userId));
        if (user) {
          (req as any).user = user;
          const newAccessToken = generateAccessToken(user.id, user.role);
          res.setHeader("X-New-Access-Token", newAccessToken);
          return next();
        }
      }
    }
  }

  res.status(401).json({ error: "Unauthorized" });
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    const payload = verifyAccessToken(token);
    if (payload) {
      const [user] = await db.select().from(usersTable).where(eq(usersTable.id, payload.userId));
      if (user) {
        (req as any).user = user;
      }
    }
  }
  next();
}

export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = (req as any).user;
    if (!user || !roles.includes(user.role)) {
      res.status(403).json({ error: "Forbidden: insufficient permissions" });
      return;
    }
    next();
  };
}
