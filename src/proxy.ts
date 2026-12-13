import { NextResponse, type NextRequest } from "next/server";

// Her sayfa isteğinden önce çalışır (Next 16'da middleware'in yeni adı "proxy").
// Hızlı kontrol: çerezde süresi dolmamış token var mı? Asıl yetki kontrolünü arka uç yapar.

const AUTH_COOKIE = "access_token";
const AUTH_PAGES = ["/login", "/register"];

function isTokenValid(token: string | undefined) {
  if (!token) return false;
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.exp !== "number" || payload.exp * 1000 > Date.now();
  } catch {
    return true; // JWT biçiminde değilse varlığı yeterli sayılır
  }
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const loggedIn = isTokenValid(request.cookies.get(AUTH_COOKIE)?.value);
  const isAuthPage = AUTH_PAGES.includes(pathname);

  // Giriş yapmış kullanıcı giriş/kayıt sayfasına gelirse panoya
  if (loggedIn && isAuthPage) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Giriş yapmamış kullanıcı korumalı sayfaya gelirse girişe (sonra geri dönmek üzere)
  if (!loggedIn && !isAuthPage) {
    const url = new URL("/login", request.url);
    if (pathname !== "/") url.searchParams.set("next", pathname + search);
    const res = NextResponse.redirect(url);
    res.cookies.delete(AUTH_COOKIE); // süresi dolmuş çerezi temizle
    return res;
  }

  return NextResponse.next();
}

export const config = {
  // API, Next.js iç dosyaları ve statik dosyalar hariç tüm sayfalar
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.[\\w]+$).*)"],
};
