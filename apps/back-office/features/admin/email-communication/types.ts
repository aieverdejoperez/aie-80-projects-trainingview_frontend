export const EMAIL_TEMPLATE_PAGE_CONFIGS = {
  emailValidation: {
    notificationType: 'emailValidation',
    slug: 'email-validation',
    title: 'Verificación de email',
    description:
      'Correo enviado a los usuarios para validar su dirección de email al registrarse o modificar su cuenta.',
    labelFallback: 'Email validation',
    placeholderExample: '{{verificationCode}}',
    icon: 'mail',
  },
  passwordRecovery: {
    notificationType: 'passwordRecovery',
    slug: 'password-recovery',
    title: 'Recuperación de contraseña',
    description:
      'Correo con enlace o clave temporal enviado a los usuarios cuando solicitan restablecer su contraseña.',
    labelFallback: 'Password recovery',
    placeholderExample: '{{temporaryPassword}}',
    icon: 'shield',
  },
  magicLink: {
    notificationType: 'magicLink',
    slug: 'magic-link',
    title: 'Acceso sin contraseña (Magic Link)',
    description:
      'Correo con enlace directo de inicio de sesión seguro enviado a los usuarios para acceder sin clave.',
    labelFallback: 'Magic link',
    placeholderExample: '{{magicLinkUrl}}',
    icon: 'sparkles',
  },
} as const;

export type EmailTemplateNotificationTypeKey = keyof typeof EMAIL_TEMPLATE_PAGE_CONFIGS;

export const SUBJECT_MAX_LENGTH = 200;
export const BODY_MAX_LENGTH = 4000;

export type TemplateDraftTranslation = {
  locale: string;
  subject: string;
  body: string;
};

export type TemplateDraft = {
  subject: string;
  body: string;
  translations: TemplateDraftTranslation[];
};

export type ActiveFieldKey =
  | 'subject'
  | 'body'
  | `translation-subject-${number}`
  | `translation-body-${number}`;

export type TemplateEditorMode = 'text' | 'rich';
