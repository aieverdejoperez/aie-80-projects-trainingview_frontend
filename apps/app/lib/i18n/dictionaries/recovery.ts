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
    new_hint: 'Mínimo 8 caracteres.',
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
    new_hint: 'At least 8 characters.',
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
    hero_lead: "T'enviem una contrasenya temporal per correu perquè la puguis restablir.",
    title: 'Recuperar contrasenya',
    subtitle: "T'enviarem una contrasenya temporal per correu perquè la puguis canviar.",
    server_error_title: 'No hem pogut enviar el correu',
    email_label: 'Correu',
    email_hint: "T'enviarem una contrasenya temporal per validar el canvi.",
    submit: 'Enviar contrasenya temporal',
    back_to_login: '← Tornar a iniciar sessió',
  },
  confirm: {
    hero_headline_a: 'Nova',
    hero_headline_b: 'contrasenya.',
    hero_lead: "Introdueix la contrasenya temporal que t'hem enviat i tria'n una de nova.",
    title: 'Establir una nova contrasenya',
    subtitle: "Introdueix la contrasenya temporal que t'hem enviat i tria'n una de nova.",
    email_label: 'Correu',
    temp_label: 'Contrasenya temporal',
    temp_hint: "És la clau que t'hem enviat per correu.",
    new_label: 'Nova contrasenya',
    new_hint: 'Mínim 8 caràcters.',
    strength_prefix: 'Fortalesa actual:',
    strength_suffix: 'caràcters',
    confirm_label: 'Confirma la contrasenya',
    submit: 'Canviar contrasenya',
    back: '← Tornar',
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
    new_hint: 'Mínim 8 caràcters.',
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
      'Nous vous envoyons un mot de passe temporaire par e-mail pour que vous puissiez le réinitialiser.',
    title: 'Récupérer le mot de passe',
    subtitle:
      'Nous vous enverrons un mot de passe temporaire par e-mail pour que vous puissiez le changer.',
    server_error_title: "Nous n'avons pas pu envoyer l'e-mail",
    email_label: 'E-mail',
    email_hint: 'Nous vous enverrons un mot de passe temporaire pour valider le changement.',
    submit: 'Envoyer le mot de passe temporaire',
    back_to_login: '← Retour à la connexion',
  },
  confirm: {
    hero_headline_a: 'Nouveau',
    hero_headline_b: 'mot de passe.',
    hero_lead:
      'Saisissez le mot de passe temporaire que nous vous avons envoyé et choisissez-en un nouveau.',
    title: 'Définir un nouveau mot de passe',
    subtitle:
      'Saisissez le mot de passe temporaire que nous vous avons envoyé et choisissez-en un nouveau.',
    email_label: 'E-mail',
    temp_label: 'Mot de passe temporaire',
    temp_hint: "C'est le code que nous vous avons envoyé par e-mail.",
    new_label: 'Nouveau mot de passe',
    new_hint: 'Minimum 8 caractères.',
    strength_prefix: 'Force actuelle :',
    strength_suffix: 'caractères',
    confirm_label: 'Confirmez le mot de passe',
    submit: 'Changer le mot de passe',
    back: '← Retour',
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
    new_hint: 'Minimum 8 caractères.',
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
    hero_lead:
      'Wir senden dir ein temporäres Passwort per E-Mail, damit du es zurücksetzen kannst.',
    title: 'Passwort wiederherstellen',
    subtitle: 'Wir senden dir ein temporäres Passwort per E-Mail, damit du es ändern kannst.',
    server_error_title: 'Wir konnten die E-Mail nicht senden',
    email_label: 'E-Mail',
    email_hint: 'Wir senden dir ein temporäres Passwort, um die Änderung zu bestätigen.',
    submit: 'Temporäres Passwort senden',
    back_to_login: '← Zurück zur Anmeldung',
  },
  confirm: {
    hero_headline_a: 'Neues',
    hero_headline_b: 'Passwort.',
    hero_lead: 'Gib das temporäre Passwort ein, das wir dir gesendet haben, und wähle ein neues.',
    title: 'Neues Passwort festlegen',
    subtitle: 'Gib das temporäre Passwort ein, das wir dir gesendet haben, und wähle ein neues.',
    email_label: 'E-Mail',
    temp_label: 'Temporäres Passwort',
    temp_hint: 'Es ist das Passwort, das wir dir per E-Mail gesendet haben.',
    new_label: 'Neues Passwort',
    new_hint: 'Mindestens 8 Zeichen.',
    strength_prefix: 'Aktuelle Stärke:',
    strength_suffix: 'Zeichen',
    confirm_label: 'Passwort bestätigen',
    submit: 'Passwort ändern',
    back: '← Zurück',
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
    new_hint: 'Mindestens 8 Zeichen.',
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
    hero_lead: 'Ti inviamo una password temporanea via email così puoi reimpostarla.',
    title: 'Recupera password',
    subtitle: 'Ti invieremo una password temporanea via email così puoi cambiarla.',
    server_error_title: "Non siamo riusciti a inviare l'email",
    email_label: 'Email',
    email_hint: 'Ti invieremo una password temporanea per convalidare il cambio.',
    submit: 'Invia password temporanea',
    back_to_login: '← Torna ad accedere',
  },
  confirm: {
    hero_headline_a: 'Nuova',
    hero_headline_b: 'password.',
    hero_lead: 'Inserisci la password temporanea che ti abbiamo inviato e scegline una nuova.',
    title: 'Imposta una nuova password',
    subtitle: 'Inserisci la password temporanea che ti abbiamo inviato e scegline una nuova.',
    email_label: 'Email',
    temp_label: 'Password temporanea',
    temp_hint: 'È la chiave che ti abbiamo inviato via email.',
    new_label: 'Nuova password',
    new_hint: 'Minimo 8 caratteri.',
    strength_prefix: 'Forza attuale:',
    strength_suffix: 'caratteri',
    confirm_label: 'Conferma la password',
    submit: 'Cambia password',
    back: '← Indietro',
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
    new_hint: 'Minimo 8 caratteri.',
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
    hero_lead: 'Enviamos-lhe uma palavra-passe temporária por e-mail para que a possa redefinir.',
    title: 'Recuperar palavra-passe',
    subtitle: 'Enviar-lhe-emos uma palavra-passe temporária por e-mail para que a possa alterar.',
    server_error_title: 'Não conseguimos enviar o e-mail',
    email_label: 'E-mail',
    email_hint: 'Enviar-lhe-emos uma palavra-passe temporária para validar a alteração.',
    submit: 'Enviar palavra-passe temporária',
    back_to_login: '← Voltar a iniciar sessão',
  },
  confirm: {
    hero_headline_a: 'Nova',
    hero_headline_b: 'palavra-passe.',
    hero_lead: 'Introduza a palavra-passe temporária que lhe enviámos e escolha uma nova.',
    title: 'Definir uma nova palavra-passe',
    subtitle: 'Introduza a palavra-passe temporária que lhe enviámos e escolha uma nova.',
    email_label: 'E-mail',
    temp_label: 'Palavra-passe temporária',
    temp_hint: 'É a chave que lhe enviámos por e-mail.',
    new_label: 'Nova palavra-passe',
    new_hint: 'Mínimo de 8 caracteres.',
    strength_prefix: 'Força atual:',
    strength_suffix: 'caracteres',
    confirm_label: 'Confirme a palavra-passe',
    submit: 'Alterar palavra-passe',
    back: '← Voltar',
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
    new_hint: 'Mínimo de 8 caracteres.',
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
