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

const ca: MagicLinkDict = {
  hero: {
    badge: 'SECURE ACCESS',
    headline_top_aria: 'ACCÉS RÀPID.',
    headline_top_a: 'ACCÉS',
    headline_top_b: 'RÀPID.',
    headline_bottom_aria: 'SENSE CONTRASENYES.',
    headline_bottom_a: 'SENSE',
    headline_bottom_b: 'CONTRASENYES.',
    brand_footer: 'TRAININGVIEW PERFORMANCE SYSTEMS',
  },
  brand_aria: "TrainingView, anar a l'inici",
  form: {
    title: 'Entra amb un enllaç màgic',
    subtitle: "Escriu el teu correu i t'enviarem un enllaç per accedir sense contrasenya.",
    email_label: 'Correu',
    email_placeholder: 'tu@email.com',
    submit: "Envia l'enllaç màgic",
    submit_loading: "Envia l'enllaç màgic…",
    trust: 'Sense contrasenyes. Sense riscos de phishing.',
    prefer_password: 'Prefereixo la meva contrasenya',
    create_account: 'Crea un compte nou',
    terms_notice: 'En continuar acceptes els Termes i la Política de Privadesa',
  },
  sent: {
    title: 'Revisa el teu correu',
    body_a: "T'hem enviat un enllaç màgic a",
    body_b: ". Obre'l per entrar — sense contrasenyes.",
    spam_hint: 'No el veus? Revisa la carpeta de correu brossa.',
    resend_cooldown: 'Reenvia en {seconds}s',
    resend: "Reenvia l'enllaç",
    prefer_password: 'Prefereixo la meva contrasenya',
  },
};

const fr: MagicLinkDict = {
  hero: {
    badge: 'SECURE ACCESS',
    headline_top_aria: 'ACCÈS RAPIDE.',
    headline_top_a: 'ACCÈS',
    headline_top_b: 'RAPIDE.',
    headline_bottom_aria: 'SANS MOTS DE PASSE.',
    headline_bottom_a: 'SANS',
    headline_bottom_b: 'MOTS DE PASSE.',
    brand_footer: 'TRAININGVIEW PERFORMANCE SYSTEMS',
  },
  brand_aria: "TrainingView, aller à l'accueil",
  form: {
    title: 'Connectez-vous avec un lien magique',
    subtitle:
      'Saisissez votre e-mail et nous vous enverrons un lien pour vous connecter sans mot de passe.',
    email_label: 'E-mail',
    email_placeholder: 'vous@email.com',
    submit: 'Envoyer le lien magique',
    submit_loading: 'Envoyer le lien magique…',
    trust: 'Sans mots de passe. Sans risques de phishing.',
    prefer_password: 'Je préfère mon mot de passe',
    create_account: 'Créer un nouveau compte',
    terms_notice: 'En continuant, vous acceptez les Conditions et la Politique de confidentialité',
  },
  sent: {
    title: 'Vérifiez votre boîte de réception',
    body_a: 'Nous avons envoyé un lien magique à',
    body_b: '. Ouvrez-le pour vous connecter — sans mots de passe.',
    spam_hint: 'Vous ne le voyez pas ? Vérifiez votre dossier de spam.',
    resend_cooldown: 'Renvoyer dans {seconds}s',
    resend: 'Renvoyer le lien',
    prefer_password: 'Je préfère mon mot de passe',
  },
};

const de: MagicLinkDict = {
  hero: {
    badge: 'SECURE ACCESS',
    headline_top_aria: 'SCHNELLER ZUGANG.',
    headline_top_a: 'SCHNELLER',
    headline_top_b: 'ZUGANG.',
    headline_bottom_aria: 'OHNE PASSWÖRTER.',
    headline_bottom_a: 'OHNE',
    headline_bottom_b: 'PASSWÖRTER.',
    brand_footer: 'TRAININGVIEW PERFORMANCE SYSTEMS',
  },
  brand_aria: 'TrainingView, zur Startseite',
  form: {
    title: 'Mit einem magischen Link anmelden',
    subtitle:
      'Gib deine E-Mail-Adresse ein und wir senden dir einen Link zur Anmeldung ohne Passwort.',
    email_label: 'E-Mail',
    email_placeholder: 'du@email.com',
    submit: 'Magischen Link senden',
    submit_loading: 'Magischen Link senden…',
    trust: 'Keine Passwörter. Kein Phishing-Risiko.',
    prefer_password: 'Ich bevorzuge mein Passwort',
    create_account: 'Neues Konto erstellen',
    terms_notice:
      'Wenn du fortfährst, akzeptierst du die Bedingungen und die Datenschutzrichtlinie',
  },
  sent: {
    title: 'Überprüfe deinen Posteingang',
    body_a: 'Wir haben einen magischen Link gesendet an',
    body_b: '. Öffne ihn, um dich anzumelden — ohne Passwörter.',
    spam_hint: 'Nicht zu sehen? Sieh in deinem Spam-Ordner nach.',
    resend_cooldown: 'Erneut senden in {seconds}s',
    resend: 'Link erneut senden',
    prefer_password: 'Ich bevorzuge mein Passwort',
  },
};

const it: MagicLinkDict = {
  hero: {
    badge: 'SECURE ACCESS',
    headline_top_aria: 'ACCESSO RAPIDO.',
    headline_top_a: 'ACCESSO',
    headline_top_b: 'RAPIDO.',
    headline_bottom_aria: 'SENZA PASSWORD.',
    headline_bottom_a: 'SENZA',
    headline_bottom_b: 'PASSWORD.',
    brand_footer: 'TRAININGVIEW PERFORMANCE SYSTEMS',
  },
  brand_aria: 'TrainingView, vai alla home',
  form: {
    title: 'Accedi con un link magico',
    subtitle: 'Inserisci la tua email e ti invieremo un link per accedere senza password.',
    email_label: 'Email',
    email_placeholder: 'tu@email.com',
    submit: 'Invia link magico',
    submit_loading: 'Invia link magico…',
    trust: 'Senza password. Senza rischi di phishing.',
    prefer_password: 'Preferisco la mia password',
    create_account: 'Crea un nuovo account',
    terms_notice: "Continuando accetti i Termini e l'Informativa sulla privacy",
  },
  sent: {
    title: 'Controlla la tua casella di posta',
    body_a: 'Abbiamo inviato un link magico a',
    body_b: '. Aprilo per accedere — senza password.',
    spam_hint: 'Non lo vedi? Controlla la cartella spam.',
    resend_cooldown: 'Reinvia tra {seconds}s',
    resend: 'Reinvia link',
    prefer_password: 'Preferisco la mia password',
  },
};

const pt: MagicLinkDict = {
  hero: {
    badge: 'SECURE ACCESS',
    headline_top_aria: 'ACESSO RÁPIDO.',
    headline_top_a: 'ACESSO',
    headline_top_b: 'RÁPIDO.',
    headline_bottom_aria: 'SEM PALAVRAS-PASSE.',
    headline_bottom_a: 'SEM',
    headline_bottom_b: 'PALAVRAS-PASSE.',
    brand_footer: 'TRAININGVIEW PERFORMANCE SYSTEMS',
  },
  brand_aria: 'TrainingView, ir para o início',
  form: {
    title: 'Entra com um link mágico',
    subtitle: 'Escreve o teu email e enviar-te-emos um link para aceder sem palavra-passe.',
    email_label: 'Email',
    email_placeholder: 'tu@email.com',
    submit: 'Enviar link mágico',
    submit_loading: 'Enviar link mágico…',
    trust: 'Sem palavras-passe. Sem riscos de phishing.',
    prefer_password: 'Prefiro a minha palavra-passe',
    create_account: 'Criar conta nova',
    terms_notice: 'Ao continuar aceitas os Termos e a Política de Privacidade',
  },
  sent: {
    title: 'Verifica o teu email',
    body_a: 'Enviámos um link mágico para',
    body_b: '. Abre-o para entrar — sem palavras-passe.',
    spam_hint: 'Não o vês? Verifica a tua pasta de spam.',
    resend_cooldown: 'Reenviar em {seconds}s',
    resend: 'Reenviar link',
    prefer_password: 'Prefiro a minha palavra-passe',
  },
};

export const MAGIC_LINK_DICTIONARIES: Record<Locale, MagicLinkDict> = {
  es,
  en,
  ca,
  fr,
  de,
  it,
  pt,
};
