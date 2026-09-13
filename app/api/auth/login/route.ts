import { NextResponse } from "next/server";
import { authConfigured, SESSION_COOKIE, sessionToken, validPassword } from "@/lib/auth";

export async function POST(request: Request) {
  if (!authConfigured()) return NextResponse.json({ error: "Acceso no configurado" }, { status: 503 });
  const { password } = await request.json().catch(() => ({ password: "" })) as { password?: string };
  if (!validPassword(String(password || ""))) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, sessionToken(), { httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: 60 * 60 * 12 });
  return response;
}
