import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "pixly_scout_session";

function secret() { return process.env.PIXLY_SCOUT_SESSION_SECRET || ""; }

export function authConfigured() {
  return Boolean(process.env.PIXLY_SCOUT_PASSWORD && secret());
}

export function sessionToken() {
  return createHmac("sha256", secret()).update("pixly-scout-access-v1").digest("hex");
}

export async function isAuthenticated() {
  if (!authConfigured()) return false;
  const value = (await cookies()).get(SESSION_COOKIE)?.value || "";
  const expected = sessionToken();
  if (value.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(value), Buffer.from(expected));
}

export function validPassword(value: string) {
  const expected = process.env.PIXLY_SCOUT_PASSWORD || "";
  if (!expected || value.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(value), Buffer.from(expected));
}
