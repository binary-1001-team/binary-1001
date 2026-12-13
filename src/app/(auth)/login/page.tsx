import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";

export const metadata = { title: "Giriş yap" };

// LoginForm adres çubuğundaki ?next= değerini okuduğu için Suspense içinde olmalı.
export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
