// i18n diccionario RECOVERY — keys consumidas por las pantallas de recuperación
// de contraseña: recovery-request-view (R01.C16, solicitud + estado enviado) +
// recovery-verify-view (R01, flujo nuevo enlace-con-token).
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
    security_title: string;
    security_body: string;
    back_to_login: string;
    secure_access: string;
    sent_title: string;
    sent_body: string;
  };
  verify: {
    hero_headline_a: string;
    hero_headline_b: string;
    hero_lead: string;
    title: string;
    subtitle: string;
    validating: string;
    invalid_title: string;
    invalid_body: string;
    invalid_cta: string;
    new_label: string;
    new_hint: string;
    criteria: string;
    too_short: string;
    too_weak: string;
    strength: {
      weak: string;
      fair: string;
      good: string;
      strong: string;
    };
    confirm_label: string;
    submit: string;
    server_error_title: string;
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
    hero_lead: 'Te enviamos un enlace por email para que puedas restablecer tu contraseña.',
    title: 'Recuperar contraseña',
    subtitle: 'Te enviaremos un enlace por email para que puedas cambiar tu contraseña.',
    server_error_title: 'No hemos podido enviar el correo',
    email_label: 'Email',
    email_hint: 'Te enviaremos un enlace seguro para restablecer la contraseña.',
    submit: 'Enviar enlace de recuperación',
    security_title: 'Por tu seguridad, no revelamos si el email existe',
    security_body: 'Si está registrado, recibirás el enlace en segundos',
    back_to_login: '← Volver a iniciar sesión',
    secure_access: 'Acceso seguro',
    sent_title: 'Revisa tu correo',
    sent_body:
      'Si existe una cuenta con ese correo, te hemos enviado un enlace para restablecer tu contraseña. Revisa tu bandeja de entrada.',
  },
  verify: {
    hero_headline_a: 'Nueva',
    hero_headline_b: 'contraseña.',
    hero_lead: 'Elige una nueva contraseña para tu cuenta desde el enlace seguro de tu email.',
    title: 'Elige una nueva contraseña',
    subtitle: 'Crea una contraseña nueva para volver a acceder a tu cuenta.',
    validating: 'Verificando el enlace…',
    invalid_title: 'Enlace no válido o caducado',
    invalid_body:
      'Este enlace de recuperación ya no es válido o ha caducado. Solicita uno nuevo para continuar.',
    invalid_cta: 'Solicitar un nuevo enlace',
    new_label: 'Nueva contraseña',
    new_hint: 'Mínimo 12 caracteres.',
    criteria: 'Mínimo 12 caracteres, con mayúsculas y minúsculas, un número y un símbolo.',
    too_short: 'La contraseña debe tener al menos 12 caracteres.',
    too_weak: 'La contraseña es demasiado débil. Añade mayúsculas, números y símbolos.',
    strength: {
      weak: 'Débil',
      fair: 'Aceptable',
      good: 'Buena',
      strong: 'Fuerte',
    },
    confirm_label: 'Confirma la contraseña',
    submit: 'Guardar contraseña',
    server_error_title: 'No hemos podido cambiar la contraseña',
    back: '← Volver a iniciar sesión',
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
    hero_lead: 'We will send you an email link so you can reset your password.',
    title: 'Reset password',
    subtitle: 'We will send you an email link so you can change your password.',
    server_error_title: "We couldn't send the email",
    email_label: 'Email',
    email_hint: 'We will send you a secure link to reset your password.',
    submit: 'Send recovery link',
    security_title: "For your security, we don't reveal whether the email exists",
    security_body: "If it's registered, you'll receive the link in seconds",
    back_to_login: '← Back to sign in',
    secure_access: 'Secure access',
    sent_title: 'Check your email',
    sent_body:
      'If an account exists for that email, we have sent you a link to reset your password. Check your inbox.',
  },
  verify: {
    hero_headline_a: 'New',
    hero_headline_b: 'password.',
    hero_lead: 'Choose a new password for your account from the secure link in your email.',
    title: 'Choose a new password',
    subtitle: 'Create a new password to get back into your account.',
    validating: 'Verifying the link…',
    invalid_title: 'Invalid or expired link',
    invalid_body:
      'This recovery link is no longer valid or has expired. Request a new one to continue.',
    invalid_cta: 'Request a new link',
    new_label: 'New password',
    new_hint: 'At least 12 characters.',
    criteria: 'At least 12 characters, with upper and lower case, a number and a symbol.',
    too_short: 'The password must be at least 12 characters long.',
    too_weak: 'The password is too weak. Add upper case, numbers and symbols.',
    strength: { weak: 'Weak', fair: 'Fair', good: 'Good', strong: 'Strong' },
    confirm_label: 'Confirm password',
    submit: 'Save password',
    server_error_title: "We couldn't change the password",
    back: '← Back to sign in',
  },
};

const ca: RecoveryDict = {
  hero: {
    eyebrow: 'Performance',
    brand_aria: "TrainingView, anar a l'inici",
  },
  request: {
    hero_headline_a: 'Recupera',
    hero_headline_b: 'el teu accés.',
    hero_lead: "T'enviem un enllaç per correu perquè puguis restablir la contrasenya.",
    title: 'Recuperar contrasenya',
    subtitle: "T'enviarem un enllaç per correu perquè puguis canviar la contrasenya.",
    server_error_title: 'No hem pogut enviar el correu',
    email_label: 'Correu',
    email_hint: "T'enviarem un enllaç segur per restablir la contrasenya.",
    submit: 'Enviar enllaç de recuperació',
    security_title: 'Per la teva seguretat, no revelem si el correu existeix',
    security_body: "Si està registrat, rebràs l'enllaç en segons",
    back_to_login: '← Tornar a iniciar sessió',
    secure_access: 'Accés segur',
    sent_title: 'Revisa el teu correu',
    sent_body:
      "Si existeix un compte amb aquest correu, t'hem enviat un enllaç per restablir la contrasenya. Revisa la teva safata d'entrada.",
  },
  verify: {
    hero_headline_a: 'Nova',
    hero_headline_b: 'contrasenya.',
    hero_lead: "Tria una nova contrasenya per al teu compte des de l'enllaç segur del teu correu.",
    title: 'Tria una nova contrasenya',
    subtitle: 'Crea una contrasenya nova per tornar a accedir al teu compte.',
    validating: "Verificant l'enllaç…",
    invalid_title: 'Enllaç no vàlid o caducat',
    invalid_body:
      "Aquest enllaç de recuperació ja no és vàlid o ha caducat. Sol·licita'n un de nou per continuar.",
    invalid_cta: 'Sol·licitar un enllaç nou',
    new_label: 'Nova contrasenya',
    new_hint: 'Mínim 12 caràcters.',
    criteria: 'Mínim 12 caràcters, amb majúscules i minúscules, un número i un símbol.',
    too_short: 'La contrasenya ha de tenir com a mínim 12 caràcters.',
    too_weak: 'La contrasenya és massa feble. Afegeix majúscules, números i símbols.',
    strength: {
      weak: 'Feble',
      fair: 'Acceptable',
      good: 'Bona',
      strong: 'Forta',
    },
    confirm_label: 'Confirma la contrasenya',
    submit: 'Desar contrasenya',
    server_error_title: 'No hem pogut canviar la contrasenya',
    back: '← Tornar a iniciar sessió',
  },
};

const fr: RecoveryDict = {
  hero: {
    eyebrow: 'Performance',
    brand_aria: "TrainingView, aller à l'accueil",
  },
  request: {
    hero_headline_a: 'Récupérez',
    hero_headline_b: 'votre accès.',
    hero_lead:
      'Nous vous envoyons un lien par e-mail pour que vous puissiez réinitialiser votre mot de passe.',
    title: 'Récupérer le mot de passe',
    subtitle:
      'Nous vous enverrons un lien par e-mail pour que vous puissiez changer votre mot de passe.',
    server_error_title: "Nous n'avons pas pu envoyer l'e-mail",
    email_label: 'E-mail',
    email_hint: 'Nous vous enverrons un lien sécurisé pour réinitialiser votre mot de passe.',
    submit: 'Envoyer le lien de récupération',
    security_title: "Pour ta sécurité, nous ne révélons pas si l'e-mail existe",
    security_body: "S'il est enregistré, tu recevras le lien en quelques secondes",
    back_to_login: '← Retour à la connexion',
    secure_access: 'Accès sécurisé',
    sent_title: 'Vérifiez votre e-mail',
    sent_body:
      'Si un compte existe pour cet e-mail, nous vous avons envoyé un lien pour réinitialiser votre mot de passe. Vérifiez votre boîte de réception.',
  },
  verify: {
    hero_headline_a: 'Nouveau',
    hero_headline_b: 'mot de passe.',
    hero_lead:
      'Choisissez un nouveau mot de passe pour votre compte depuis le lien sécurisé de votre e-mail.',
    title: 'Choisissez un nouveau mot de passe',
    subtitle: 'Créez un nouveau mot de passe pour retrouver l’accès à votre compte.',
    validating: 'Vérification du lien…',
    invalid_title: 'Lien invalide ou expiré',
    invalid_body:
      "Ce lien de récupération n'est plus valide ou a expiré. Demandez-en un nouveau pour continuer.",
    invalid_cta: 'Demander un nouveau lien',
    new_label: 'Nouveau mot de passe',
    new_hint: 'Minimum 12 caractères.',
    criteria: 'Au moins 12 caractères, avec majuscules et minuscules, un chiffre et un symbole.',
    too_short: 'Le mot de passe doit comporter au moins 12 caractères.',
    too_weak:
      'Le mot de passe est trop faible. Ajoutez des majuscules, des chiffres et des symboles.',
    strength: {
      weak: 'Faible',
      fair: 'Acceptable',
      good: 'Bon',
      strong: 'Fort',
    },
    confirm_label: 'Confirmez le mot de passe',
    submit: 'Enregistrer le mot de passe',
    server_error_title: "Nous n'avons pas pu changer le mot de passe",
    back: '← Retour à la connexion',
  },
};

const de: RecoveryDict = {
  hero: {
    eyebrow: 'Performance',
    brand_aria: 'TrainingView, zur Startseite',
  },
  request: {
    hero_headline_a: 'Stelle',
    hero_headline_b: 'deinen Zugang wieder her.',
    hero_lead: 'Wir senden dir einen Link per E-Mail, damit du dein Passwort zurücksetzen kannst.',
    title: 'Passwort wiederherstellen',
    subtitle: 'Wir senden dir einen Link per E-Mail, damit du dein Passwort ändern kannst.',
    server_error_title: 'Wir konnten die E-Mail nicht senden',
    email_label: 'E-Mail',
    email_hint: 'Wir senden dir einen sicheren Link, um dein Passwort zurückzusetzen.',
    submit: 'Wiederherstellungslink senden',
    security_title: 'Zu deiner Sicherheit verraten wir nicht, ob die E-Mail existiert',
    security_body: 'Falls sie registriert ist, erhältst du den Link in Sekunden',
    back_to_login: '← Zurück zur Anmeldung',
    secure_access: 'Sicherer Zugang',
    sent_title: 'Prüfe deine E-Mail',
    sent_body:
      'Falls ein Konto mit dieser E-Mail existiert, haben wir dir einen Link zum Zurücksetzen deines Passworts gesendet. Prüfe deinen Posteingang.',
  },
  verify: {
    hero_headline_a: 'Neues',
    hero_headline_b: 'Passwort.',
    hero_lead: 'Wähle über den sicheren Link in deiner E-Mail ein neues Passwort für dein Konto.',
    title: 'Wähle ein neues Passwort',
    subtitle: 'Erstelle ein neues Passwort, um wieder Zugang zu deinem Konto zu erhalten.',
    validating: 'Link wird überprüft…',
    invalid_title: 'Ungültiger oder abgelaufener Link',
    invalid_body:
      'Dieser Wiederherstellungslink ist nicht mehr gültig oder abgelaufen. Fordere einen neuen an, um fortzufahren.',
    invalid_cta: 'Neuen Link anfordern',
    new_label: 'Neues Passwort',
    new_hint: 'Mindestens 12 Zeichen.',
    criteria: 'Mindestens 12 Zeichen, mit Groß- und Kleinbuchstaben, einer Zahl und einem Symbol.',
    too_short: 'Das Passwort muss mindestens 12 Zeichen lang sein.',
    too_weak: 'Das Passwort ist zu schwach. Füge Großbuchstaben, Zahlen und Symbole hinzu.',
    strength: {
      weak: 'Schwach',
      fair: 'Ausreichend',
      good: 'Gut',
      strong: 'Stark',
    },
    confirm_label: 'Passwort bestätigen',
    submit: 'Passwort speichern',
    server_error_title: 'Wir konnten das Passwort nicht ändern',
    back: '← Zurück zur Anmeldung',
  },
};

const it: RecoveryDict = {
  hero: {
    eyebrow: 'Performance',
    brand_aria: 'TrainingView, vai alla home',
  },
  request: {
    hero_headline_a: 'Recupera',
    hero_headline_b: 'il tuo accesso.',
    hero_lead: 'Ti inviamo un link via email così puoi reimpostare la password.',
    title: 'Recupera password',
    subtitle: 'Ti invieremo un link via email così puoi cambiare la password.',
    server_error_title: "Non siamo riusciti a inviare l'email",
    email_label: 'Email',
    email_hint: 'Ti invieremo un link sicuro per reimpostare la password.',
    submit: 'Invia link di recupero',
    security_title: "Per la tua sicurezza, non riveliamo se l'email esiste",
    security_body: 'Se è registrata, riceverai il link in pochi secondi',
    back_to_login: '← Torna ad accedere',
    secure_access: 'Accesso sicuro',
    sent_title: 'Controlla la tua email',
    sent_body:
      'Se esiste un account con questa email, ti abbiamo inviato un link per reimpostare la password. Controlla la tua casella di posta.',
  },
  verify: {
    hero_headline_a: 'Nuova',
    hero_headline_b: 'password.',
    hero_lead: 'Scegli una nuova password per il tuo account dal link sicuro nella tua email.',
    title: 'Scegli una nuova password',
    subtitle: 'Crea una nuova password per tornare ad accedere al tuo account.',
    validating: 'Verifica del link in corso…',
    invalid_title: 'Link non valido o scaduto',
    invalid_body:
      'Questo link di recupero non è più valido o è scaduto. Richiedine uno nuovo per continuare.',
    invalid_cta: 'Richiedi un nuovo link',
    new_label: 'Nuova password',
    new_hint: 'Minimo 12 caratteri.',
    criteria: 'Almeno 12 caratteri, con maiuscole e minuscole, un numero e un simbolo.',
    too_short: 'La password deve contenere almeno 12 caratteri.',
    too_weak: 'La password è troppo debole. Aggiungi maiuscole, numeri e simboli.',
    strength: {
      weak: 'Debole',
      fair: 'Accettabile',
      good: 'Buona',
      strong: 'Forte',
    },
    confirm_label: 'Conferma la password',
    submit: 'Salva password',
    server_error_title: 'Non siamo riusciti a cambiare la password',
    back: '← Torna ad accedere',
  },
};

const pt: RecoveryDict = {
  hero: {
    eyebrow: 'Performance',
    brand_aria: 'TrainingView, ir para o início',
  },
  request: {
    hero_headline_a: 'Recupere',
    hero_headline_b: 'o seu acesso.',
    hero_lead: 'Enviamos-lhe um link por e-mail para que possa redefinir a sua palavra-passe.',
    title: 'Recuperar palavra-passe',
    subtitle: 'Enviar-lhe-emos um link por e-mail para que possa alterar a sua palavra-passe.',
    server_error_title: 'Não conseguimos enviar o e-mail',
    email_label: 'E-mail',
    email_hint: 'Enviar-lhe-emos um link seguro para redefinir a palavra-passe.',
    submit: 'Enviar link de recuperação',
    security_title: 'Para a tua segurança, não revelamos se o e-mail existe',
    security_body: 'Se estiver registado, receberás o link em segundos',
    back_to_login: '← Voltar a iniciar sessão',
    secure_access: 'Acesso seguro',
    sent_title: 'Verifique o seu e-mail',
    sent_body:
      'Se existir uma conta com esse e-mail, enviámos-lhe um link para redefinir a sua palavra-passe. Verifique a sua caixa de entrada.',
  },
  verify: {
    hero_headline_a: 'Nova',
    hero_headline_b: 'palavra-passe.',
    hero_lead:
      'Escolha uma nova palavra-passe para a sua conta a partir do link seguro do seu e-mail.',
    title: 'Escolha uma nova palavra-passe',
    subtitle: 'Crie uma nova palavra-passe para voltar a aceder à sua conta.',
    validating: 'A verificar o link…',
    invalid_title: 'Link inválido ou expirado',
    invalid_body:
      'Este link de recuperação já não é válido ou expirou. Solicite um novo para continuar.',
    invalid_cta: 'Solicitar um novo link',
    new_label: 'Nova palavra-passe',
    new_hint: 'Mínimo de 12 caracteres.',
    criteria: 'No mínimo 12 caracteres, com maiúsculas e minúsculas, um número e um símbolo.',
    too_short: 'A palavra-passe deve ter pelo menos 12 caracteres.',
    too_weak: 'A palavra-passe é demasiado fraca. Adicione maiúsculas, números e símbolos.',
    strength: {
      weak: 'Fraca',
      fair: 'Aceitável',
      good: 'Boa',
      strong: 'Forte',
    },
    confirm_label: 'Confirme a palavra-passe',
    submit: 'Guardar palavra-passe',
    server_error_title: 'Não conseguimos alterar a palavra-passe',
    back: '← Voltar a iniciar sessão',
  },
};

export const RECOVERY_DICTIONARIES: Record<Locale, RecoveryDict> = {
  es,
  en,
  ca,
  fr,
  de,
  it,
  pt,
};
