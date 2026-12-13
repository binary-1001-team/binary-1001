import "server-only";
import { NextResponse } from "next/server";

// Sunucu tarafı giriş yardımcıları. Yalnızca route handler'lardan kullanılır.

export const AUTH_COOKIE = "access_token";
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
export const AUTH_MOCK = process.env.AUTH_MOCK === "true";

type BackendResult = { ok: boolean; status: number; data: Record<string, unknown> };

// Ferhat'ın adresine (veya sahte moda) istek atar.
export async function callAuthBackend(
  path: "/auth/login" | "/auth/register",
  body: Record<string, unknown>
): Promise<BackendResult> {
  if (AUTH_MOCK) return mockBackend(path, body);

  try {
    const res = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 503, data: { message: "Sunucuya ulaşılamadı. Lütfen sonra tekrar dene." } };
  }
}

// NestJS hata gövdesi: { message: string | string[], statusCode }.
export function errorMessage(data: Record<string, unknown>, fallback: string) {
  const m = data.message;
  if (Array.isArray(m)) return m.join(", ");
  if (typeof m === "string" && m) return m;
  return fallback;
}

// Dönen gövdeden token'ı bulur (alan adı Ferhat'la netleşince sadeleştirilebilir).
export function extractToken(data: Record<string, unknown>): string | undefined {
  const t = data.accessToken ?? data.access_token ?? data.token;
  return typeof t === "string" && t ? t : undefined;
}

// JWT'nin bitiş zamanından çerez ömrünü hesaplar; çözülemezse 7 gün.
function maxAgeFromToken(token: string) {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
    if (typeof payload.exp === "number") {
      return Math.max(0, payload.exp - Math.floor(Date.now() / 1000));
    }
  } catch {}
  return 60 * 60 * 24 * 7;
}

// Token'ı JavaScript'in okuyamayacağı (httpOnly) çereze yazar.
export function setAuthCookie(res: NextResponse, token: string) {
  res.cookies.set(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeFromToken(token),
  });
}

// ---------------- Sahte arka uç (AUTH_MOCK=true) ----------------
// Bellekte tutulur; sunucu yeniden başlayınca kayıtlar silinir. Yalnızca demo/geliştirme için.
const g = globalThis as unknown as { __mockUsers?: Map<string, { name: string; password: string }> };
const mockUsers = (g.__mockUsers ??= new Map([["demo@binary.dev", { name: "Demo", password: "demo1234" }]]));

async function mockBackend(path: string, body: Record<string, unknown>): Promise<BackendResult> {
  await new Promise((r) => setTimeout(r, 400)); // ağ gecikmesi taklidi
  const email = String(body.email ?? "").toLowerCase();
  const password = String(body.password ?? "");

  if (path === "/auth/register") {
    if (mockUsers.has(email)) {
      return { ok: false, status: 409, data: { statusCode: 409, message: "Bu e-posta zaten kayıtlı" } };
    }
    mockUsers.set(email, { name: String(body.name ?? ""), password });
    return { ok: true, status: 201, data: { id: crypto.randomUUID(), email, name: body.name } };
  }

  const user = mockUsers.get(email);
  if (!user || user.password !== password) {
    return { ok: false, status: 401, data: { statusCode: 401, message: "E-posta veya şifre hatalı" } };
  }
  const payload = Buffer.from(
    JSON.stringify({ sub: email, name: user.name, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 })
  ).toString("base64url");
  return { ok: true, status: 200, data: { accessToken: `mock.${payload}.signature` } };
}
