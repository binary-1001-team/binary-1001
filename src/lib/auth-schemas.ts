import { z } from "zod";

// Form kuralları tek yerde. Ferhat'ın DTO'su (Swagger: /api/docs) değişirse burası güncellenir.

export const loginSchema = z.object({
  email: z.email("Geçerli bir e-posta adresi gir"),
  password: z.string().min(8, "Şifre en az 8 karakter olmalı"),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Adın en az 2 karakter olmalı"),
    email: z.email("Geçerli bir e-posta adresi gir"),
    password: z.string().min(8, "Şifre en az 8 karakter olmalı"),
    passwordConfirm: z.string(),
  })
  .refine((v) => v.password === v.passwordConfirm, {
    message: "Şifreler eşleşmiyor",
    path: ["passwordConfirm"],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
