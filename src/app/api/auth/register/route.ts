import { NextResponse } from "next/server";
import { registerSchema } from "@/lib/auth-schemas";
import { callAuthBackend, errorMessage, extractToken, setAuthCookie } from "@/lib/auth-server";

// POST /api/auth/register → arka uçta POST /auth/register.
// Arka uç kayıtta token da dönerse kullanıcı doğrudan giriş yapmış olur.
export async function POST(request: Request) {
  const parsed = registerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: "Form bilgileri geçersiz" }, { status: 400 });
  }

  const { name, email, password } = parsed.data; // passwordConfirm arka uca gönderilmez
  const { ok, status, data } = await callAuthBackend("/auth/register", { name, email, password });

  if (!ok) {
    return NextResponse.json({ message: errorMessage(data, "Kayıt olunamadı") }, { status });
  }

  const token = extractToken(data);
  const res = NextResponse.json({ ok: true, loggedIn: Boolean(token) }, { status: 201 });
  if (token) setAuthCookie(res, token);
  return res;
}
