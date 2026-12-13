import { NextResponse } from "next/server";
import { AUTH_COOKIE } from "@/lib/auth-server";

// POST /api/auth/logout → giriş çerezini siler.
export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(AUTH_COOKIE);
  return res;
}
