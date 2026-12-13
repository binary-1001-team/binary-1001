import { ThemeToggle } from "@/components/theme-toggle";

// Giriş ve kayıt sayfalarının ortak düzeni: menüsüz, ortalanmış tek kart.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center bg-muted/40 p-4">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="mb-6 flex items-center gap-2 text-lg font-semibold">
        <span className="flex size-8 items-center justify-center rounded-md bg-primary text-sm text-primary-foreground">
          B
        </span>
        Binary
      </div>
      <div className="w-full max-w-sm">{children}</div>
    </div>
  );
}
