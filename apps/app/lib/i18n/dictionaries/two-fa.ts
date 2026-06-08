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

const ca: TwoFaDict = {
  totp: {
    brand_label: 'TrainingView',
    pill: 'Seguretat',
    hero_headline_a: 'Verifica',
    hero_headline_b: 'el teu codi.',
    hero_subhead: "Introdueix el codi de 6 dígits de la teva app d'autenticació.",
    title: 'Verificació en dos passos',
    subtitle: "Introdueix el codi de la teva app d'autenticació.",
    error_default_title: 'La verificació ha fallat',
    attempts_left: 'Et queden {count} intents abans del bloqueig.',
    otp_hint: "Introdueix el codi de 6 dígits de la teva app d'autenticació.",
    submit: 'Verifica el codi',
    use_recovery: 'Fes servir un codi de recuperació',
    cancel: 'Cancel·la',
  },
  recovery: {
    brand_label: 'TrainingView',
    pill: 'Seguretat',
    hero_headline_a: 'Codi de',
    hero_headline_b: 'respatller.',
    hero_subhead:
      "Fes servir un dels codis que vas desar en activar la 2FA. Cadascun és d'un sol ús.",
    title: 'Codi de recuperació',
    subtitle:
      "Fes servir un dels codis de respatller que vas desar en activar la verificació en dos passos. Cada codi és d'un sol ús.",
    code_label: 'Codi de respatller',
    code_hint: 'Sol tenir 8 o més caràcters alfanumèrics.',
    submit: 'Verifica el codi',
    support: 'No trobes els teus codis? Contacta amb suport per restablir l’accés.',
    back_to_totp: '← Torna al codi de l’autenticador',
  },
};

const fr: TwoFaDict = {
  totp: {
    brand_label: 'TrainingView',
    pill: 'Sécurité',
    hero_headline_a: 'Vérifiez',
    hero_headline_b: 'votre code.',
    hero_subhead: "Saisissez le code à 6 chiffres de votre application d'authentification.",
    title: 'Vérification en deux étapes',
    subtitle: "Saisissez le code de votre application d'authentification.",
    error_default_title: 'Échec de la vérification',
    attempts_left: 'Il vous reste {count} tentatives avant le blocage.',
    otp_hint: "Saisissez le code à 6 chiffres de votre application d'authentification.",
    submit: 'Vérifier le code',
    use_recovery: 'Utiliser un code de récupération',
    cancel: 'Annuler',
  },
  recovery: {
    brand_label: 'TrainingView',
    pill: 'Sécurité',
    hero_headline_a: 'Code de',
    hero_headline_b: 'secours.',
    hero_subhead:
      "Utilisez l'un des codes que vous avez enregistrés lors de l'activation de la 2FA. Chacun est à usage unique.",
    title: 'Code de récupération',
    subtitle:
      "Utilisez l'un des codes de secours que vous avez enregistrés lors de l'activation de la vérification en deux étapes. Chaque code est à usage unique.",
    code_label: 'Code de secours',
    code_hint: 'Il comporte généralement 8 caractères alphanumériques ou plus.',
    submit: 'Vérifier le code',
    support: "Vous ne trouvez pas vos codes ? Contactez le support pour rétablir l'accès.",
    back_to_totp: "← Revenir au code de l'authentificateur",
  },
};

const de: TwoFaDict = {
  totp: {
    brand_label: 'TrainingView',
    pill: 'Sicherheit',
    hero_headline_a: 'Bestätige',
    hero_headline_b: 'deinen Code.',
    hero_subhead: 'Gib den 6-stelligen Code aus deiner Authenticator-App ein.',
    title: 'Bestätigung in zwei Schritten',
    subtitle: 'Gib den Code aus deiner Authenticator-App ein.',
    error_default_title: 'Bestätigung fehlgeschlagen',
    attempts_left: 'Dir bleiben {count} Versuche bis zur Sperrung.',
    otp_hint: 'Gib den 6-stelligen Code aus deiner Authenticator-App ein.',
    submit: 'Code bestätigen',
    use_recovery: 'Wiederherstellungscode verwenden',
    cancel: 'Abbrechen',
  },
  recovery: {
    brand_label: 'TrainingView',
    pill: 'Sicherheit',
    hero_headline_a: 'Backup-',
    hero_headline_b: 'Code.',
    hero_subhead:
      'Verwende einen der Codes, die du beim Aktivieren der 2FA gespeichert hast. Jeder ist nur einmal verwendbar.',
    title: 'Wiederherstellungscode',
    subtitle:
      'Verwende einen der Backup-Codes, die du beim Aktivieren der Bestätigung in zwei Schritten gespeichert hast. Jeder Code ist nur einmal verwendbar.',
    code_label: 'Backup-Code',
    code_hint: 'Er hat normalerweise 8 oder mehr alphanumerische Zeichen.',
    submit: 'Code bestätigen',
    support:
      'Du findest deine Codes nicht? Kontaktiere den Support, um den Zugang wiederherzustellen.',
    back_to_totp: '← Zurück zum Authenticator-Code',
  },
};

const it: TwoFaDict = {
  totp: {
    brand_label: 'TrainingView',
    pill: 'Sicurezza',
    hero_headline_a: 'Verifica',
    hero_headline_b: 'il tuo codice.',
    hero_subhead: 'Inserisci il codice a 6 cifre della tua app di autenticazione.',
    title: 'Verifica in due passaggi',
    subtitle: 'Inserisci il codice della tua app di autenticazione.',
    error_default_title: 'Verifica non riuscita',
    attempts_left: 'Ti restano {count} tentativi prima del blocco.',
    otp_hint: 'Inserisci il codice a 6 cifre della tua app di autenticazione.',
    submit: 'Verifica il codice',
    use_recovery: 'Usa un codice di recupero',
    cancel: 'Annulla',
  },
  recovery: {
    brand_label: 'TrainingView',
    pill: 'Sicurezza',
    hero_headline_a: 'Codice di',
    hero_headline_b: 'backup.',
    hero_subhead:
      'Usa uno dei codici che hai salvato quando hai attivato la 2FA. Ciascuno è monouso.',
    title: 'Codice di recupero',
    subtitle:
      'Usa uno dei codici di backup che hai salvato quando hai attivato la verifica in due passaggi. Ogni codice è monouso.',
    code_label: 'Codice di backup',
    code_hint: 'Di solito ha 8 o più caratteri alfanumerici.',
    submit: 'Verifica il codice',
    support: 'Non trovi i tuoi codici? Contatta il supporto per ripristinare l’accesso.',
    back_to_totp: '← Torna al codice dell’autenticatore',
  },
};

const pt: TwoFaDict = {
  totp: {
    brand_label: 'TrainingView',
    pill: 'Segurança',
    hero_headline_a: 'Verifique',
    hero_headline_b: 'o seu código.',
    hero_subhead: 'Introduza o código de 6 dígitos da sua app de autenticação.',
    title: 'Verificação em dois passos',
    subtitle: 'Introduza o código da sua app de autenticação.',
    error_default_title: 'Falha na verificação',
    attempts_left: 'Restam-lhe {count} tentativas antes do bloqueio.',
    otp_hint: 'Introduza o código de 6 dígitos da sua app de autenticação.',
    submit: 'Verificar código',
    use_recovery: 'Usar um código de recuperação',
    cancel: 'Cancelar',
  },
  recovery: {
    brand_label: 'TrainingView',
    pill: 'Segurança',
    hero_headline_a: 'Código de',
    hero_headline_b: 'recuperação.',
    hero_subhead: 'Use um dos códigos que guardou ao ativar a 2FA. Cada um é de utilização única.',
    title: 'Código de recuperação',
    subtitle:
      'Use um dos códigos de recuperação que guardou ao ativar a verificação em dois passos. Cada código é de utilização única.',
    code_label: 'Código de recuperação',
    code_hint: 'Costuma ter 8 ou mais caracteres alfanuméricos.',
    submit: 'Verificar código',
    support: 'Não encontra os seus códigos? Contacte o suporte para restabelecer o acesso.',
    back_to_totp: '← Voltar ao código do autenticador',
  },
};

export const TWO_FA_DICTIONARIES: Record<Locale, TwoFaDict> = {
  es,
  en,
  ca,
  fr,
  de,
  it,
  pt,
};
