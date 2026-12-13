// Tarayıcıdan arka uca giden tüm istekler bu yardımcıdan geçer; TanStack Query'nin queryFn'lerinde kullanılır.
// İstekler /api/backend üzerinden gider: orası çerezdeki giriş token'ını ekleyip
// .env'deki NEXT_PUBLIC_API_URL adresine iletir (bkz. src/app/api/backend/[...path]/route.ts).
// Örnek: useQuery({ queryKey: ["projects"], queryFn: () => apiFetch<Project[]>("/projects") })

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/backend${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const data = await res.json().catch(() => ({}));

  if (res.status === 401 && typeof window !== "undefined") {
    // Oturum süresi dolmuş: giriş sayfasına tam sayfa yenilemeyle gönder (önbellekteki veriler de temizlenir).
    const url = new URL("/login", window.location.origin);
    url.searchParams.set("next", window.location.pathname);
    window.location.assign(url);
  }
  if (!res.ok) {
    const m = data?.message;
    throw new ApiError(res.status, Array.isArray(m) ? m.join(", ") : m || `İstek başarısız (${res.status})`);
  }
  return data as T;
}

// Giriş/kayıt/çıkış için Next.js'in kendi adreslerine (src/app/api/auth) istek atar.
export async function authRequest(path: "login" | "register" | "logout", body?: unknown) {
  const res = await fetch(`/api/auth/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data?.message || "Bir hata oluştu");
  return data as { ok: true; loggedIn?: boolean };
}
