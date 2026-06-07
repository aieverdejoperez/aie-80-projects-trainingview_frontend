// i18n diccionario TWO-FA — keys consumidas por las pantallas /login/2fa (TOTP)
// y /login/2fa/recovery (códigos de respaldo). Mantener orden y estructura idénticos
// entre locales para que el typecheck detecte gaps.

import type { Locale } from '../locales';

export type TwoFaDict = {
  /** Pantalla /login/2fa — verificación TOTP */
  totp: {
    brand_label: string;
    pill: string;
    hero_headline_a: string;
    hero_headline_b: string;
    hero_subhead: string;
    title: string;
    subtitle: string;
    error_default_title: string;
    /** "Te quedan {count} intentos antes del bloqueo." */
    attempts_left: string;
    otp_hint: string;
    submit: string;
    use_recovery: string;
    cancel: string;
  };
  /** Pantalla /login/2fa/recovery — códigos de respaldo */
  recovery: {
    brand_label: string;
    pill: string;
    hero_headline_a: string;
    hero_headline_b: string;
    hero_subhead: string;
    title: string;
    subtitle: string;
    code_label: string;
    code_hint: string;
    submit: string;
    support: string;
    back_to_totp: string;
  };
};

const es: TwoFaDict = {
  totp: {
    brand_label: 'TrainingView',
    pill: 'Seguridad',
    hero_headline_a: 'Verifica',
    hero_headline_b: 'tu código.',
    hero_subhead: 'Introduce el código de 6 dígitos de tu app de autenticación.',
    title: 'Verificación en dos pasos',
    subtitle: 'Introduce el código de tu app de autenticación.',
    error_default_title: 'Verificación fallida',
    attempts_left: 'Te quedan {count} intentos antes del bloqueo.',
    otp_hint: 'Introduce el código de 6 dígitos de tu app de autenticación.',
    submit: 'Verificar código',
    use_recovery: 'Usar código de recuperación',
    cancel: 'Cancelar',
  },
  recovery: {
    brand_label: 'TrainingView',
    pill: 'Seguridad',
    hero_headline_a: 'Código de',
    hero_headline_b: 'respaldo.',
    hero_subhead:
      'Usa uno de los códigos que guardaste al activar 2FA. Cada uno es de un solo uso.',
    title: 'Código de recuperación',
    subtitle:
      'Usa uno de los códigos de respaldo que guardaste al activar la verificación en dos pasos. Cada código es de un solo uso.',
    code_label: 'Código de respaldo',
    code_hint: 'Suele tener 8 o más caracteres alfanuméricos.',
    submit: 'Verificar código',
    support: '¿No encuentras tus códigos? Contacta con soporte para restablecer el acceso.',
    back_to_totp: '← Volver al código del autenticador',
  },
};

const en: TwoFaDict = {
  totp: {
    brand_label: 'TrainingView',
    pill: 'Security',
    hero_headline_a: 'Verify',
    hero_headline_b: 'your code.',
    hero_subhead: 'Enter the 6-digit code from your authenticator app.',
    title: 'Two-step verification',
    subtitle: 'Enter the code from your authenticator app.',
    error_default_title: 'Verification failed',
    attempts_left: 'You have {count} attempts left before lockout.',
    otp_hint: 'Enter the 6-digit code from your authenticator app.',
    submit: 'Verify code',
    use_recovery: 'Use a recovery code',
    cancel: 'Cancel',
  },
  recovery: {
    brand_label: 'TrainingView',
    pill: 'Security',
    hero_headline_a: 'Backup',
    hero_headline_b: 'code.',
    hero_subhead: 'Use one of the codes you saved when you enabled 2FA. Each one is single-use.',
    title: 'Recovery code',
    subtitle:
      'Use one of the backup codes you saved when you enabled two-step verification. Each code is single-use.',
    code_label: 'Backup code',
    code_hint: 'It usually has 8 or more alphanumeric characters.',
    submit: 'Verify code',
    support: "Can't find your codes? Contact support to restore access.",
    back_to_totp: '← Back to authenticator code',
  },
};

// TODO i18n: ca/fr/de/it/pt usan el fallback en. Traducir cuando haya copy aprobado.
export const TWO_FA_DICTIONARIES: Record<Locale, TwoFaDict> = {
  es,
  en,
  ca: en,
  fr: en,
  de: en,
  it: en,
  pt: en,
};
