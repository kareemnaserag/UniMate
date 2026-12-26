import "server-only";
import { cookies } from "next/headers";
import { errors, jwtVerify, SignJWT } from "jose";
import { RoleKey, UserStatus } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/prisma";

const SESSION_COOKIE = "unimate_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

export type AuthenticatedUser = {
  id: string;
  email: string;
  name: string;
  roles: RoleKey[];
};

export class AuthError extends Error {
  constructor(
    message: string,
    readonly status: 401 | 403,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

function getAuthSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || new TextEncoder().encode(secret).length < 32) {
    throw new Error("AUTH_SECRET must contain at least 32 bytes.");
  }
  return new TextEncoder().encode(secret);
}

export function assertAuthConfigured() {
  getAuthSecret();
}

export async function setSession(userId: string) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuer("unimate")
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getAuthSecret());

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  let userId: string;
  try {
    const { payload } = await jwtVerify(token, getAuthSecret(), {
      algorithms: ["HS256"],
      issuer: "unimate",
    });
    if (!payload.sub) return null;
    userId = payload.sub;
  } catch (error) {
    if (
      error instanceof errors.JWTExpired ||
      error instanceof errors.JWTClaimValidationFailed ||
      error instanceof errors.JWSSignatureVerificationFailed ||
      error instanceof errors.JWSInvalid ||
      error instanceof errors.JWTInvalid
    ) {
      return null;
    }
    throw error;
  }

  const user = await getPrismaClient().user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      status: true,
      roles: { select: { role: { select: { key: true } } } },
    },
  });

  if (!user || user.status !== UserStatus.ACTIVE) return null;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    roles: user.roles.map(({ role }) => role.key),
  };
}

export async function requireRole(role: RoleKey) {
  const user = await getCurrentUser();
  if (!user) throw new AuthError("Authentication required.", 401);
  if (!user.roles.includes(role)) throw new AuthError("Insufficient permissions.", 403);
  return user;
}

export async function requireAnyRole(roles: RoleKey[]) {
  const user = await getCurrentUser();
  if (!user) throw new AuthError("Authentication required.", 401);
  if (!roles.some((role) => user.roles.includes(role))) {
    throw new AuthError("Insufficient permissions.", 403);
  }
  return user;
}
