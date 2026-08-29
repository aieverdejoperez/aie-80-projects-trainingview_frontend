// Schema cliente del form /sign-up Paso 1 (R002.C006 · "Crea tu cuenta").
//
// Wizard por fases (2026-06-10): el Paso 1 solo recoge identidad básica
// (nombre completo + email + contraseña). La elección de perfil
// (Deportista/Profesional/Empresa) se traslada al Paso 2 ("¿Cuál es tu
// enfoque?"). Los T&C pasan a aceptación implícita (nota bajo el botón).
//
// Backend valida adicionalmente con zxcvbn ≥60 + email único en RegisterRequest.

import { differenceInYears } from 'date-fns';
import { z } from 'zod';

export const RegisterFormSchema = z
  .object({
    full_name: z.string().trim().min(2).max(80),
    email: z.string().email(),
    password: z.string().min(8).max(128),
    confirm_password: z.string().min(1),
    birth_date: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
      message: 'Invalid date',
    }),
    guardian_email: z.string().email().optional().or(z.literal('')),
  })
  .refine((values) => values.password === values.confirm_password, {
    path: ['confirm_password'],
    message: 'passwords_do_not_match',
  })
  .refine(
    (values) => {
      const date = new Date(values.birth_date);
      const age = differenceInYears(new Date(), date);
      if (age >= 14 && age < 18) {
        return !!values.guardian_email && values.guardian_email.length > 0;
      }
      return true;
    },
    {
      path: ['guardian_email'],
      message: 'guardian_email_required_for_minors',
    },
  );

export type RegisterFormValues = z.infer<typeof RegisterFormSchema>;
