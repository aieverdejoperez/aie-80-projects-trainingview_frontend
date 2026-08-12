// i18n diccionario SSO — keys consumidas por las pantallas /auth de salida SSO:
//   - redirect: redirección segura al proveedor (Google/Apple/Microsoft/Facebook).
//   - apple_relay: Apple private relay (ocultar el correo real).
// {provider} (nombre del proveedor) y {domain} (dominio del proveedor) son DATOS
// dinámicos: NO se traducen, solo el copy alrededor. Mantener orden y estructura
// idénticos entre locales para que el typecheck detecte gaps.

import type { Locale } from '../locales';

export type SsoDict = {
  /** Pantalla /auth — redirección segura al proveedor SSO */
  redirect: {
    hero_headline_a: string;
    /** "Con {provider}." */
    hero_headline_b: string;
    /** "Conectando con {provider}" */
    title: string;
    /** "Te estamos redirigiendo a {provider} de forma segura para continuar." */
    subtitle: string;
    /** "Redirigiendo a {domain}…" */
    redirecting: string;
    cancel: string;
  };
  /** Pantalla /auth — Apple private relay (ocultar correo real) */
  apple_relay: {
    brand_label: string;
    pill: string;
    hero_headline_a: string;
    hero_headline_b: string;
    hero_headline_c: string;
    hero_caption: string;
    title: string;
    subtitle: string;
    toggle_label: string;
    toggle_hint: string;
    real_email_notice: string;
    continue_hidden: string;
    continue_real: string;
    footer_security: string;
    footer_links: string;
  };
};

const es: SsoDict = {
  redirect: {
    hero_headline_a: 'Accede',
    hero_headline_b: 'Con {provider}.',
    title: 'Conectando con {provider}',
    subtitle: 'Te estamos redirigiendo a {provider} de forma segura para continuar.',
    redirecting: 'Redirigiendo a {domain}…',
    cancel: 'Cancelar',
  },
  apple_relay: {
    brand_label: 'TrainingView',
    pill: 'Privacidad',
    hero_headline_a: 'Tu',
    hero_headline_b: 'email',
    hero_headline_c: 'privado.',
    hero_caption: 'Optimización de alto rendimiento',
    title: 'Oculta tu correo real',
    subtitle:
      'Apple puede crear un email privado que reenvía a tu bandeja. TrainingView nunca verá tu correo real.',
    toggle_label: 'Ocultar mi email',
    toggle_hint: 'Recomendado por privacidad',
    real_email_notice: 'Se usará tu email real de Apple',
    continue_hidden: 'Continuar con email oculto',
    continue_real: 'Continuar con mi email',
    footer_security: 'OAuth 2.0 · cifrado TLS',
    footer_links: 'Privacidad · Términos · Soporte',
  },
};

const en: SsoDict = {
  redirect: {
    hero_headline_a: 'Sign in',
    hero_headline_b: 'With {provider}.',
    title: 'Connecting to {provider}',
    subtitle: "We're securely redirecting you to {provider} to continue.",
    redirecting: 'Redirecting to {domain}…',
    cancel: 'Cancel',
  },
  apple_relay: {
    brand_label: 'TrainingView',
    pill: 'Privacy',
    hero_headline_a: 'Your',
    hero_headline_b: 'email',
    hero_headline_c: 'private.',
    hero_caption: 'High-performance optimization',
    title: 'Hide your real email',
    subtitle:
      'Apple can create a private email that forwards to your inbox. TrainingView will never see your real email.',
    toggle_label: 'Hide my email',
    toggle_hint: 'Recommended for privacy',
    real_email_notice: 'Your real Apple email will be used',
    continue_hidden: 'Continue with hidden email',
    continue_real: 'Continue with my email',
    footer_security: 'OAuth 2.0 · TLS encryption',
    footer_links: 'Privacy · Terms · Support',
  },
};

const ca: SsoDict = {
  redirect: {
    hero_headline_a: 'Accedeix',
    hero_headline_b: 'Amb {provider}.',
    title: 'Connectant amb {provider}',
    subtitle: 'Et redirigim a {provider} de manera segura per continuar.',
    redirecting: 'Redirigint a {domain}…',
    cancel: 'Cancel·la',
  },
  apple_relay: {
    brand_label: 'TrainingView',
    pill: 'Privadesa',
    hero_headline_a: 'El teu',
    hero_headline_b: 'correu',
    hero_headline_c: 'privat.',
    hero_caption: "Optimització d'alt rendiment",
    title: 'Amaga el teu correu real',
    subtitle:
      'Apple pot crear un correu privat que reenvia a la teva safata. TrainingView mai no veurà el teu correu real.',
    toggle_label: 'Amaga el meu correu',
    toggle_hint: 'Recomanat per privadesa',
    real_email_notice: "S'utilitzarà el teu correu real d'Apple",
    continue_hidden: 'Continua amb el correu amagat',
    continue_real: 'Continua amb el meu correu',
    footer_security: 'OAuth 2.0 · xifratge TLS',
    footer_links: 'Privadesa · Termes · Suport',
  },
};

const fr: SsoDict = {
  redirect: {
    hero_headline_a: 'Connexion',
    hero_headline_b: 'Avec {provider}.',
    title: 'Connexion à {provider}',
    subtitle: 'Nous vous redirigeons vers {provider} en toute sécurité pour continuer.',
    redirecting: 'Redirection vers {domain}…',
    cancel: 'Annuler',
  },
  apple_relay: {
    brand_label: 'TrainingView',
    pill: 'Confidentialité',
    hero_headline_a: 'Votre',
    hero_headline_b: 'e-mail',
    hero_headline_c: 'privé.',
    hero_caption: 'Optimisation haute performance',
    title: 'Masquez votre e-mail réel',
    subtitle:
      'Apple peut créer un e-mail privé qui redirige vers votre boîte de réception. TrainingView ne verra jamais votre e-mail réel.',
    toggle_label: 'Masquer mon e-mail',
    toggle_hint: 'Recommandé pour la confidentialité',
    real_email_notice: 'Votre e-mail réel Apple sera utilisé',
    continue_hidden: "Continuer avec l'e-mail masqué",
    continue_real: 'Continuer avec mon e-mail',
    footer_security: 'OAuth 2.0 · chiffrement TLS',
    footer_links: 'Confidentialité · Conditions · Assistance',
  },
};

const de: SsoDict = {
  redirect: {
    hero_headline_a: 'Anmelden',
    hero_headline_b: 'Mit {provider}.',
    title: 'Verbindung mit {provider}',
    subtitle: 'Wir leiten dich sicher zu {provider} weiter, um fortzufahren.',
    redirecting: 'Weiterleitung zu {domain}…',
    cancel: 'Abbrechen',
  },
  apple_relay: {
    brand_label: 'TrainingView',
    pill: 'Datenschutz',
    hero_headline_a: 'Deine',
    hero_headline_b: 'E-Mail',
    hero_headline_c: 'privat.',
    hero_caption: 'Hochleistungsoptimierung',
    title: 'Verbirg deine echte E-Mail',
    subtitle:
      'Apple kann eine private E-Mail erstellen, die an dein Postfach weiterleitet. TrainingView sieht deine echte E-Mail nie.',
    toggle_label: 'Meine E-Mail verbergen',
    toggle_hint: 'Aus Datenschutzgründen empfohlen',
    real_email_notice: 'Deine echte Apple-E-Mail wird verwendet',
    continue_hidden: 'Mit verborgener E-Mail fortfahren',
    continue_real: 'Mit meiner E-Mail fortfahren',
    footer_security: 'OAuth 2.0 · TLS-Verschlüsselung',
    footer_links: 'Datenschutz · Bedingungen · Support',
  },
};

const it: SsoDict = {
  redirect: {
    hero_headline_a: 'Accedi',
    hero_headline_b: 'Con {provider}.',
    title: 'Connessione a {provider}',
    subtitle: 'Ti stiamo reindirizzando a {provider} in modo sicuro per continuare.',
    redirecting: 'Reindirizzamento a {domain}…',
    cancel: 'Annulla',
  },
  apple_relay: {
    brand_label: 'TrainingView',
    pill: 'Privacy',
    hero_headline_a: 'La tua',
    hero_headline_b: 'email',
    hero_headline_c: 'privata.',
    hero_caption: 'Ottimizzazione ad alte prestazioni',
    title: 'Nascondi la tua email reale',
    subtitle:
      'Apple può creare un’email privata che inoltra alla tua casella. TrainingView non vedrà mai la tua email reale.',
    toggle_label: 'Nascondi la mia email',
    toggle_hint: 'Consigliato per la privacy',
    real_email_notice: 'Verrà usata la tua email reale di Apple',
    continue_hidden: 'Continua con email nascosta',
    continue_real: 'Continua con la mia email',
    footer_security: 'OAuth 2.0 · crittografia TLS',
    footer_links: 'Privacy · Termini · Supporto',
  },
};

const pt: SsoDict = {
  redirect: {
    hero_headline_a: 'Aceda',
    hero_headline_b: 'Com {provider}.',
    title: 'A ligar ao {provider}',
    subtitle: 'Estamos a redirecioná-lo para o {provider} de forma segura para continuar.',
    redirecting: 'A redirecionar para {domain}…',
    cancel: 'Cancelar',
  },
  apple_relay: {
    brand_label: 'TrainingView',
    pill: 'Privacidade',
    hero_headline_a: 'O seu',
    hero_headline_b: 'email',
    hero_headline_c: 'privado.',
    hero_caption: 'Otimização de alto desempenho',
    title: 'Oculte o seu email real',
    subtitle:
      'A Apple pode criar um email privado que reencaminha para a sua caixa de entrada. O TrainingView nunca verá o seu email real.',
    toggle_label: 'Ocultar o meu email',
    toggle_hint: 'Recomendado por privacidade',
    real_email_notice: 'Será usado o seu email real da Apple',
    continue_hidden: 'Continuar com email oculto',
    continue_real: 'Continuar com o meu email',
    footer_security: 'OAuth 2.0 · cifragem TLS',
    footer_links: 'Privacidade · Termos · Suporte',
  },
};

export const SSO_DICTIONARIES: Record<Locale, SsoDict> = {
  es,
  en,
  ca,
  fr,
  de,
  it,
  pt,
};
