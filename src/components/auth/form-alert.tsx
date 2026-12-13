import { CircleAlert, CircleCheck } from "lucide-react";
import { cn } from "@/lib/utils";

// Formun üstünde sunucu hatası ya da bilgi mesajı gösterir.
export function FormAlert({ message, variant = "error" }: { message?: string | null; variant?: "error" | "success" }) {
  if (!message) return null;
  const Icon = variant === "error" ? CircleAlert : CircleCheck;
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-lg border px-3 py-2 text-sm",
        variant === "error"
          ? "border-destructive/30 bg-destructive/10 text-destructive"
          : "border-emerald-600/30 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400"
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
