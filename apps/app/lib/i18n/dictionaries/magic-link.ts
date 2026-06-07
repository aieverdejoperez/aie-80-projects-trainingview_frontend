// i18n diccionario MAGIC LINK — keys consumidas por R002 (Magic Link) /auth/login/magic-link.
// Mantener orden y estructura idénticos entre locales para que el typecheck detecte gaps.
//
// `cooldown` lleva el placeholder {seconds} (interpolado en el view con String(cooldownSeconds)).
// `sent_body` lleva el placeholder {email} (interpolado con el email destino).

import type { Locale } from '../locales';

export type MagicLinkDict = {
  hero: {
    badge: string;
    /** aria-label de la línea grande "ACCESO RÁPIDO." */
    headline_top_aria: string;
    headline_top_a: string;
    headline_top_b: string;
    /** aria-label de la línea grande "SIN CONTRASEÑAS." */
    headline_bottom_aria: string;
    headline_bottom_a: string;
    headline_bottom_b: string;
    brand_footer: string;
  };
  brand_aria: string;
  form: {
    title: string;
    subtitle: string;
    email_label: string;
    email_placeholder: string;
    submit: string;
    submit_loading: string;
    trust: string;
    prefer_password: string;
    create_account: string;
    terms_notice: string;
  };
  sent: {
    title: string;
    /** "Te enviamos un enlace mágico a {email}…" */
    body_a: string;
    body_b: string;
    spam_hint: string;
    /** "Reenviar en {seconds}s" */
    resend_cooldown: string;
    resend: string;
    prefer_password: string;
  };
};

const es: MagicLinkDict = {
  hero: {
    badge: 'SECURE ACCESS',
    headline_top_aria: 'ACCESO RÁPIDO.',
    headline_top_a: 'ACCESO',
    headline_top_b: 'RÁPIDO.',
    headline_bottom_aria: 'SIN CONTRASEÑAS.',
    headline_bottom_a: 'SIN',
    headline_bottom_b: 'CONTRASEÑAS.',
    brand_footer: 'TRAININGVIEW PERFORMANCE SYSTEMS',
  },
  brand_aria: 'TrainingView, ir a inicio',
  form: {
    title: 'Entra con un enlace mágico',
    subtitle: 'Escribe tu email y te enviaremos un enlace para acceder sin contraseña.',
    email_label: 'Email',
    email_placeholder: 'tu@email.com',
    submit: 'Enviar enlace mágico',
    submit_loading: 'Enviar enlace mágico…',
    trust: 'Sin contraseñas. Sin riesgos de phishing.',
    prefer_password: 'Prefiero mi contraseña',
    create_account: 'Crear cuenta nueva',
    terms_notice: 'Al continuar aceptas los Términos y la Política de Privacidad',
  },
  sent: {
    title: 'Revisa tu correo',
    body_a: 'Te enviamos un enlace mágico a',
    body_b: '. Ábrelo para entrar — sin contraseñas.',
    spam_hint: '¿No lo ves? Revisa tu carpeta de spam.',
    resend_cooldown: 'Reenviar en {seconds}s',
    resend: 'Reenviar enlace',
    prefer_password: 'Prefiero mi contraseña',
  },
};

const en: MagicLinkDict = {
  hero: {
    badge: 'SECURE ACCESS',
    headline_top_aria: 'FAST ACCESS.',
    headline_top_a: 'FAST',
    headline_top_b: 'ACCESS.',
    headline_bottom_aria: 'NO PASSWORDS.',
    headline_bottom_a: 'NO',
    headline_bottom_b: 'PASSWORDS.',
    brand_footer: 'TRAININGVIEW PERFORMANCE SYSTEMS',
  },
  brand_aria: 'TrainingView, go to home',
  form: {
    title: 'Sign in with a magic link',
    subtitle: 'Enter your email and we will send you a link to sign in without a password.',
    email_label: 'Email',
    email_placeholder: 'you@email.com',
    submit: 'Send magic link',
    submit_loading: 'Send magic link…',
    trust: 'No passwords. No phishing risks.',
    prefer_password: 'I prefer my password',
    create_account: 'Create a new account',
    terms_notice: 'By continuing you accept the Terms and the Privacy Policy',
  },
  sent: {
    title: 'Check your inbox',
    body_a: 'We sent a magic link to',
    body_b: '. Open it to sign in — no passwords.',
    spam_hint: "Can't see it? Check your spam folder.",
    resend_cooldown: 'Resend in {seconds}s',
    resend: 'Resend link',
    prefer_password: 'I prefer my password',
  },
};

// ca/fr/de/it/pt: fallback a inglés hasta tener traducción dedicada.
export const MAGIC_LINK_DICTIONARIES: Record<Locale, MagicLinkDict> = {
  es,
  en,
  ca: en, // TODO i18n
  fr: en, // TODO i18n
  de: en, // TODO i18n
  it: en, // TODO i18n
  pt: en, // TODO i18n
};
