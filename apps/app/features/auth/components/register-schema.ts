// Schema cliente del form /sign-up Paso 1 (R002.C006 · "Crea tu cuenta").
//
// Wizard por fases (2026-06-10): el Paso 1 solo recoge identidad básica
// (nombre completo + email + contraseña). La elección de perfil
// (Deportista/Profesional/Empresa) se traslada al Paso 2 ("¿Cuál es tu
// enfoque?"). Los T&C pasan a aceptación implícita (nota bajo el botón).
//
// Backend valida adicionalmente con zxcvbn ≥60 + email único en RegisterRequest.

import { z } from 'zod';

export const RegisterFormSchema = z.object({
  full_name: z.string().trim().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(128),
});

export type RegisterFormValues = z.infer<typeof RegisterFormSchema>;
