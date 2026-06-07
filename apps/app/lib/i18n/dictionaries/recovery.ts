// i18n diccionario RECOVERY — keys consumidas por las pantallas de recuperación
// de contraseña: recovery-request-view (R01.C16) + recovery-confirm-view (R01.C17).
// Mantener orden y estructura idénticos entre locales para que el typecheck detecte gaps.

import type { Locale } from '../locales';

export type RecoveryDict = {
  hero: {
    eyebrow: string;
    brand_aria: string;
  };
  request: {
    hero_headline_a: string;
    hero_headline_b: string;
    hero_lead: string;
    title: string;
    subtitle: string;
    server_error_title: string;
    email_label: string;
    email_hint: string;
    submit: string;
    back_to_login: string;
  };
  confirm: {
    hero_headline_a: string;
    hero_headline_b: string;
    hero_lead: string;
    title: string;
    subtitle: string;
    email_label: string;
    temp_label: string;
    temp_hint: string;
    new_label: string;
    new_hint: string;
    strength_prefix: string;
    strength_suffix: string;
    confirm_label: string;
    submit: string;
    back: string;
  };
};

const es: RecoveryDict = {
  hero: {
    eyebrow: 'Performance',
    brand_aria: 'TrainingView, ir a inicio',
  },
  request: {
    hero_headline_a: 'Recupera',
    hero_headline_b: 'tu acceso.',
    hero_lead: 'Te enviamos una contraseña temporal por email para que puedas restablecerla.',
    title: 'Recuperar contraseña',
    subtitle: 'Te enviaremos una contraseña temporal por email para que puedas cambiarla.',
    server_error_title: 'No hemos podido enviar el correo',
    email_label: 'Email',
    email_hint: 'Te enviaremos una contraseña temporal para validar el cambio.',
    submit: 'Enviar contraseña temporal',
    back_to_login: '← Volver a iniciar sesión',
  },
  confirm: {
    hero_headline_a: 'Nueva',
    hero_headline_b: 'contraseña.',
    hero_lead: 'Introduce la contraseña temporal que te hemos enviado y elige una nueva.',
    title: 'Establecer nueva contraseña',
    subtitle: 'Introduce la contraseña temporal que te hemos enviado y elige una nueva.',
    email_label: 'Email',
    temp_label: 'Contraseña temporal',
    temp_hint: 'Es la clave que te hemos enviado por email.',
    new_label: 'Nueva contraseña',
    new_hint: 'Mínimo 8 caracteres.',
    strength_prefix: 'Fortaleza actual:',
    strength_suffix: 'caracteres',
    confirm_label: 'Confirma la contraseña',
    submit: 'Cambiar contraseña',
    back: '← Volver',
  },
};

const en: RecoveryDict = {
  hero: {
    eyebrow: 'Performance',
    brand_aria: 'TrainingView, go to home',
  },
  request: {
    hero_headline_a: 'Recover',
    hero_headline_b: 'your access.',
    hero_lead: 'We will send you a temporary password by email so you can reset it.',
    title: 'Reset password',
    subtitle: 'We will send you a temporary password by email so you can change it.',
    server_error_title: "We couldn't send the email",
    email_label: 'Email',
    email_hint: 'We will send you a temporary password to validate the change.',
    submit: 'Send temporary password',
    back_to_login: '← Back to sign in',
  },
  confirm: {
    hero_headline_a: 'New',
    hero_headline_b: 'password.',
    hero_lead: 'Enter the temporary password we sent you and choose a new one.',
    title: 'Set a new password',
    subtitle: 'Enter the temporary password we sent you and choose a new one.',
    email_label: 'Email',
    temp_label: 'Temporary password',
    temp_hint: 'It is the password we sent you by email.',
    new_label: 'New password',
    new_hint: 'At least 8 characters.',
    strength_prefix: 'Current strength:',
    strength_suffix: 'characters',
    confirm_label: 'Confirm password',
    submit: 'Change password',
    back: '← Back',
  },
};

// TODO i18n: traducir ca/fr/de/it/pt (fallback en)
export const RECOVERY_DICTIONARIES: Record<Locale, RecoveryDict> = {
  es,
  en,
  ca: en,
  fr: en,
  de: en,
  it: en,
  pt: en,
};
