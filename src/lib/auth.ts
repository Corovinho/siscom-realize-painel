import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "siscom_session";

function getAppPassword(): string {
  const pwd = process.env.APP_PASSWORD?.trim();
  if (!pwd) {
    throw new Error("Variável APP_PASSWORD não configurada.");
  }
  return pwd;
}

function getSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    `${getAppPassword()}::${process.env.SUPABASE_URL || "siscom-realize"}`
  );
}

export function createSessionToken(): string {
  const payload = "siscom-realize-auth-v1";
  return crypto.createHmac("sha256", getSecret()).update(payload).digest("hex");
}

export function verifyPassword(input: string): boolean {
  const expected = Buffer.from(getAppPassword(), "utf8");
  const actual = Buffer.from((input || "").trim(), "utf8");
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export async function isAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return false;
  const expected = Buffer.from(createSessionToken(), "utf8");
  const actual = Buffer.from(token, "utf8");
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export async function setSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 dias
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
