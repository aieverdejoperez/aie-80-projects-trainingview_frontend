// Schema cliente del form /register step1.
// Backend valida adicionalmente con zxcvbn ≥60 + email único en RegisterRequest.

import { z } from 'zod';

export const RegisterFormSchema = z
  .object({
    username: z.string().trim().min(3).max(40),
    email: z.string().email(),
    password: z.string().min(8).max(128),
    password_confirm: z.string().min(8).max(128),
    accepted_terms: z.boolean().refine((v) => v === true, { message: 'required' }),
    accepted_privacy: z.boolean().refine((v) => v === true, { message: 'required' }),
    marketing_opt_in: z.boolean().default(false),
  })
  .refine((d) => d.password === d.password_confirm, {
    message: 'mismatch',
    path: ['password_confirm'],
  });

export type RegisterFormValues = z.infer<typeof RegisterFormSchema>;
