// i18n diccionario TWO-FA — keys consumidas por las pantallas /login/2fa (TOTP)
// y /login/2fa/recovery (códigos de respaldo). Mantener orden y estructura idénticos
// entre locales para que el typecheck detecte gaps.

import type { Locale } from '../locales';

export type TwoFaDict = {
  /** Pantalla /login/2fa — verificación TOTP */
  totp: {
    brand_label: string;
    pill: string;
    /** 1ª línea del hero (lima) — "Confirma". */
    hero_headline_a: string;
    /** 2ª línea del hero (onyx) — "Que eres tú.". */
    hero_headline_b: string;
    hero_subhead: string;
    title: string;
    subtitle: string;
    submit: string;
    paste_code: string;
    recovery_link: string;
    /** Countdown de validez, con placeholder {time} → "Código válido MM:SS". */
    countdown_label: string;
    security_note: string;
    footer_copyright: string;
    footer_links: string;
    error_default_title: string;
    /** "Te quedan {count} intentos antes del bloqueo." */
    attempts_left: string;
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
    hero_headline_a: 'Confirma',
    hero_headline_b: 'Que eres tú.',
    hero_subhead: 'Introduce el código de 6 dígitos de tu app de autenticación.',
    title: 'Introduce tu código',
    subtitle: 'Abre tu app autenticadora e introduce el código de 6 dígitos.',
    submit: 'Verificar y entrar',
    paste_code: 'Pegar código',
    recovery_link: 'Código de respaldo',
    countdown_label: 'Código válido {time}',
    security_note: 'Tus datos están protegidos · 2FA activo desde feb 2026',
    footer_copyright: '© 2026 TrainingView',
    footer_links: 'Privacidad · Términos · Soporte',
    error_default_title: 'Verificación fallida',
    attempts_left: 'Te quedan {count} intentos antes del bloqueo.',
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
    hero_headline_a: 'Confirm',
    hero_headline_b: "It's you.",
    hero_subhead: 'Enter the 6-digit code from your authenticator app.',
    title: 'Enter your code',
    subtitle: 'Open your authenticator app and enter the 6-digit code.',
    submit: 'Verify and sign in',
    paste_code: 'Paste code',
    recovery_link: 'Backup code',
    countdown_label: 'Code valid {time}',
    security_note: 'Your data is protected · 2FA active since Feb 2026',
    footer_copyright: '© 2026 TrainingView',
    footer_links: 'Privacy · Terms · Support',
    error_default_title: 'Verification failed',
    attempts_left: 'You have {count} attempts left before lockout.',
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
    hero_headline_a: 'Confirma',
    hero_headline_b: 'Que ets tu.',
    hero_subhead: "Introdueix el codi de 6 dígits de la teva app d'autenticació.",
    title: 'Introdueix el teu codi',
    subtitle: 'Obre la teva app autenticadora i introdueix el codi de 6 dígits.',
    submit: 'Verifica i entra',
    paste_code: 'Enganxa el codi',
    recovery_link: 'Codi de respatller',
    countdown_label: 'Codi vàlid {time}',
    security_note: 'Les teves dades estan protegides · 2FA actiu des de febr. 2026',
    footer_copyright: '© 2026 TrainingView',
    footer_links: 'Privacitat · Termes · Suport',
    error_default_title: 'La verificació ha fallat',
    attempts_left: 'Et queden {count} intents abans del bloqueig.',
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
    hero_headline_a: 'Confirmez',
    hero_headline_b: "Que c'est vous.",
    hero_subhead: "Saisissez le code à 6 chiffres de votre application d'authentification.",
    title: 'Saisissez votre code',
    subtitle: "Ouvrez votre application d'authentification et saisissez le code à 6 chiffres.",
    submit: 'Vérifier et se connecter',
    paste_code: 'Coller le code',
    recovery_link: 'Code de secours',
    countdown_label: 'Code valide {time}',
    security_note: 'Vos données sont protégées · 2FA actif depuis févr. 2026',
    footer_copyright: '© 2026 TrainingView',
    footer_links: 'Confidentialité · Conditions · Assistance',
    error_default_title: 'Échec de la vérification',
    attempts_left: 'Il vous reste {count} tentatives avant le blocage.',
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
    hero_headline_b: 'Dass du es bist.',
    hero_subhead: 'Gib den 6-stelligen Code aus deiner Authenticator-App ein.',
    title: 'Gib deinen Code ein',
    subtitle: 'Öffne deine Authenticator-App und gib den 6-stelligen Code ein.',
    submit: 'Bestätigen und anmelden',
    paste_code: 'Code einfügen',
    recovery_link: 'Backup-Code',
    countdown_label: 'Code gültig {time}',
    security_note: 'Deine Daten sind geschützt · 2FA aktiv seit Feb. 2026',
    footer_copyright: '© 2026 TrainingView',
    footer_links: 'Datenschutz · Bedingungen · Support',
    error_default_title: 'Bestätigung fehlgeschlagen',
    attempts_left: 'Dir bleiben {count} Versuche bis zur Sperrung.',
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
    hero_headline_a: 'Conferma',
    hero_headline_b: 'Che sei tu.',
    hero_subhead: 'Inserisci il codice a 6 cifre della tua app di autenticazione.',
    title: 'Inserisci il tuo codice',
    subtitle: 'Apri la tua app di autenticazione e inserisci il codice a 6 cifre.',
    submit: 'Verifica ed entra',
    paste_code: 'Incolla il codice',
    recovery_link: 'Codice di backup',
    countdown_label: 'Codice valido {time}',
    security_note: 'I tuoi dati sono protetti · 2FA attivo da feb. 2026',
    footer_copyright: '© 2026 TrainingView',
    footer_links: 'Privacy · Termini · Supporto',
    error_default_title: 'Verifica non riuscita',
    attempts_left: 'Ti restano {count} tentativi prima del blocco.',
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
    hero_headline_a: 'Confirme',
    hero_headline_b: 'Que é você.',
    hero_subhead: 'Introduza o código de 6 dígitos da sua app de autenticação.',
    title: 'Introduza o seu código',
    subtitle: 'Abra a sua app de autenticação e introduza o código de 6 dígitos.',
    submit: 'Verificar e entrar',
    paste_code: 'Colar código',
    recovery_link: 'Código de recuperação',
    countdown_label: 'Código válido {time}',
    security_note: 'Os seus dados estão protegidos · 2FA ativo desde fev. 2026',
    footer_copyright: '© 2026 TrainingView',
    footer_links: 'Privacidade · Termos · Suporte',
    error_default_title: 'Falha na verificação',
    attempts_left: 'Restam-lhe {count} tentativas antes do bloqueio.',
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
