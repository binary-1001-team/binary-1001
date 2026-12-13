import { NextResponse } from "next/server";
import { loginSchema } from "@/lib/auth-schemas";
import { callAuthBackend, errorMessage, extractToken, setAuthCookie } from "@/lib/auth-server";

// POST /api/auth/login → arka uçta POST /auth/login; başarılıysa token httpOnly çereze yazılır.
export async function POST(request: Request) {
  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: "Form bilgileri geçersiz" }, { status: 400 });
  }

  const { ok, status, data } = await callAuthBackend("/auth/login", parsed.data);
  const token = ok ? extractToken(data) : undefined;

  if (!token) {
    const fallback = status === 401 ? "E-posta veya şifre hatalı" : "Giriş yapılamadı";
    return NextResponse.json({ message: errorMessage(data, fallback) }, { status: ok ? 502 : status });
  }

  const res = NextResponse.json({ ok: true });
  setAuthCookie(res, token);
  return res;
}
