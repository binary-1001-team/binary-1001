import { cookies } from "next/headers";
import { AUTH_COOKIE } from "@/lib/auth-server";

// /api/backend/<yol> → arka uçta /<yol>. Çerezdeki token "Authorization: Bearer" olarak eklenir.
// Token httpOnly olduğu için tarayıcı kodu onu göremez; korumalı istekler buradan geçer.
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

async function forward(request: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  const search = new URL(request.url).search;

  const headers = new Headers({ "Content-Type": request.headers.get("content-type") ?? "application/json" });
  if (token) headers.set("Authorization", `Bearer ${token}`);

  try {
    const res = await fetch(`${API_URL}/${path.join("/")}${search}`, {
      method: request.method,
      headers,
      body: ["GET", "HEAD"].includes(request.method) ? undefined : await request.text(),
      cache: "no-store",
    });
    return new Response(res.body, {
      status: res.status,
      headers: { "Content-Type": res.headers.get("content-type") ?? "application/json" },
    });
  } catch {
    return Response.json({ message: "Sunucuya ulaşılamadı" }, { status: 503 });
  }
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
