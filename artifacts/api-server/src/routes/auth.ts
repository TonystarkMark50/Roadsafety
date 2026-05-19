import { randomBytes } from "crypto";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { OAuth2Client } from "google-auth-library";
import { createClerkClient, verifyToken as clerkVerifyToken } from "@clerk/backend";
import { db, usersTable, sessionsTable, passwordResetsTable } from "@workspace/db";
import { eq, and, gt, count, isNull } from "drizzle-orm";
import {
  hashPassword,
  verifyPassword,
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  hashToken,
  createSession,
  invalidateSession,
  logAudit,
  authMiddleware,
  AUTHORITY_INVITE_CODE,
  MAX_FREE_AUTHORITY_SLOTS,
} from "../lib/auth";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: "Too many attempts. Please wait 15 minutes before trying again." },
  standardHeaders: true,
  legacyHeaders: false,
});

const strictLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: { error: "Too many failed attempts. Please try again in 1 hour." },
  standardHeaders: true,
  legacyHeaders: false,
});

function serializeUser(user: typeof usersTable.$inferSelect) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone ?? null,
    role: user.role,
    isVerified: user.isVerified,
    isApproved: user.isApproved,
    verifiedBadge: user.verifiedBadge,
    reportsCount: user.reportsCount,
    civicScore: user.civicScore,
    profileImageUrl: user.profileImageUrl ?? null,
    createdAt: user.createdAt,
  };
}

function setRefreshCookie(res: any, token: string) {
  res.cookie("refresh_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: "/api/auth",
  });
}

function clearRefreshCookie(res: any) {
  res.clearCookie("refresh_token", { path: "/api/auth" });
}

router.post("/auth/register", authLimiter, async (req, res): Promise<void> => {
  const { name, email, password, role = "citizen", phone, inviteCode } = req.body;

  if (!name || !email || !password) {
    res.status(400).json({ error: "Name, email, and password are required." });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters." });
    return;
  }

  const validRoles = ["citizen", "authority", "emergency"];
  const requestedRole = validRoles.includes(role) ? role : "citizen";

  if (requestedRole === "authority") {
    const provided = (inviteCode ?? "").trim().toUpperCase();
    if (provided !== AUTHORITY_INVITE_CODE.toUpperCase()) {
      const [{ value: authCount }] = await db
        .select({ value: count() })
        .from(usersTable)
        .where(eq(usersTable.role, "authority"));

      if (Number(authCount) >= MAX_FREE_AUTHORITY_SLOTS) {
        res.status(400).json({
          error: "Authority slots are full. An admin invite code is required.",
          requiresInviteCode: true,
        });
        return;
      }
    }
  }

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase().trim()));
  if (existing) {
    res.status(409).json({ error: "An account with this email already exists." });
    return;
  }

  const finalRole = requestedRole === "authority" ? "authority" : requestedRole;
  const isApproved = finalRole !== "authority" ? true : true;

  const [user] = await db
    .insert(usersTable)
    .values({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash: await hashPassword(password),
      phone: phone?.trim() || null,
      role: finalRole,
      isVerified: false,
      isApproved,
    })
    .returning();

  const accessToken = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken(user.id);
  const ip = req.ip || req.socket.remoteAddress;
  const ua = req.headers["user-agent"];

  await createSession(user.id, refreshToken, ip, ua);
  await logAudit("register", user.id, ip, ua, { role: user.role, email: user.email });
  await db.update(usersTable).set({ lastLoginAt: new Date(), loginCount: 1 }).where(eq(usersTable.id, user.id));

  setRefreshCookie(res, refreshToken);
  res.status(201).json({ user: serializeUser(user), token: accessToken });
});

router.post("/auth/login", authLimiter, async (req, res): Promise<void> => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required." });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase().trim()));
  if (!user || !user.passwordHash) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    const ip = req.ip || req.socket.remoteAddress;
    await logAudit("login_failed", user.id, ip, req.headers["user-agent"], { email });
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }

  if (!user.isApproved) {
    res.status(403).json({ error: "Your account is pending admin approval." });
    return;
  }

  const accessToken = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken(user.id);
  const ip = req.ip || req.socket.remoteAddress;
  const ua = req.headers["user-agent"];

  await createSession(user.id, refreshToken, ip, ua);
  await logAudit("login", user.id, ip, ua, { role: user.role });
  await db
    .update(usersTable)
    .set({ lastLoginAt: new Date(), loginCount: (user.loginCount ?? 0) + 1 })
    .where(eq(usersTable.id, user.id));

  setRefreshCookie(res, refreshToken);
  res.json({ user: serializeUser(user), token: accessToken });
});

router.post("/auth/guest", authLimiter, async (req, res): Promise<void> => {
  const guestEmail = `guest_${Date.now()}_${Math.random().toString(36).slice(2, 8)}@roadsosai.guest`;
  const guestName = `Guest ${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  const [user] = await db
    .insert(usersTable)
    .values({
      name: guestName,
      email: guestEmail,
      passwordHash: await hashPassword(Math.random().toString(36)),
      role: "citizen",
      isVerified: false,
      isApproved: true,
    })
    .returning();

  const accessToken = generateAccessToken(user.id, user.role);
  const ip = req.ip || req.socket.remoteAddress;
  await logAudit("guest_login", user.id, ip, req.headers["user-agent"]);

  res.status(201).json({ user: serializeUser(user), token: accessToken, isGuest: true });
});

router.post("/auth/refresh", async (req, res): Promise<void> => {
  const refreshToken = (req as any).cookies?.refresh_token;
  if (!refreshToken) {
    res.status(401).json({ error: "No refresh token." });
    return;
  }

  const payload = verifyRefreshToken(refreshToken);
  if (!payload) {
    clearRefreshCookie(res);
    res.status(401).json({ error: "Invalid or expired refresh token." });
    return;
  }

  const tokenHash = hashToken(refreshToken);
  const [session] = await db
    .select()
    .from(sessionsTable)
    .where(and(eq(sessionsTable.tokenHash, tokenHash), eq(sessionsTable.isActive, true), gt(sessionsTable.expiresAt, new Date())));

  if (!session) {
    clearRefreshCookie(res);
    res.status(401).json({ error: "Session expired or revoked." });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, payload.userId));
  if (!user) {
    clearRefreshCookie(res);
    res.status(401).json({ error: "User not found." });
    return;
  }

  await invalidateSession(tokenHash);

  const newAccessToken = generateAccessToken(user.id, user.role);
  const newRefreshToken = generateRefreshToken(user.id);
  const ip = req.ip || req.socket.remoteAddress;
  await createSession(user.id, newRefreshToken, ip, req.headers["user-agent"]);

  setRefreshCookie(res, newRefreshToken);
  res.json({ user: serializeUser(user), token: newAccessToken });
});

router.get("/auth/me", authMiddleware as any, async (req, res): Promise<void> => {
  const user = (req as any).user;
  res.json(serializeUser(user));
});

router.post("/auth/logout", async (req, res): Promise<void> => {
  const refreshToken = (req as any).cookies?.refresh_token;
  if (refreshToken) {
    const tokenHash = hashToken(refreshToken);
    await invalidateSession(tokenHash).catch(() => {});
  }

  const user = (req as any).user;
  const ip = req.ip || req.socket.remoteAddress;
  if (user) {
    await logAudit("logout", user.id, ip, req.headers["user-agent"]).catch(() => {});
  }

  clearRefreshCookie(res);
  res.json({ message: "Logged out successfully." });
});

router.post("/auth/google", authLimiter, async (req, res): Promise<void> => {
  const { idToken, role = "citizen", inviteCode } = req.body;
  if (!idToken) {
    res.status(400).json({ error: "Google ID token is required." });
    return;
  }

  const googleClientId = process.env.GOOGLE_CLIENT_ID;
  if (!googleClientId) {
    res.status(503).json({ error: "Google sign-in is not configured on this server." });
    return;
  }

  let payload: any;
  try {
    const client = new OAuth2Client(googleClientId);
    const ticket = await client.verifyIdToken({ idToken, audience: googleClientId });
    payload = ticket.getPayload();
  } catch {
    res.status(401).json({ error: "Invalid Google token. Please try again." });
    return;
  }

  if (!payload?.email) {
    res.status(400).json({ error: "Could not retrieve email from Google account." });
    return;
  }

  const email = payload.email.toLowerCase().trim();
  const name = payload.name || payload.email.split("@")[0];
  const picture = payload.picture || null;
  const ip = req.ip || req.socket.remoteAddress;
  const ua = req.headers["user-agent"];

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email));

  if (existing) {
    if (!existing.isApproved) {
      res.status(403).json({ error: "Your account is pending admin approval." });
      return;
    }
    const accessToken = generateAccessToken(existing.id, existing.role);
    const refreshToken = generateRefreshToken(existing.id);
    await createSession(existing.id, refreshToken, ip, ua);
    await logAudit("login", existing.id, ip, ua, { method: "google" });
    await db.update(usersTable)
      .set({ lastLoginAt: new Date(), loginCount: (existing.loginCount ?? 0) + 1, profileImageUrl: picture ?? existing.profileImageUrl })
      .where(eq(usersTable.id, existing.id));
    setRefreshCookie(res, refreshToken);
    res.json({ user: serializeUser(existing), token: accessToken });
    return;
  }

  const validRoles = ["citizen", "authority", "emergency"];
  const requestedRole = validRoles.includes(role) ? role : "citizen";

  if (requestedRole === "authority") {
    const provided = (inviteCode ?? "").trim().toUpperCase();
    if (provided !== AUTHORITY_INVITE_CODE.toUpperCase()) {
      const [{ value: authCount }] = await db
        .select({ value: count() })
        .from(usersTable)
        .where(eq(usersTable.role, "authority"));
      if (Number(authCount) >= MAX_FREE_AUTHORITY_SLOTS) {
        res.status(400).json({ error: "Authority slots are full. An admin invite code is required.", requiresInviteCode: true });
        return;
      }
    }
  }

  const [user] = await db.insert(usersTable).values({
    name,
    email,
    passwordHash: null,
    phone: null,
    role: requestedRole,
    isVerified: true,
    isApproved: true,
    profileImageUrl: picture,
  }).returning();

  const accessToken = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken(user.id);
  await createSession(user.id, refreshToken, ip, ua);
  await logAudit("register", user.id, ip, ua, { role: user.role, method: "google" });
  await db.update(usersTable).set({ lastLoginAt: new Date(), loginCount: 1 }).where(eq(usersTable.id, user.id));

  setRefreshCookie(res, refreshToken);
  res.status(201).json({ user: serializeUser(user), token: accessToken });
});

router.post("/auth/google-mobile", authLimiter, async (req, res): Promise<void> => {
  const { accessToken, role = "citizen", inviteCode } = req.body;
  if (!accessToken) {
    res.status(400).json({ error: "Access token is required." });
    return;
  }

  let userInfo: any;
  try {
    const r = await fetch(`https://www.googleapis.com/oauth2/v3/userinfo?access_token=${accessToken}`);
    if (!r.ok) throw new Error("invalid token");
    userInfo = await r.json();
  } catch {
    res.status(401).json({ error: "Invalid Google token. Please try again." });
    return;
  }

  if (!userInfo?.email) {
    res.status(400).json({ error: "Could not retrieve email from Google account." });
    return;
  }

  const email = userInfo.email.toLowerCase().trim();
  const name = userInfo.name || userInfo.email.split("@")[0];
  const picture = userInfo.picture || null;
  const ip = req.ip || req.socket.remoteAddress;
  const ua = req.headers["user-agent"];

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email));

  if (existing) {
    if (!existing.isApproved) {
      res.status(403).json({ error: "Your account is pending admin approval." });
      return;
    }
    const accessTokenJwt = generateAccessToken(existing.id, existing.role);
    const refreshToken = generateRefreshToken(existing.id);
    await createSession(existing.id, refreshToken, ip, ua);
    await logAudit("login", existing.id, ip, ua, { method: "google-mobile" });
    await db.update(usersTable)
      .set({ lastLoginAt: new Date(), loginCount: (existing.loginCount ?? 0) + 1, profileImageUrl: picture ?? existing.profileImageUrl })
      .where(eq(usersTable.id, existing.id));
    setRefreshCookie(res, refreshToken);
    res.json({ user: serializeUser(existing), token: accessTokenJwt });
    return;
  }

  const validRoles = ["citizen", "authority", "emergency"];
  const requestedRole = validRoles.includes(role) ? role : "citizen";

  if (requestedRole === "authority") {
    const provided = (inviteCode ?? "").trim().toUpperCase();
    if (provided !== AUTHORITY_INVITE_CODE.toUpperCase()) {
      const [{ value: authCount }] = await db
        .select({ value: count() })
        .from(usersTable)
        .where(eq(usersTable.role, "authority"));
      if (Number(authCount) >= MAX_FREE_AUTHORITY_SLOTS) {
        res.status(400).json({ error: "Authority slots are full. An admin invite code is required.", requiresInviteCode: true });
        return;
      }
    }
  }

  const [user] = await db.insert(usersTable).values({
    name,
    email,
    passwordHash: null,
    phone: null,
    role: requestedRole,
    isVerified: true,
    isApproved: true,
    profileImageUrl: picture,
  }).returning();

  const accessTokenJwt = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken(user.id);
  await createSession(user.id, refreshToken, ip, ua);
  await logAudit("register", user.id, ip, ua, { role: user.role, method: "google-mobile" });
  await db.update(usersTable).set({ lastLoginAt: new Date(), loginCount: 1 }).where(eq(usersTable.id, user.id));

  setRefreshCookie(res, refreshToken);
  res.status(201).json({ user: serializeUser(user), token: accessTokenJwt });
});

let _clerkClient: ReturnType<typeof createClerkClient> | null = null;
function getClerkClient() {
  if (!_clerkClient) {
    _clerkClient = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY! });
  }
  return _clerkClient;
}

router.post("/auth/google-clerk", authLimiter, async (req, res): Promise<void> => {
  const { clerkToken, role = "citizen", inviteCode } = req.body;
  if (!clerkToken) {
    res.status(400).json({ error: "Clerk token is required." });
    return;
  }

  const clerk = getClerkClient();

  let clerkPayload: any;
  try {
    clerkPayload = await clerkVerifyToken(clerkToken, {
      secretKey: process.env.CLERK_SECRET_KEY!,
    });
  } catch {
    res.status(401).json({ error: "Invalid session token. Please try signing in again." });
    return;
  }

  let clerkUser: any;
  try {
    clerkUser = await clerk.users.getUser(clerkPayload.sub);
  } catch {
    res.status(400).json({ error: "Could not retrieve your Google account details." });
    return;
  }

  const email = clerkUser.emailAddresses?.[0]?.emailAddress?.toLowerCase()?.trim();
  if (!email) {
    res.status(400).json({ error: "No email address found in your Google account." });
    return;
  }

  const firstName = clerkUser.firstName || "";
  const lastName = clerkUser.lastName || "";
  const name = `${firstName} ${lastName}`.trim() || email.split("@")[0];
  const picture = clerkUser.imageUrl || null;
  const ip = req.ip || req.socket.remoteAddress;
  const ua = req.headers["user-agent"];

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email));

  if (existing) {
    if (!existing.isApproved) {
      res.status(403).json({ error: "Your account is pending admin approval." });
      return;
    }
    const accessTokenJwt = generateAccessToken(existing.id, existing.role);
    const refreshToken = generateRefreshToken(existing.id);
    await createSession(existing.id, refreshToken, ip, ua);
    await logAudit("login", existing.id, ip, ua, { method: "google-clerk" });
    await db.update(usersTable)
      .set({ lastLoginAt: new Date(), loginCount: (existing.loginCount ?? 0) + 1, profileImageUrl: picture ?? existing.profileImageUrl })
      .where(eq(usersTable.id, existing.id));
    setRefreshCookie(res, refreshToken);
    res.json({ user: serializeUser(existing), token: accessTokenJwt });
    return;
  }

  const validRoles = ["citizen", "authority", "emergency"];
  const requestedRole = validRoles.includes(role) ? role : "citizen";

  if (requestedRole === "authority") {
    const provided = (inviteCode ?? "").trim().toUpperCase();
    if (provided !== AUTHORITY_INVITE_CODE.toUpperCase()) {
      const [{ value: authCount }] = await db
        .select({ value: count() })
        .from(usersTable)
        .where(eq(usersTable.role, "authority"));
      if (Number(authCount) >= MAX_FREE_AUTHORITY_SLOTS) {
        res.status(400).json({ error: "Authority slots are full. An admin invite code is required.", requiresInviteCode: true });
        return;
      }
    }
  }

  const [user] = await db.insert(usersTable).values({
    name,
    email,
    passwordHash: null,
    phone: null,
    role: requestedRole,
    isVerified: true,
    isApproved: true,
    profileImageUrl: picture,
  }).returning();

  const accessTokenJwt = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken(user.id);
  await createSession(user.id, refreshToken, ip, ua);
  await logAudit("register", user.id, ip, ua, { role: user.role, method: "google-clerk" });
  await db.update(usersTable).set({ lastLoginAt: new Date(), loginCount: 1 }).where(eq(usersTable.id, user.id));

  setRefreshCookie(res, refreshToken);
  res.status(201).json({ user: serializeUser(user), token: accessTokenJwt });
});

router.post("/auth/sync", async (req, res): Promise<void> => {
  res.status(410).json({ error: "This endpoint is no longer used. Please use /api/auth/login." });
});

router.post("/auth/forgot-password", authLimiter, async (req, res): Promise<void> => {
  const { email } = req.body;
  if (!email?.trim()) {
    res.status(400).json({ error: "Email is required." });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email.trim().toLowerCase()));

  if (!user) {
    res.json({ message: "If that email exists, a reset link has been sent." });
    return;
  }

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  await db.delete(passwordResetsTable).where(eq(passwordResetsTable.userId, user.id));
  await db.insert(passwordResetsTable).values({ userId: user.id, token, expiresAt });

  const origin = (req.headers.origin as string) || process.env.APP_URL || "http://localhost";
  const resetUrl = `${origin}/reset-password?token=${token}`;

  req.log.info({ userId: user.id }, "Password reset requested");

  const isDev = process.env.NODE_ENV !== "production";
  res.json({
    message: "If that email exists, a reset link has been sent.",
    ...(isDev && { devResetUrl: resetUrl }),
  });
});

router.post("/auth/reset-password", authLimiter, async (req, res): Promise<void> => {
  const { token, password } = req.body;
  if (!token || !password) {
    res.status(400).json({ error: "Token and password are required." });
    return;
  }
  if (typeof password !== "string" || password.length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters." });
    return;
  }

  const now = new Date();
  const [reset] = await db
    .select()
    .from(passwordResetsTable)
    .where(
      and(
        eq(passwordResetsTable.token, token),
        gt(passwordResetsTable.expiresAt, now),
        isNull(passwordResetsTable.usedAt),
      ),
    );

  if (!reset) {
    res.status(400).json({ error: "Reset link is invalid or has expired. Please request a new one." });
    return;
  }

  const hash = await hashPassword(password);
  await db.update(usersTable).set({ passwordHash: hash }).where(eq(usersTable.id, reset.userId));
  await db.update(passwordResetsTable).set({ usedAt: now }).where(eq(passwordResetsTable.id, reset.id));

  req.log.info({ userId: reset.userId }, "Password reset completed");
  res.json({ message: "Password has been reset. You can now sign in." });
});

export default router;
