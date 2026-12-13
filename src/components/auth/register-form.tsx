"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { FormAlert } from "./form-alert";
import { registerSchema, type RegisterInput } from "@/lib/auth-schemas";
import { authRequest } from "@/lib/api";

const fields: {
  name: FieldPath<RegisterInput>;
  label: string;
  type: string;
  autoComplete: string;
  placeholder?: string;
  hint?: string;
}[] = [
  { name: "name", label: "Ad Soyad", type: "text", autoComplete: "name", placeholder: "Ayşe Yılmaz" },
  { name: "email", label: "E-posta", type: "email", autoComplete: "email", placeholder: "ornek@mail.com" },
  { name: "password", label: "Şifre", type: "password", autoComplete: "new-password", hint: "En az 8 karakter" },
  { name: "passwordConfirm", label: "Şifre (tekrar)", type: "password", autoComplete: "new-password" },
];

export function RegisterForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", passwordConfirm: "" },
  });

  async function onSubmit(values: RegisterInput) {
    setServerError(null);
    try {
      const { loggedIn } = await authRequest("register", values);
      if (loggedIn) {
        router.replace("/dashboard");
        router.refresh();
      } else {
        router.push(`/login?registered=1&email=${encodeURIComponent(values.email)}`);
      }
    } catch (e) {
      setServerError(e instanceof Error ? e.message : "Kayıt olunamadı");
    }
  }

  const submitting = form.formState.isSubmitting;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Kayıt ol</CardTitle>
        <CardDescription>Birkaç bilgiyle hesabını oluştur.</CardDescription>
      </CardHeader>
      <CardContent>
        <form id="register-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <FormAlert message={serverError} />
            {fields.map((f) => (
              <Controller
                key={f.name}
                name={f.name}
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={f.name}>{f.label}</FieldLabel>
                    <Input
                      {...field}
                      id={f.name}
                      type={f.type}
                      autoComplete={f.autoComplete}
                      placeholder={f.placeholder}
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid ? (
                      <FieldError errors={[fieldState.error]} />
                    ) : (
                      f.hint && <FieldDescription>{f.hint}</FieldDescription>
                    )}
                  </Field>
                )}
              />
            ))}
          </FieldGroup>
        </form>
      </CardContent>
      <CardFooter className="flex-col gap-3">
        <Button type="submit" form="register-form" className="w-full" size="lg" disabled={submitting}>
          {submitting && <Loader2 className="animate-spin" />}
          Kayıt ol
        </Button>
        <p className="text-sm text-muted-foreground">
          Zaten hesabın var mı?{" "}
          <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
            Giriş yap
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
