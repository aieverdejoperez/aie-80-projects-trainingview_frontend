// i18n diccionario AUTH — keys consumidas por R002.C001 (Login) + flujos circundantes.
// Mantener orden y estructura idénticos entre locales para que el typecheck detecte gaps.

import type { Locale } from '../locales';

export type AuthDict = {
  topbar: {
    no_account: string;
    register_cta: string;
    locale_label: string;
  };
  brand_panel: {
    eyebrow: string;
    headline_a: string;
    headline_b: string;
    headline_c: string;
    subhead: string;
    bullet_siku: string;
    bullet_scope: string;
    bullet_trainlink: string;
  };
  card: {
    title: string;
    subtitle: string;
    intent_athlete: string;
    intent_pro: string;
    intent_business: string;
    sso_google: string;
    sso_apple: string;
    sso_microsoft: string;
    divider: string;
    email_label: string;
    email_placeholder: string;
    email_invalid: string;
    password_label: string;
    password_placeholder: string;
    password_required: string;
    show_password: string;
    hide_password: string;
    remember: string;
    forgot: string;
    submit: string;
    submit_loading: string;
    no_account_q: string;
    register_link: string;
    magic_link_q: string;
    magic_link_cta: string;
  };
  errors: {
    invalid_credentials_title: string;
    invalid_credentials_body: string;
    blocked_title: string;
    blocked_body: string;
    generic_title: string;
    generic_body: string;
    technical_body: string;
  };
  sso: {
    /** "Validando tu acceso…" (frame Figma 9397:82) */
    verifying_title: string;
    verifying_subtitle: string;
    /** Línea de estado con spinner: "Comprobando con {provider}…" */
    verifying_status: string;
    /** "No tenemos una cuenta con {provider}" */
    no_account_title: string;
    /** "El email {email} no tiene cuenta. ¿Quieres crearla?" */
    no_account_body: string;
    no_account_email_label: string;
    /** "Crear cuenta con {provider}" */
    no_account_create_cta: string;
    no_account_back: string;
    error_title: string;
    error_oauth_failed: string;
    error_state_mismatch: string;
    error_token_expired: string;
    error_provider_unavailable: string;
    /** Figma 9397:164 — cerró el popup del proveedor (recuperable). */
    error_access_cancelled: string;
    /** Figma 9397:209 — rechazó los permisos de nombre/email. */
    error_permissions_denied: string;
    back_to_login: string;
    /** Footer del shell SSO (caption seguridad + enlaces legales). */
    footer_security: string;
    footer_links: string;
  };
  /** Copy de la view de login (branding v2) que el container no interpola. */
  login_view: {
    nav_aria_home: string; // aria-label logo "TrainingView, ir a inicio"
    hero_a: string; // "Supera"
    hero_b: string; // "tus"
    hero_c: string; // "límites"
    email_placeholder: string; // "usuario@trainingview.com"
    divider_aria: string; // aria-label divider "o continúa con"
  };
  /** Copy de la view del callback SSO (branding v2) que el container no interpola. */
  sso_view: {
    nav_aria_home: string; // aria-label logo "TrainingView, ir a inicio"
  };
};

const es: AuthDict = {
  topbar: {
    no_account: '¿Aún no tienes cuenta?',
    register_cta: 'Regístrate',
    locale_label: 'Cambiar idioma',
  },
  brand_panel: {
    eyebrow: 'PLATAFORMA DEPORTIVA PROFESIONAL',
    headline_a: 'Entrena.',
    headline_b: 'Analiza.',
    headline_c: 'Conecta.',
    subhead:
      'El ecosistema profesional que unifica planificación, registro, análisis y marketplace en una sola plataforma.',
    bullet_siku: 'SIKU AI · asistente multi-agente',
    bullet_scope: '8 deportes · 11 roles · 63 tablas',
    bullet_trainlink: 'Train-Link · marketplace profesional',
  },
  card: {
    title: 'Bienvenido de nuevo',
    subtitle: 'Accede a tu plan, sesiones y datos',
    intent_athlete: 'Deportista',
    intent_pro: 'Profesional',
    intent_business: 'Empresa',
    sso_google: 'Continuar con Google',
    sso_apple: 'Continuar con Apple',
    sso_microsoft: 'Continuar con Microsoft',
    divider: 'o continúa con email',
    email_label: 'Email',
    email_placeholder: 'tu@email.com',
    email_invalid: 'Introduce un email válido.',
    password_label: 'Contraseña',
    password_placeholder: 'Mínimo 8 caracteres',
    password_required: 'La contraseña no puede estar vacía.',
    show_password: 'Mostrar contraseña',
    hide_password: 'Ocultar contraseña',
    remember: 'Recordarme',
    forgot: '¿Olvidaste tu contraseña?',
    submit: 'Iniciar sesión',
    submit_loading: 'Entrando…',
    no_account_q: '¿No tienes cuenta?',
    register_link: 'Regístrate',
    magic_link_q: '¿Prefieres entrar sin contraseña?',
    magic_link_cta: 'Recibe un enlace por email',
  },
  errors: {
    invalid_credentials_title: 'Credenciales incorrectas',
    invalid_credentials_body: 'El email o la contraseña no son correctos. Inténtalo de nuevo.',
    blocked_title: 'Cuenta bloqueada temporalmente',
    blocked_body: 'Demasiados intentos. Espera 15 minutos o recupera tu contraseña.',
    generic_title: 'No hemos podido iniciar sesión',
    generic_body: 'Algo ha fallado. Prueba de nuevo en unos segundos.',
    technical_body:
      'Tenemos problemas técnicos y estamos solucionándolo. Por favor, inténtalo más tarde.',
  },
  sso: {
    verifying_title: 'Validando tu acceso…',
    verifying_subtitle:
      'Volviste de {provider}. Estamos comprobando tu identidad y preparando tu sesión.',
    verifying_status: 'Comprobando con {provider}…',
    no_account_title: 'No encontramos tu cuenta',
    no_account_body:
      'No hay ninguna cuenta de TrainingView vinculada a este email. ¿Quieres crear una con {provider}?',
    no_account_email_label: 'Email de {provider}',
    no_account_create_cta: 'Crear cuenta con {provider}',
    no_account_back: 'Probar con otro método',
    error_title: 'No hemos podido iniciar sesión',
    error_oauth_failed: 'La autenticación con {provider} ha fallado. Intenta de nuevo.',
    error_state_mismatch: 'La sesión ha expirado por seguridad. Vuelve a intentarlo.',
    error_token_expired: 'El enlace de verificación ha caducado. Vuelve a intentarlo.',
    error_provider_unavailable: '{provider} no está disponible ahora. Prueba con otro método.',
    error_access_cancelled:
      'Cerraste la ventana de {provider} antes de terminar. No pasa nada, puedes intentarlo otra vez.',
    error_permissions_denied:
      'Para crear tu cuenta necesitamos tu nombre y tu email. Acéptalos en {provider} o entra con email.',
    back_to_login: 'Volver al inicio de sesión',
    footer_security: 'OAuth 2.0 · cifrado TLS',
    footer_links: 'Privacidad · Términos · Soporte',
  },
  login_view: {
    nav_aria_home: 'TrainingView, ir a inicio',
    hero_a: 'Supera',
    hero_b: 'tus',
    hero_c: 'límites',
    email_placeholder: 'usuario@trainingview.com',
    divider_aria: 'o continúa con',
  },
  sso_view: {
    nav_aria_home: 'TrainingView, ir a inicio',
  },
};

const en: AuthDict = {
  topbar: {
    no_account: "Don't have an account yet?",
    register_cta: 'Sign up',
    locale_label: 'Change language',
  },
  brand_panel: {
    eyebrow: 'PROFESSIONAL SPORTS PLATFORM',
    headline_a: 'Train.',
    headline_b: 'Analyse.',
    headline_c: 'Connect.',
    subhead:
      'The professional ecosystem that unifies planning, tracking, analytics and marketplace in a single platform.',
    bullet_siku: 'SIKU AI · multi-agent assistant',
    bullet_scope: '8 sports · 11 roles · 63 tables',
    bullet_trainlink: 'Train-Link · professional marketplace',
  },
  card: {
    title: 'Welcome back',
    subtitle: 'Access your plan, sessions and data',
    intent_athlete: 'Athlete',
    intent_pro: 'Professional',
    intent_business: 'Business',
    sso_google: 'Continue with Google',
    sso_apple: 'Continue with Apple',
    sso_microsoft: 'Continue with Microsoft',
    divider: 'or continue with email',
    email_label: 'Email',
    email_placeholder: 'you@email.com',
    email_invalid: 'Enter a valid email address.',
    password_label: 'Password',
    password_placeholder: 'At least 8 characters',
    password_required: 'Password is required.',
    show_password: 'Show password',
    hide_password: 'Hide password',
    remember: 'Remember me',
    forgot: 'Forgot your password?',
    submit: 'Sign in',
    submit_loading: 'Signing in…',
    no_account_q: "Don't have an account?",
    register_link: 'Sign up',
    magic_link_q: 'Prefer to sign in without a password?',
    magic_link_cta: 'Get a magic link by email',
  },
  errors: {
    invalid_credentials_title: 'Wrong credentials',
    invalid_credentials_body: 'The email or password is incorrect. Please try again.',
    blocked_title: 'Account temporarily locked',
    blocked_body: 'Too many attempts. Wait 15 minutes or reset your password.',
    generic_title: "Couldn't sign you in",
    generic_body: 'Something went wrong. Please try again in a few seconds.',
    technical_body:
      'We are experiencing technical issues and are working on it. Please try again later.',
  },
  sso: {
    verifying_title: 'Validating your access…',
    verifying_subtitle:
      "You're back from {provider}. We're checking your identity and preparing your session.",
    verifying_status: 'Checking with {provider}…',
    no_account_title: 'We couldn’t find your account',
    no_account_body:
      'No TrainingView account is linked to this email. Want to create one with {provider}?',
    no_account_email_label: '{provider} email',
    no_account_create_cta: 'Create account with {provider}',
    no_account_back: 'Try another method',
    error_title: 'We couldn’t sign you in',
    error_oauth_failed: 'Authentication with {provider} failed. Please try again.',
    error_state_mismatch: 'The session expired for security. Please try again.',
    error_token_expired: 'The verification link expired. Please try again.',
    error_provider_unavailable: '{provider} is unavailable right now. Try another method.',
    error_access_cancelled:
      'You closed the {provider} window before finishing. No problem, you can try again.',
    error_permissions_denied:
      'To create your account we need your name and email. Accept them in {provider} or sign in with email.',
    back_to_login: 'Back to sign in',
    footer_security: 'OAuth 2.0 · TLS encryption',
    footer_links: 'Privacy · Terms · Support',
  },
  login_view: {
    nav_aria_home: 'TrainingView, ir a inicio',
    hero_a: 'Supera',
    hero_b: 'tus',
    hero_c: 'límites',
    email_placeholder: 'usuario@trainingview.com',
    divider_aria: 'o continúa con',
  },
  sso_view: {
    nav_aria_home: 'TrainingView, ir a inicio',
  },
};

const ca: AuthDict = {
  topbar: {
    no_account: 'Encara no tens compte?',
    register_cta: 'Registra’t',
    locale_label: 'Canviar idioma',
  },
  brand_panel: {
    eyebrow: 'PLATAFORMA ESPORTIVA PROFESSIONAL',
    headline_a: 'Entrena.',
    headline_b: 'Analitza.',
    headline_c: 'Connecta.',
    subhead:
      "L'ecosistema professional que unifica planificació, registre, anàlisi i marketplace en una sola plataforma.",
    bullet_siku: 'SIKU AI · assistent multi-agent',
    bullet_scope: '8 esports · 11 rols · 63 taules',
    bullet_trainlink: 'Train-Link · marketplace professional',
  },
  card: {
    title: 'Et donem la benvinguda',
    subtitle: 'Accedeix al teu pla, sessions i dades',
    intent_athlete: 'Esportista',
    intent_pro: 'Professional',
    intent_business: 'Empresa',
    sso_google: 'Continuar amb Google',
    sso_apple: 'Continuar amb Apple',
    sso_microsoft: 'Continuar amb Microsoft',
    divider: 'o continua amb email',
    email_label: 'Email',
    email_placeholder: 'tu@email.com',
    email_invalid: 'Introdueix un email vàlid.',
    password_label: 'Contrasenya',
    password_placeholder: 'Mínim 8 caràcters',
    password_required: 'La contrasenya no pot estar buida.',
    show_password: 'Mostrar contrasenya',
    hide_password: 'Amagar contrasenya',
    remember: 'Recorda’m',
    forgot: 'Has oblidat la contrasenya?',
    submit: 'Inicia sessió',
    submit_loading: 'Entrant…',
    no_account_q: 'No tens compte?',
    register_link: 'Registra’t',
    magic_link_q: 'Prefereixes entrar sense contrasenya?',
    magic_link_cta: 'Rep un enllaç per email',
  },
  errors: {
    invalid_credentials_title: 'Credencials incorrectes',
    invalid_credentials_body: "L'email o la contrasenya no són correctes. Torna-ho a provar.",
    blocked_title: 'Compte bloquejat temporalment',
    blocked_body: 'Massa intents. Espera 15 minuts o recupera la contrasenya.',
    generic_title: 'No hem pogut iniciar sessió',
    generic_body: 'Quelcom ha fallat. Prova-ho en uns segons.',
    technical_body:
      'Tenim problemes tècnics i ho estem solucionant. Si us plau, torna-ho a intentar més tard.',
  },
  sso: {
    verifying_title: 'Validant el teu accés…',
    verifying_subtitle:
      'Has tornat de {provider}. Estem comprovant la teva identitat i preparant la teva sessió.',
    verifying_status: 'Comprovant amb {provider}…',
    no_account_title: 'No hem trobat el teu compte',
    no_account_body:
      'No hi ha cap compte de TrainingView amb aquest email. Vols crear-ne un amb {provider}?',
    no_account_email_label: 'Email de {provider}',
    no_account_create_cta: 'Crear compte amb {provider}',
    no_account_back: 'Prova un altre mètode',
    error_title: 'No hem pogut iniciar sessió',
    error_oauth_failed: 'L’autenticació amb {provider} ha fallat. Torna-ho a provar.',
    error_state_mismatch: 'La sessió ha caducat per seguretat. Torna-ho a provar.',
    error_token_expired: 'L’enllaç de verificació ha caducat. Torna-ho a provar.',
    error_provider_unavailable: '{provider} no està disponible ara. Prova un altre mètode.',
    error_access_cancelled:
      "Has tancat la finestra de {provider} abans d'acabar. No passa res, ho pots tornar a provar.",
    error_permissions_denied:
      "Per crear el teu compte necessitem el teu nom i el teu email. Accepta'ls a {provider} o entra amb email.",
    back_to_login: 'Tornar a l’inici de sessió',
    footer_security: 'OAuth 2.0 · xifratge TLS',
    footer_links: 'Privacitat · Termes · Suport',
  },
  login_view: {
    nav_aria_home: 'TrainingView, ir a inicio',
    hero_a: 'Supera',
    hero_b: 'tus',
    hero_c: 'límites',
    email_placeholder: 'usuario@trainingview.com',
    divider_aria: 'o continúa con',
  },
  sso_view: {
    nav_aria_home: 'TrainingView, ir a inicio',
  },
};

const fr: AuthDict = {
  topbar: {
    no_account: "Vous n'avez pas encore de compte ?",
    register_cta: "S'inscrire",
    locale_label: 'Changer la langue',
  },
  brand_panel: {
    eyebrow: 'PLATEFORME SPORTIVE PROFESSIONNELLE',
    headline_a: 'Entraîne.',
    headline_b: 'Analyse.',
    headline_c: 'Connecte.',
    subhead:
      "L'écosystème professionnel qui unifie planification, suivi, analyse et marketplace sur une seule plateforme.",
    bullet_siku: 'SIKU AI · assistant multi-agents',
    bullet_scope: '8 sports · 11 rôles · 63 tables',
    bullet_trainlink: 'Train-Link · marketplace professionnel',
  },
  card: {
    title: 'Bon retour',
    subtitle: 'Accédez à votre plan, vos séances et vos données',
    intent_athlete: 'Sportif·ve',
    intent_pro: 'Professionnel',
    intent_business: 'Entreprise',
    sso_google: 'Continuer avec Google',
    sso_apple: 'Continuer avec Apple',
    sso_microsoft: 'Continuer avec Microsoft',
    divider: 'ou continuer avec email',
    email_label: 'Email',
    email_placeholder: 'vous@email.com',
    email_invalid: 'Saisissez un email valide.',
    password_label: 'Mot de passe',
    password_placeholder: '8 caractères minimum',
    password_required: 'Le mot de passe est requis.',
    show_password: 'Afficher le mot de passe',
    hide_password: 'Masquer le mot de passe',
    remember: 'Se souvenir de moi',
    forgot: 'Mot de passe oublié ?',
    submit: 'Se connecter',
    submit_loading: 'Connexion…',
    no_account_q: 'Pas encore de compte ?',
    register_link: "S'inscrire",
    magic_link_q: 'Préférez-vous vous connecter sans mot de passe ?',
    magic_link_cta: 'Recevoir un lien par email',
  },
  errors: {
    invalid_credentials_title: 'Identifiants incorrects',
    invalid_credentials_body: "L'email ou le mot de passe est incorrect. Réessayez.",
    blocked_title: 'Compte temporairement bloqué',
    blocked_body: 'Trop de tentatives. Patientez 15 minutes ou réinitialisez votre mot de passe.',
    generic_title: 'Connexion impossible',
    generic_body: 'Une erreur est survenue. Réessayez dans quelques secondes.',
    technical_body:
      'Nous rencontrons des problèmes techniques et sommes en train de les résoudre. Veuillez réessayer plus tard.',
  },
  sso: {
    verifying_title: 'Validation de votre accès…',
    verifying_subtitle:
      'Vous revenez de {provider}. Nous vérifions votre identité et préparons votre session.',
    verifying_status: 'Vérification avec {provider}…',
    no_account_title: 'Aucun compte trouvé',
    no_account_body:
      'Aucun compte TrainingView lié à cet email. Voulez-vous en créer un avec {provider} ?',
    no_account_email_label: 'Email {provider}',
    no_account_create_cta: 'Créer un compte avec {provider}',
    no_account_back: 'Essayer une autre méthode',
    error_title: 'Connexion impossible',
    error_oauth_failed: 'L’authentification avec {provider} a échoué. Réessayez.',
    error_state_mismatch: 'La session a expiré pour des raisons de sécurité. Réessayez.',
    error_token_expired: 'Le lien de vérification a expiré. Réessayez.',
    error_provider_unavailable: '{provider} est indisponible. Essayez une autre méthode.',
    error_access_cancelled:
      'Vous avez fermé la fenêtre {provider} avant la fin. Pas de souci, réessayez.',
    error_permissions_denied:
      'Pour créer votre compte, nous avons besoin de votre nom et e-mail. Acceptez-les sur {provider} ou connectez-vous par e-mail.',
    back_to_login: 'Retour à la connexion',
    footer_security: 'OAuth 2.0 · chiffrement TLS',
    footer_links: 'Confidentialité · Conditions · Assistance',
  },
  login_view: {
    nav_aria_home: 'TrainingView, ir a inicio',
    hero_a: 'Supera',
    hero_b: 'tus',
    hero_c: 'límites',
    email_placeholder: 'usuario@trainingview.com',
    divider_aria: 'o continúa con',
  },
  sso_view: {
    nav_aria_home: 'TrainingView, ir a inicio',
  },
};

const de: AuthDict = {
  topbar: {
    no_account: 'Noch keinen Account?',
    register_cta: 'Registrieren',
    locale_label: 'Sprache wechseln',
  },
  brand_panel: {
    eyebrow: 'PROFESSIONELLE SPORTPLATTFORM',
    headline_a: 'Trainiere.',
    headline_b: 'Analysiere.',
    headline_c: 'Verbinde.',
    subhead:
      'Das professionelle Ökosystem, das Planung, Tracking, Analyse und Marketplace auf einer Plattform vereint.',
    bullet_siku: 'SIKU AI · Multi-Agent-Assistent',
    bullet_scope: '8 Sportarten · 11 Rollen · 63 Tabellen',
    bullet_trainlink: 'Train-Link · professioneller Marketplace',
  },
  card: {
    title: 'Willkommen zurück',
    subtitle: 'Zugriff auf deinen Plan, Sessions und Daten',
    intent_athlete: 'Athlet',
    intent_pro: 'Profi',
    intent_business: 'Unternehmen',
    sso_google: 'Mit Google fortfahren',
    sso_apple: 'Mit Apple fortfahren',
    sso_microsoft: 'Mit Microsoft fortfahren',
    divider: 'oder mit E-Mail fortfahren',
    email_label: 'E-Mail',
    email_placeholder: 'du@email.com',
    email_invalid: 'Gib eine gültige E-Mail ein.',
    password_label: 'Passwort',
    password_placeholder: 'Mindestens 8 Zeichen',
    password_required: 'Passwort ist erforderlich.',
    show_password: 'Passwort anzeigen',
    hide_password: 'Passwort ausblenden',
    remember: 'Angemeldet bleiben',
    forgot: 'Passwort vergessen?',
    submit: 'Anmelden',
    submit_loading: 'Anmelden…',
    no_account_q: 'Noch keinen Account?',
    register_link: 'Registrieren',
    magic_link_q: 'Lieber ohne Passwort anmelden?',
    magic_link_cta: 'Magic Link per E-Mail erhalten',
  },
  errors: {
    invalid_credentials_title: 'Falsche Anmeldedaten',
    invalid_credentials_body: 'E-Mail oder Passwort ist falsch. Bitte erneut versuchen.',
    blocked_title: 'Account vorübergehend gesperrt',
    blocked_body: 'Zu viele Versuche. Warte 15 Minuten oder setze dein Passwort zurück.',
    generic_title: 'Anmeldung nicht möglich',
    generic_body: 'Etwas ist schiefgelaufen. Bitte in wenigen Sekunden erneut versuchen.',
    technical_body:
      'Wir haben technische Probleme und arbeiten an einer Lösung. Bitte versuchen Sie es später noch einmal.',
  },
  sso: {
    verifying_title: 'Zugang wird geprüft…',
    verifying_subtitle:
      'Du kommst von {provider} zurück. Wir prüfen deine Identität und bereiten deine Sitzung vor.',
    verifying_status: 'Prüfung mit {provider}…',
    no_account_title: 'Account nicht gefunden',
    no_account_body:
      'Kein TrainingView-Account mit dieser E-Mail. Möchtest du einen mit {provider} erstellen?',
    no_account_email_label: '{provider}-E-Mail',
    no_account_create_cta: 'Account mit {provider} erstellen',
    no_account_back: 'Andere Methode versuchen',
    error_title: 'Anmeldung nicht möglich',
    error_oauth_failed: 'Authentifizierung mit {provider} fehlgeschlagen. Erneut versuchen.',
    error_state_mismatch: 'Die Sitzung ist aus Sicherheitsgründen abgelaufen. Erneut versuchen.',
    error_token_expired: 'Der Verifizierungslink ist abgelaufen. Erneut versuchen.',
    error_provider_unavailable: '{provider} ist nicht verfügbar. Andere Methode versuchen.',
    error_access_cancelled:
      'Du hast das {provider}-Fenster vor dem Ende geschlossen. Kein Problem, versuch es nochmal.',
    error_permissions_denied:
      'Für dein Konto brauchen wir deinen Namen und deine E-Mail. Akzeptiere sie bei {provider} oder melde dich per E-Mail an.',
    back_to_login: 'Zurück zur Anmeldung',
    footer_security: 'OAuth 2.0 · TLS-Verschlüsselung',
    footer_links: 'Datenschutz · Bedingungen · Support',
  },
  login_view: {
    nav_aria_home: 'TrainingView, ir a inicio',
    hero_a: 'Supera',
    hero_b: 'tus',
    hero_c: 'límites',
    email_placeholder: 'usuario@trainingview.com',
    divider_aria: 'o continúa con',
  },
  sso_view: {
    nav_aria_home: 'TrainingView, ir a inicio',
  },
};

const it: AuthDict = {
  topbar: {
    no_account: 'Non hai ancora un account?',
    register_cta: 'Registrati',
    locale_label: 'Cambia lingua',
  },
  brand_panel: {
    eyebrow: 'PIATTAFORMA SPORTIVA PROFESSIONALE',
    headline_a: 'Allenati.',
    headline_b: 'Analizza.',
    headline_c: 'Connettiti.',
    subhead:
      "L'ecosistema professionale che unifica pianificazione, registro, analisi e marketplace in un'unica piattaforma.",
    bullet_siku: 'SIKU AI · assistente multi-agente',
    bullet_scope: '8 sport · 11 ruoli · 63 tabelle',
    bullet_trainlink: 'Train-Link · marketplace professionale',
  },
  card: {
    title: 'Bentornato',
    subtitle: 'Accedi al tuo piano, sessioni e dati',
    intent_athlete: 'Atleta',
    intent_pro: 'Professionista',
    intent_business: 'Azienda',
    sso_google: 'Continua con Google',
    sso_apple: 'Continua con Apple',
    sso_microsoft: 'Continua con Microsoft',
    divider: 'oppure continua con email',
    email_label: 'Email',
    email_placeholder: 'tu@email.com',
    email_invalid: 'Inserisci un email valida.',
    password_label: 'Password',
    password_placeholder: 'Minimo 8 caratteri',
    password_required: 'La password è obbligatoria.',
    show_password: 'Mostra password',
    hide_password: 'Nascondi password',
    remember: 'Ricordami',
    forgot: 'Hai dimenticato la password?',
    submit: 'Accedi',
    submit_loading: 'Accesso…',
    no_account_q: 'Non hai un account?',
    register_link: 'Registrati',
    magic_link_q: 'Preferisci accedere senza password?',
    magic_link_cta: 'Ricevi un link per email',
  },
  errors: {
    invalid_credentials_title: 'Credenziali errate',
    invalid_credentials_body: "L'email o la password non sono corretti. Riprova.",
    blocked_title: 'Account temporaneamente bloccato',
    blocked_body: 'Troppi tentativi. Attendi 15 minuti o reimposta la password.',
    generic_title: 'Accesso non riuscito',
    generic_body: 'Qualcosa è andato storto. Riprova fra qualche secondo.',
    technical_body:
      'Stiamo riscontrando problemi tecnici e stiamo lavorando per risolverli. Riprova più tardi.',
  },
  sso: {
    verifying_title: 'Convalida del tuo accesso…',
    verifying_subtitle:
      'Sei tornato da {provider}. Stiamo verificando la tua identità e preparando la tua sessione.',
    verifying_status: 'Verifica con {provider}…',
    no_account_title: 'Account non trovato',
    no_account_body:
      'Nessun account TrainingView collegato a questa email. Vuoi crearne uno con {provider}?',
    no_account_email_label: 'Email {provider}',
    no_account_create_cta: 'Crea account con {provider}',
    no_account_back: 'Prova un altro metodo',
    error_title: 'Accesso non riuscito',
    error_oauth_failed: 'L’autenticazione con {provider} è fallita. Riprova.',
    error_state_mismatch: 'La sessione è scaduta per sicurezza. Riprova.',
    error_token_expired: 'Il link di verifica è scaduto. Riprova.',
    error_provider_unavailable: '{provider} non è disponibile. Prova un altro metodo.',
    error_access_cancelled:
      'Hai chiuso la finestra di {provider} prima di finire. Nessun problema, puoi riprovare.',
    error_permissions_denied:
      'Per creare il tuo account servono nome ed email. Accettali su {provider} o accedi con email.',
    back_to_login: 'Torna all’accesso',
    footer_security: 'OAuth 2.0 · cifratura TLS',
    footer_links: 'Privacy · Termini · Supporto',
  },
  login_view: {
    nav_aria_home: 'TrainingView, ir a inicio',
    hero_a: 'Supera',
    hero_b: 'tus',
    hero_c: 'límites',
    email_placeholder: 'usuario@trainingview.com',
    divider_aria: 'o continúa con',
  },
  sso_view: {
    nav_aria_home: 'TrainingView, ir a inicio',
  },
};

const pt: AuthDict = {
  topbar: {
    no_account: 'Ainda não tens conta?',
    register_cta: 'Regista-te',
    locale_label: 'Mudar idioma',
  },
  brand_panel: {
    eyebrow: 'PLATAFORMA DESPORTIVA PROFISSIONAL',
    headline_a: 'Treina.',
    headline_b: 'Analisa.',
    headline_c: 'Conecta.',
    subhead:
      'O ecossistema profissional que unifica planeamento, registo, análise e marketplace numa única plataforma.',
    bullet_siku: 'SIKU AI · assistente multi-agente',
    bullet_scope: '8 desportos · 11 papéis · 63 tabelas',
    bullet_trainlink: 'Train-Link · marketplace profissional',
  },
  card: {
    title: 'Bem-vindo de volta',
    subtitle: 'Acede ao teu plano, sessões e dados',
    intent_athlete: 'Atleta',
    intent_pro: 'Profissional',
    intent_business: 'Empresa',
    sso_google: 'Continuar com Google',
    sso_apple: 'Continuar com Apple',
    sso_microsoft: 'Continuar com Microsoft',
    divider: 'ou continuar com email',
    email_label: 'Email',
    email_placeholder: 'tu@email.com',
    email_invalid: 'Introduz um email válido.',
    password_label: 'Palavra-passe',
    password_placeholder: 'Mínimo 8 caracteres',
    password_required: 'A palavra-passe é obrigatória.',
    show_password: 'Mostrar palavra-passe',
    hide_password: 'Ocultar palavra-passe',
    remember: 'Lembrar-me',
    forgot: 'Esqueceste a palavra-passe?',
    submit: 'Iniciar sessão',
    submit_loading: 'A entrar…',
    no_account_q: 'Não tens conta?',
    register_link: 'Regista-te',
    magic_link_q: 'Preferes entrar sem palavra-passe?',
    magic_link_cta: 'Recebe um link por email',
  },
  errors: {
    invalid_credentials_title: 'Credenciais incorretas',
    invalid_credentials_body: 'O email ou a palavra-passe estão incorretos. Tenta de novo.',
    blocked_title: 'Conta temporariamente bloqueada',
    blocked_body: 'Demasiadas tentativas. Aguarda 15 minutos ou redefine a palavra-passe.',
    generic_title: 'Não foi possível iniciar sessão',
    generic_body: 'Algo correu mal. Tenta de novo dentro de alguns segundos.',
    technical_body:
      'Temos problemas técnicos e estamos a trabalhar para os resolver. Por favor, tenta novamente mais tarde.',
  },
  sso: {
    verifying_title: 'A validar o teu acesso…',
    verifying_subtitle:
      'Voltaste do {provider}. Estamos a verificar a tua identidade e a preparar a tua sessão.',
    verifying_status: 'A verificar com {provider}…',
    no_account_title: 'Não encontrámos a tua conta',
    no_account_body:
      'Nenhuma conta TrainingView ligada a este email. Queres criar uma com {provider}?',
    no_account_email_label: 'Email {provider}',
    no_account_create_cta: 'Criar conta com {provider}',
    no_account_back: 'Tentar outro método',
    error_title: 'Não foi possível iniciar sessão',
    error_oauth_failed: 'A autenticação com {provider} falhou. Tenta de novo.',
    error_state_mismatch: 'A sessão expirou por segurança. Tenta de novo.',
    error_token_expired: 'O link de verificação caducou. Tenta de novo.',
    error_provider_unavailable: '{provider} não está disponível. Tenta outro método.',
    error_access_cancelled:
      'Fechaste a janela do {provider} antes de terminar. Não faz mal, podes tentar outra vez.',
    error_permissions_denied:
      'Para criar a tua conta precisamos do teu nome e email. Aceita-os no {provider} ou entra com email.',
    back_to_login: 'Voltar ao início de sessão',
    footer_security: 'OAuth 2.0 · encriptação TLS',
    footer_links: 'Privacidade · Termos · Suporte',
  },
  login_view: {
    nav_aria_home: 'TrainingView, ir a inicio',
    hero_a: 'Supera',
    hero_b: 'tus',
    hero_c: 'límites',
    email_placeholder: 'usuario@trainingview.com',
    divider_aria: 'o continúa con',
  },
  sso_view: {
    nav_aria_home: 'TrainingView, ir a inicio',
  },
};

export const AUTH_DICTIONARIES: Record<Locale, AuthDict> = {
  es,
  en,
  ca,
  fr,
  de,
  it,
  pt,
};

/** Helper de interpolación — sustituye `{key}` por vars[key] en strings traducidos.
 *  Reexportado desde register.ts cuando ya está importado. Aquí es duplicado para
 *  evitar dependencia circular cuando solo se necesita el dict auth. */
export function tInterpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
}
