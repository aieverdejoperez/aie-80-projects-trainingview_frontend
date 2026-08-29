// i18n diccionario REGISTER — flujo 3 pasos (R002.C006 account · R002.C007 verify · R002.C008 welcome).

import type { Locale } from '../locales';

export type RegisterDict = {
  steps: {
    label: string; // "Paso {current} de {total}"
    step1: string;
    step2: string;
    step3: string;
  };
  sso: {
    hero_pill: string; // "Casi dentro"
    hero_headline_a: string; // "Casi"
    hero_headline_b: string; // "dentro."
    hero_subhead: string; // "Solo unos datos más para terminar tu registro."
    brand_eyebrow: string;
    brand_headline_a: string;
    brand_headline_b: string;
    brand_subhead: string; // contiene {provider}
    verifying_title: string; // "Verificando con {provider}"
    verifying_subtitle: string;
    completing_title: string;
    completing_subtitle: string; // "Tu cuenta {provider} está conectada..."
    provider_chip_label: string; // "Verificado por {provider}"
    name_prefilled_hint: string;
    username_label: string;
    username_placeholder: string;
    username_invalid: string;
    next: string; // botón "Siguiente" del paso 1 SSO
    next_loading: string;
    tc_lead: string; // "Al continuar aceptas los"
    tc_and: string; // "y la"
    submit: string;
    submit_loading: string;
    cancel: string;
    error_title: string;
    error_oauth_failed: string;
    error_state_mismatch: string;
    error_token_expired: string;
    error_provider_unavailable: string;
    back_to_register: string;
  };
  brand_panel: {
    eyebrow_step1: string;
    eyebrow_step2: string;
    eyebrow_step3: string;
    headline_step1_a: string;
    headline_step1_b: string;
    headline_step1_c: string;
    headline_step2_a: string;
    headline_step2_b: string;
    headline_step3_a: string;
    headline_step3_b: string;
    subhead_step1: string;
    subhead_step2: string;
    subhead_step3: string;
    bullet_1: string;
    bullet_2: string;
    bullet_3: string;
  };
  step1: {
    title: string;
    subtitle: string;
    intent_athlete: string;
    intent_pro: string;
    intent_business: string;
    sso_google: string;
    sso_apple: string;
    sso_microsoft: string;
    sso_facebook: string;
    divider: string;
    avatar_aria: string;
    name_label: string;
    name_placeholder: string;
    name_invalid: string;
    email_label: string;
    email_placeholder: string;
    email_invalid: string;
    email_exists: string;
    email_exists_alert: string;
    email_exists_inline: string;
    email_available: string;
    email_pending: string;
    email_pending_cta: string;
    email_checking: string;
    password_label: string;
    password_placeholder: string;
    password_min: string;
    password_hint: string;
    password_strength_weak: string;
    password_strength_fair: string;
    password_strength_good: string;
    password_strength_strong: string;
    password_confirm_label: string;
    password_confirm_placeholder: string;
    password_confirm_mismatch: string;
    show_password: string;
    hide_password: string;
    promo_toggle_coupon: string;
    promo_toggle_license: string;
    promo_label_coupon: string;
    promo_label_license: string;
    promo_placeholder_coupon: string;
    promo_placeholder_license: string;
    promo_validate: string;
    promo_validating: string;
    promo_remove: string;
    promo_invalid: string;
    promo_expired: string;
    promo_used: string;
    accept_terms_a: string;
    accept_terms_link: string;
    accept_privacy_a: string;
    accept_privacy_link: string;
    accept_marketing: string;
    accept_required_alert: string;
    submit: string;
    submit_loading: string;
    have_account_q: string;
    login_link: string;
    error_generic_title: string;
    error_generic_body: string;
  };
  step2: {
    title: string;
    subtitle_a: string;
    subtitle_b: string;
    code_label: string;
    submit: string;
    submit_loading: string;
    resend: string;
    resend_cooldown: string;
    change_email: string;
    error_invalid: string;
    error_expired: string;
  };
  step3: {
    title: string;
    subtitle: string;
    intent_explanation: string;
    card_athlete_title: string;
    card_athlete_body: string;
    card_pro_title: string;
    card_pro_body: string;
    card_business_title: string;
    card_business_body: string;
    rn_note: string;
    submit: string;
    submit_loading: string;
    skip: string;
  };
  welcome: {
    nav_aria_home: string; // aria-label logo "TrainingView, ir a inicio"
    nav_step_label: string; // "Paso 2 de 2"
    skip: string; // "Saltar por ahora"
    eyebrow: string; // "Paso 2 de 2 • Perfil"
    title: string; // "¿Cuál es tu enfoque?"
    subtitle: string;
    card_athlete_title: string;
    card_athlete_body: string;
    card_athlete_tag: string;
    card_pro_title: string;
    card_pro_body: string;
    card_pro_tag: string;
    card_business_title: string;
    card_business_body: string;
    card_business_tag: string;
    card_coming_soon: string; // badge "Próximamente" en cards deshabilitadas
    selected_aria: string; // aria para badge check (decorativo)
    back: string; // "Atrás"
    autosave: string; // "Guardado automático · Cifrado"
    continue: string; // "Continuar"
  };
};

const es: RegisterDict = {
  steps: {
    label: 'Paso {current} de {total}',
    step1: 'Cuenta',
    step2: 'Verificación',
    step3: 'Personalización',
  },
  sso: {
    hero_pill: 'Casi dentro',
    hero_headline_a: 'Casi',
    hero_headline_b: 'dentro.',
    hero_subhead: 'Solo unos datos más para terminar tu registro.',
    brand_eyebrow: 'CASI LISTO',
    brand_headline_a: 'Conectado.',
    brand_headline_b: 'Solo unos datos más.',
    brand_subhead:
      'Hemos verificado tu cuenta con {provider}. Termina el registro en menos de 30 segundos.',
    verifying_title: 'Verificando con {provider}',
    verifying_subtitle: 'Estamos confirmando tus datos. Un momento…',
    completing_title: 'Completa tu registro',
    completing_subtitle:
      'Tu cuenta de {provider} está conectada. Solo nos faltan unos datos para crear tu perfil.',
    provider_chip_label: 'Verificado por {provider}',
    name_prefilled_hint: 'Lo hemos rellenado desde {provider}. Puedes editarlo.',
    username_label: 'Username',
    username_placeholder: 'tu_username',
    username_invalid: 'Introduce un username válido (3-40 caracteres).',
    next: 'Siguiente',
    next_loading: 'Continuando…',
    tc_lead: 'Al continuar aceptas los',
    tc_and: 'y la',
    submit: 'Completar registro',
    submit_loading: 'Completando…',
    cancel: 'Cancelar y volver',
    error_title: 'No hemos podido verificar tu cuenta',
    error_oauth_failed: 'La autenticación con {provider} falló. Intenta de nuevo.',
    error_state_mismatch: 'La sesión ha expirado por seguridad. Vuelve a iniciar el proceso.',
    error_token_expired: 'El enlace de verificación ha caducado. Vuelve a empezar.',
    error_provider_unavailable:
      '{provider} no está disponible en este momento. Prueba otra opción.',
    back_to_register: 'Volver al registro',
  },
  brand_panel: {
    eyebrow_step1: 'CREA TU CUENTA',
    eyebrow_step2: 'CONFIRMA TU EMAIL',
    eyebrow_step3: 'BIENVENIDO',
    headline_step1_a: 'Únete.',
    headline_step1_b: 'Entrena.',
    headline_step1_c: 'Domina.',
    headline_step2_a: 'Solo un',
    headline_step2_b: 'paso más.',
    headline_step3_a: 'Listo para',
    headline_step3_b: 'empezar.',
    subhead_step1:
      'Regístrate gratis y descubre cómo SIKU AI, Train-Link y los 8 deportes pueden transformar tu entrenamiento.',
    subhead_step2:
      'Te hemos enviado un código de 6 dígitos. Introdúcelo para activar tu cuenta y comenzar.',
    subhead_step3: 'Personaliza tu experiencia y empezamos a construir contigo.',
    bullet_1: '14 días Pro · sin tarjeta',
    bullet_2: '8 deportes · 11 perfiles',
    bullet_3: 'SIKU AI · análisis multi-agente',
  },
  step1: {
    title: 'Crea tu cuenta',
    subtitle: 'Únete y empieza a entrenar como un profesional.',
    intent_athlete: 'Deportista',
    intent_pro: 'Profesional',
    intent_business: 'Empresa',
    sso_google: 'Regístrate con Google',
    sso_apple: 'Regístrate con Apple',
    sso_microsoft: 'Regístrate con Microsoft',
    sso_facebook: 'Regístrate con Facebook',
    divider: 'O regístrate con',
    avatar_aria: 'Subir foto de perfil',
    name_label: 'Nombre completo',
    name_placeholder: 'Nombre y apellidos',
    name_invalid: 'Introduce tu nombre (mínimo 2 caracteres).',
    email_label: 'Email',
    email_placeholder: 'Correo electrónico',
    email_invalid: 'Introduce un email válido.',
    email_exists: 'Ya existe una cuenta con este email. ¿Quieres iniciar sesión?',
    email_exists_alert: 'Ya existe una cuenta con este email.',
    email_exists_inline: 'Este email ya tiene cuenta.',
    email_available: 'Email disponible · puedes continuar.',
    email_pending: 'Ya empezaste el registro pero falta validar el email.',
    email_pending_cta: 'Completar validación →',
    email_checking: 'Comprobando…',
    password_label: 'Contraseña',
    password_placeholder: 'Crear contraseña',
    password_min: 'Mínimo 8 caracteres.',
    password_hint: 'Usa 8+ caracteres con números y símbolos.',
    password_strength_weak: 'Débil',
    password_strength_fair: 'Aceptable',
    password_strength_good: 'Buena',
    password_strength_strong: 'Excelente',
    password_confirm_label: 'Confirma la contraseña',
    password_confirm_placeholder: 'Repite la contraseña',
    password_confirm_mismatch: 'Las contraseñas no coinciden.',
    show_password: 'Mostrar contraseña',
    hide_password: 'Ocultar contraseña',
    promo_toggle_coupon: 'Tengo un cupón',
    promo_toggle_license: 'Tengo una licencia',
    promo_label_coupon: 'Código de cupón',
    promo_label_license: 'Código de licencia',
    promo_placeholder_coupon: 'P. ej. TVPRO2026',
    promo_placeholder_license: 'P. ej. CLUB-XXXX',
    promo_validate: 'Aplicar',
    promo_validating: 'Validando…',
    promo_remove: 'Quitar',
    promo_invalid: 'Código no válido.',
    promo_expired: 'Código caducado.',
    promo_used: 'Este código ya se ha usado.',
    accept_terms_a: 'Acepto los',
    accept_terms_link: 'Términos y Condiciones',
    accept_privacy_a: 'He leído la',
    accept_privacy_link: 'Política de Privacidad',
    accept_marketing: 'Quiero recibir novedades por email (opcional)',
    accept_required_alert: 'Debes aceptar los Términos y la Política de Privacidad.',
    submit: 'Siguiente',
    submit_loading: 'Creando cuenta…',
    have_account_q: '¿Ya tienes cuenta?',
    login_link: 'Inicia sesión',
    error_generic_title: 'No hemos podido completar el registro',
    error_generic_body: 'Algo ha fallado. Inténtalo de nuevo en unos segundos.',
  },
  step2: {
    title: 'Verifica tu email',
    subtitle_a: 'Hemos enviado un código de 6 dígitos a',
    subtitle_b: '. Pega o introduce el código.',
    code_label: 'Código de 6 dígitos',
    submit: 'Verificar',
    submit_loading: 'Verificando…',
    resend: 'Reenviar código',
    resend_cooldown: 'Reenviar en {seconds}s',
    change_email: 'Cambiar email',
    error_invalid: 'Código incorrecto. Revisa el email.',
    error_expired: 'Código caducado. Solicita uno nuevo.',
  },
  step3: {
    title: '¡Bienvenido a TrainingView!',
    subtitle: 'Cuéntanos cómo vas a usarlo. Lo personalizamos para ti.',
    intent_explanation: 'Tu rol principal por defecto es Atleta — siempre.',
    card_athlete_title: 'Atleta',
    card_athlete_body: 'Entrenar, registrar sesiones y analizar progreso.',
    card_pro_title: 'Profesional (entrenador o salud)',
    card_pro_body: 'Planificar, asignar entrenamientos y gestionar atletas.',
    card_business_title: 'Empresa u Organización',
    card_business_body: 'Club, federación, centro o empresa con múltiples usuarios.',
    rn_note:
      'Puedes activar perfiles profesionales o crear tu organización en cualquier momento desde Ajustes.',
    submit: 'Empezar',
    submit_loading: 'Preparando tu espacio…',
    skip: 'Saltar por ahora',
  },
  welcome: {
    nav_aria_home: 'TrainingView, ir a inicio',
    nav_step_label: 'Paso 2 de 2',
    skip: 'Saltar por ahora',
    eyebrow: 'Paso 2 de 2 • Perfil',
    title: '¿Cuál es tu enfoque?',
    subtitle:
      'Selecciona el perfil que mejor describa tus necesidades actuales para que podamos configurar tu dashboard.',
    card_athlete_title: 'Deportista',
    card_athlete_body:
      'Optimiza tu rendimiento personal con seguimiento biomecánico y métricas de potencia avanzada.',
    card_athlete_tag: 'Personal · Pro · Elite',
    card_pro_title: 'Profesional',
    card_pro_body:
      'Entrena y gestiona a tus atletas con planes, análisis y seguimiento profesional.',
    card_pro_tag: 'Coach · Entrenador · Fisio',
    card_business_title: 'Empresa',
    card_business_body:
      'Soluciones integrales para equipos. Dashboard de gestión grupal y análisis de salud organizacional.',
    card_business_tag: 'Club · Gimnasio · Federación',
    card_coming_soon: 'Próximamente',
    selected_aria: 'Seleccionado',
    back: 'Atrás',
    autosave: 'Guardado automático · Cifrado',
    continue: 'Continuar',
  },
};

const en: RegisterDict = {
  steps: {
    label: 'Step {current} of {total}',
    step1: 'Account',
    step2: 'Verification',
    step3: 'Personalisation',
  },
  sso: {
    hero_pill: 'Almost in',
    hero_headline_a: 'Almost',
    hero_headline_b: 'in.',
    hero_subhead: 'Just a few details left to finish your registration.',
    brand_eyebrow: 'ALMOST THERE',
    brand_headline_a: 'Connected.',
    brand_headline_b: 'Just a few more details.',
    brand_subhead: 'We verified your account with {provider}. Finish in under 30 seconds.',
    verifying_title: 'Verifying with {provider}',
    verifying_subtitle: 'Confirming your details. One moment…',
    completing_title: 'Complete your registration',
    completing_subtitle:
      'Your {provider} account is connected. We just need a few more details to create your profile.',
    provider_chip_label: 'Verified by {provider}',
    name_prefilled_hint: 'We filled it from {provider}. You can edit it.',
    username_label: 'Username',
    username_placeholder: 'your_username',
    username_invalid: 'Enter a valid username (3-40 characters).',
    next: 'Next',
    next_loading: 'Continuing…',
    tc_lead: 'By continuing you accept the',
    tc_and: 'and the',
    submit: 'Complete registration',
    submit_loading: 'Completing…',
    cancel: 'Cancel and go back',
    error_title: 'Couldn’t verify your account',
    error_oauth_failed: 'Authentication with {provider} failed. Please try again.',
    error_state_mismatch: 'The session expired for security reasons. Start the process again.',
    error_token_expired: 'The verification link expired. Start over.',
    error_provider_unavailable: '{provider} is not available right now. Try another option.',
    back_to_register: 'Back to sign up',
  },
  brand_panel: {
    eyebrow_step1: 'CREATE YOUR ACCOUNT',
    eyebrow_step2: 'CONFIRM YOUR EMAIL',
    eyebrow_step3: 'WELCOME',
    headline_step1_a: 'Join.',
    headline_step1_b: 'Train.',
    headline_step1_c: 'Master.',
    headline_step2_a: 'One',
    headline_step2_b: 'last step.',
    headline_step3_a: 'Ready to',
    headline_step3_b: 'go.',
    subhead_step1:
      'Sign up free and discover how SIKU AI, Train-Link and 8 sports can transform your training.',
    subhead_step2: 'We sent you a 6-digit code. Enter it to activate your account.',
    subhead_step3: 'Personalise your experience and we’ll start building with you.',
    bullet_1: '14-day Pro · no card',
    bullet_2: '8 sports · 11 profiles',
    bullet_3: 'SIKU AI · multi-agent analysis',
  },
  step1: {
    title: 'Create your account',
    subtitle: 'Join and start training like a professional.',
    intent_athlete: 'Athlete',
    intent_pro: 'Professional',
    intent_business: 'Business',
    sso_google: 'Sign up with Google',
    sso_apple: 'Sign up with Apple',
    sso_microsoft: 'Sign up with Microsoft',
    sso_facebook: 'Sign up with Facebook',
    divider: 'Or sign up with',
    avatar_aria: 'Upload profile photo',
    name_label: 'Full name',
    name_placeholder: 'How shall we call you',
    name_invalid: 'Enter your name (min 2 characters).',
    email_label: 'Email',
    email_placeholder: 'you@email.com',
    email_invalid: 'Enter a valid email.',
    email_exists: 'An account already exists with this email. Sign in instead?',
    email_exists_alert: 'An account already exists with this email.',
    email_exists_inline: 'This email already has an account.',
    email_available: 'Email available · you can continue.',
    email_pending: 'You already started signing up but the email is still unverified.',
    email_pending_cta: 'Complete verification →',
    email_checking: 'Checking…',
    password_label: 'Password',
    password_placeholder: '••••••••',
    password_min: 'At least 8 characters.',
    password_hint: 'Use 8+ characters with numbers and symbols.',
    password_strength_weak: 'Weak',
    password_strength_fair: 'Fair',
    password_strength_good: 'Good',
    password_strength_strong: 'Excellent',
    password_confirm_label: 'Confirm password',
    password_confirm_placeholder: 'Repeat password',
    password_confirm_mismatch: 'Passwords do not match.',
    show_password: 'Show password',
    hide_password: 'Hide password',
    promo_toggle_coupon: 'I have a coupon',
    promo_toggle_license: 'I have a licence',
    promo_label_coupon: 'Coupon code',
    promo_label_license: 'Licence code',
    promo_placeholder_coupon: 'e.g. TVPRO2026',
    promo_placeholder_license: 'e.g. CLUB-XXXX',
    promo_validate: 'Apply',
    promo_validating: 'Validating…',
    promo_remove: 'Remove',
    promo_invalid: 'Invalid code.',
    promo_expired: 'Code expired.',
    promo_used: 'Code already used.',
    accept_terms_a: 'I accept the',
    accept_terms_link: 'Terms and Conditions',
    accept_privacy_a: 'I have read the',
    accept_privacy_link: 'Privacy Policy',
    accept_marketing: 'Send me updates by email (optional)',
    accept_required_alert: 'You must accept the Terms and the Privacy Policy.',
    submit: 'Next',
    submit_loading: 'Creating account…',
    have_account_q: 'Already have an account?',
    login_link: 'Sign in',
    error_generic_title: 'Couldn’t complete registration',
    error_generic_body: 'Something went wrong. Please try again in a few seconds.',
  },
  step2: {
    title: 'Verify your email',
    subtitle_a: 'We sent a 6-digit code to',
    subtitle_b: '. Paste or type the code below.',
    code_label: '6-digit code',
    submit: 'Verify',
    submit_loading: 'Verifying…',
    resend: 'Resend code',
    resend_cooldown: 'Resend in {seconds}s',
    change_email: 'Change email',
    error_invalid: 'Wrong code. Check your email.',
    error_expired: 'Code expired. Request a new one.',
  },
  step3: {
    title: 'Welcome to TrainingView!',
    subtitle: 'Tell us how you’ll use it. We’ll personalise it for you.',
    intent_explanation: 'Your primary role is Athlete by default — always.',
    card_athlete_title: 'Athlete',
    card_athlete_body: 'Train, log sessions and analyse progress.',
    card_pro_title: 'Professional (coach or health)',
    card_pro_body: 'Plan, assign workouts and manage athletes.',
    card_business_title: 'Business or Organisation',
    card_business_body: 'Club, federation, centre or company with multiple users.',
    rn_note:
      'You can activate professional profiles or create your organisation anytime from Settings.',
    submit: 'Get started',
    submit_loading: 'Preparing your space…',
    skip: 'Skip for now',
  },
  welcome: {
    nav_aria_home: 'TrainingView, go to home',
    nav_step_label: 'Step 2 of 2',
    skip: 'Skip for now',
    eyebrow: 'Step 2 of 2 • Profile',
    title: 'What’s your focus?',
    subtitle:
      'Select the profile that best describes your current needs so we can set up your dashboard.',
    card_athlete_title: 'Athlete',
    card_athlete_body:
      'Optimise your personal performance with biomechanical tracking and advanced power metrics.',
    card_athlete_tag: 'Personal · Pro · Elite',
    card_pro_title: 'Professional',
    card_pro_body: 'Train and manage your athletes with plans, analysis and professional tracking.',
    card_pro_tag: 'Coach · Trainer · Physio',
    card_business_title: 'Business',
    card_business_body:
      'End-to-end solutions for teams. Group management dashboard and organisational health analysis.',
    card_business_tag: 'Club · Gym · Federation',
    card_coming_soon: 'Coming soon',
    selected_aria: 'Selected',
    back: 'Back',
    autosave: 'Auto-saved · Encrypted',
    continue: 'Continue',
  },
};

const ca: RegisterDict = {
  steps: {
    label: 'Pas {current} de {total}',
    step1: 'Compte',
    step2: 'Verificació',
    step3: 'Personalització',
  },
  sso: {
    hero_pill: 'Gairebé dins',
    hero_headline_a: 'Gairebé',
    hero_headline_b: 'dins.',
    hero_subhead: 'Només falten unes dades per acabar el teu registre.',
    brand_eyebrow: 'GAIREBÉ A PUNT',
    brand_headline_a: 'Connectat.',
    brand_headline_b: 'Només falten dades.',
    brand_subhead:
      'Hem verificat el teu compte amb {provider}. Acaba el registre en menys de 30 segons.',
    verifying_title: 'Verificant amb {provider}',
    verifying_subtitle: 'Estem confirmant les teves dades. Un moment…',
    completing_title: 'Completa el teu registre',
    completing_subtitle:
      'El teu compte de {provider} està connectat. Només falten unes dades per crear el teu perfil.',
    provider_chip_label: 'Verificat per {provider}',
    name_prefilled_hint: 'Ho hem omplert des de {provider}. Pots editar-ho.',
    username_label: 'Username',
    username_placeholder: 'el_teu_username',
    username_invalid: 'Introdueix un username vàlid (3-40 caràcters).',
    next: 'Següent',
    next_loading: 'Continuant…',
    tc_lead: 'En continuar acceptes els',
    tc_and: 'i la',
    submit: 'Completar registre',
    submit_loading: 'Completant…',
    cancel: 'Cancel·lar i tornar',
    error_title: 'No hem pogut verificar el teu compte',
    error_oauth_failed: 'L’autenticació amb {provider} ha fallat. Torna-ho a provar.',
    error_state_mismatch: 'La sessió ha caducat per seguretat. Torna a iniciar el procés.',
    error_token_expired: 'L’enllaç de verificació ha caducat. Torna a començar.',
    error_provider_unavailable: '{provider} no està disponible ara mateix. Prova una altra opció.',
    back_to_register: 'Tornar al registre',
  },
  brand_panel: {
    eyebrow_step1: 'CREA EL TEU COMPTE',
    eyebrow_step2: 'CONFIRMA EL TEU EMAIL',
    eyebrow_step3: 'BENVINGUT',
    headline_step1_a: 'Uneix-te.',
    headline_step1_b: 'Entrena.',
    headline_step1_c: 'Domina.',
    headline_step2_a: 'Només',
    headline_step2_b: 'un pas més.',
    headline_step3_a: 'A punt per',
    headline_step3_b: 'començar.',
    subhead_step1:
      'Registra’t gratis i descobreix com SIKU AI, Train-Link i 8 esports poden transformar el teu entrenament.',
    subhead_step2: 'T’hem enviat un codi de 6 dígits. Introdueix-lo per activar el compte.',
    subhead_step3: 'Personalitza la teva experiència i comencem a construir junts.',
    bullet_1: '14 dies Pro · sense targeta',
    bullet_2: '8 esports · 11 perfils',
    bullet_3: 'SIKU AI · anàlisi multi-agent',
  },
  step1: {
    title: 'Crea el teu compte',
    subtitle: 'Uneix-te i comença a entrenar com un professional.',
    intent_athlete: 'Esportista',
    intent_pro: 'Professional',
    intent_business: 'Empresa',
    sso_google: 'Registra’t amb Google',
    sso_apple: 'Registra’t amb Apple',
    sso_microsoft: 'Registra’t amb Microsoft',
    sso_facebook: 'Registra’t amb Facebook',
    divider: 'O registra’t amb',
    avatar_aria: 'Pujar foto de perfil',
    name_label: 'Nom complet',
    name_placeholder: 'Com et dius',
    name_invalid: 'Introdueix el teu nom (mínim 2 caràcters).',
    email_label: 'Email',
    email_placeholder: 'tu@email.com',
    email_invalid: 'Introdueix un email vàlid.',
    email_exists: 'Ja existeix un compte amb aquest email. Inicies sessió?',
    email_exists_alert: 'Ja existeix un compte amb aquest email.',
    email_exists_inline: 'Aquest email ja té compte.',
    email_available: 'Email disponible · pots continuar.',
    email_pending: 'Ja vas començar el registre però falta validar l’email.',
    email_pending_cta: 'Completar validació →',
    email_checking: 'Comprovant…',
    password_label: 'Contrasenya',
    password_placeholder: '••••••••',
    password_min: 'Mínim 8 caràcters.',
    password_hint: 'Usa 8+ caràcters amb números i símbols.',
    password_strength_weak: 'Feble',
    password_strength_fair: 'Acceptable',
    password_strength_good: 'Bona',
    password_strength_strong: 'Excel·lent',
    password_confirm_label: 'Confirma la contrasenya',
    password_confirm_placeholder: 'Repeteix la contrasenya',
    password_confirm_mismatch: 'Les contrasenyes no coincideixen.',
    show_password: 'Mostrar contrasenya',
    hide_password: 'Amagar contrasenya',
    promo_toggle_coupon: 'Tinc un cupó',
    promo_toggle_license: 'Tinc una llicència',
    promo_label_coupon: 'Codi de cupó',
    promo_label_license: 'Codi de llicència',
    promo_placeholder_coupon: 'P. ex. TVPRO2026',
    promo_placeholder_license: 'P. ex. CLUB-XXXX',
    promo_validate: 'Aplicar',
    promo_validating: 'Validant…',
    promo_remove: 'Treure',
    promo_invalid: 'Codi no vàlid.',
    promo_expired: 'Codi caducat.',
    promo_used: 'Aquest codi ja s’ha utilitzat.',
    accept_terms_a: 'Accepto els',
    accept_terms_link: 'Termes i Condicions',
    accept_privacy_a: 'He llegit la',
    accept_privacy_link: 'Política de Privacitat',
    accept_marketing: 'Vull rebre novetats per email (opcional)',
    accept_required_alert: 'Has d’acceptar els Termes i la Política de Privacitat.',
    submit: 'Següent',
    submit_loading: 'Creant compte…',
    have_account_q: 'Ja tens compte?',
    login_link: 'Inicia sessió',
    error_generic_title: 'No hem pogut completar el registre',
    error_generic_body: 'Quelcom ha fallat. Torna-ho a provar en uns segons.',
  },
  step2: {
    title: 'Verifica el teu email',
    subtitle_a: 'Hem enviat un codi de 6 dígits a',
    subtitle_b: '. Enganxa o introdueix el codi.',
    code_label: 'Codi de 6 dígits',
    submit: 'Verificar',
    submit_loading: 'Verificant…',
    resend: 'Reenviar codi',
    resend_cooldown: 'Reenviar en {seconds}s',
    change_email: 'Canviar email',
    error_invalid: 'Codi incorrecte. Revisa l’email.',
    error_expired: 'Codi caducat. Sol·licita’n un de nou.',
  },
  step3: {
    title: 'Benvingut a TrainingView!',
    subtitle: 'Digues-nos com l’usaràs. Ho personalitzem per a tu.',
    intent_explanation: 'El teu rol principal és Esportista per defecte — sempre.',
    card_athlete_title: 'Esportista',
    card_athlete_body: 'Entrenar, registrar sessions i analitzar progrés.',
    card_pro_title: 'Professional (entrenador o salut)',
    card_pro_body: 'Planificar, assignar entrenaments i gestionar atletes.',
    card_business_title: 'Empresa o Organització',
    card_business_body: 'Club, federació, centre o empresa amb múltiples usuaris.',
    rn_note:
      'Pots activar perfils professionals o crear la teva organització en qualsevol moment des d’Ajustos.',
    submit: 'Començar',
    submit_loading: 'Preparant el teu espai…',
    skip: 'Saltar per ara',
  },
  welcome: {
    nav_aria_home: 'TrainingView, anar a l’inici',
    nav_step_label: 'Pas 2 de 2',
    skip: 'Saltar per ara',
    eyebrow: 'Pas 2 de 2 • Perfil',
    title: 'Quin és el teu enfocament?',
    subtitle:
      'Selecciona el perfil que millor descrigui les teves necessitats actuals perquè puguem configurar el teu tauler.',
    card_athlete_title: 'Esportista',
    card_athlete_body:
      'Optimitza el teu rendiment personal amb seguiment biomecànic i mètriques de potència avançades.',
    card_athlete_tag: 'Personal · Pro · Elit',
    card_pro_title: 'Professional',
    card_pro_body:
      'Entrena i gestiona els teus atletes amb plans, anàlisi i seguiment professional.',
    card_pro_tag: 'Coach · Entrenador · Fisio',
    card_business_title: 'Empresa',
    card_business_body:
      'Solucions integrals per a equips. Tauler de gestió grupal i anàlisi de salut organitzativa.',
    card_business_tag: 'Club · Gimnàs · Federació',
    card_coming_soon: 'Pròximament',
    selected_aria: 'Seleccionat',
    back: 'Enrere',
    autosave: 'Desat automàtic · Xifrat',
    continue: 'Continuar',
  },
};

const fr: RegisterDict = {
  steps: {
    label: 'Étape {current} sur {total}',
    step1: 'Compte',
    step2: 'Vérification',
    step3: 'Personnalisation',
  },
  sso: {
    hero_pill: 'Presque dedans',
    hero_headline_a: 'Presque',
    hero_headline_b: 'dedans.',
    hero_subhead: 'Encore quelques infos pour terminer votre inscription.',
    brand_eyebrow: 'PRESQUE FINI',
    brand_headline_a: 'Connecté.',
    brand_headline_b: 'Encore quelques détails.',
    brand_subhead:
      'Nous avons vérifié votre compte avec {provider}. Terminez en moins de 30 secondes.',
    verifying_title: 'Vérification avec {provider}',
    verifying_subtitle: 'Nous confirmons vos données. Un instant…',
    completing_title: 'Finalisez votre inscription',
    completing_subtitle:
      'Votre compte {provider} est connecté. Il nous manque quelques infos pour créer votre profil.',
    provider_chip_label: 'Vérifié par {provider}',
    name_prefilled_hint: 'Pré-rempli depuis {provider}. Vous pouvez le modifier.',
    username_label: 'Username',
    username_placeholder: 'votre_username',
    username_invalid: 'Saisissez un username valide (3-40 caractères).',
    next: 'Suivant',
    next_loading: 'Poursuite…',
    tc_lead: 'En continuant, vous acceptez les',
    tc_and: 'et la',
    submit: 'Finaliser l’inscription',
    submit_loading: 'Finalisation…',
    cancel: 'Annuler et revenir',
    error_title: 'Impossible de vérifier votre compte',
    error_oauth_failed: 'L’authentification avec {provider} a échoué. Réessayez.',
    error_state_mismatch: 'La session a expiré pour des raisons de sécurité. Recommencez.',
    error_token_expired: 'Le lien de vérification a expiré. Recommencez.',
    error_provider_unavailable: '{provider} est indisponible. Essayez une autre option.',
    back_to_register: 'Retour à l’inscription',
  },
  brand_panel: {
    eyebrow_step1: 'CRÉEZ VOTRE COMPTE',
    eyebrow_step2: 'CONFIRMEZ VOTRE EMAIL',
    eyebrow_step3: 'BIENVENUE',
    headline_step1_a: 'Rejoignez.',
    headline_step1_b: 'Entraînez.',
    headline_step1_c: 'Maîtrisez.',
    headline_step2_a: 'Une',
    headline_step2_b: 'dernière étape.',
    headline_step3_a: 'Prêt à',
    headline_step3_b: 'commencer.',
    subhead_step1:
      'Inscrivez-vous gratuitement et découvrez comment SIKU AI, Train-Link et 8 sports peuvent transformer votre entraînement.',
    subhead_step2: 'Nous avons envoyé un code à 6 chiffres. Entrez-le pour activer votre compte.',
    subhead_step3: 'Personnalisez votre expérience, on construit avec vous.',
    bullet_1: '14 jours Pro · sans carte',
    bullet_2: '8 sports · 11 profils',
    bullet_3: 'SIKU AI · analyse multi-agents',
  },
  step1: {
    title: 'Créez votre compte',
    subtitle: 'Rejoignez-nous et entraînez-vous comme un professionnel.',
    intent_athlete: 'Sportif·ve',
    intent_pro: 'Professionnel',
    intent_business: 'Entreprise',
    sso_google: 'S’inscrire avec Google',
    sso_apple: 'S’inscrire avec Apple',
    sso_microsoft: 'S’inscrire avec Microsoft',
    sso_facebook: 'S’inscrire avec Facebook',
    divider: 'Ou inscrivez-vous avec',
    avatar_aria: 'Téléverser une photo de profil',
    name_label: 'Nom complet',
    name_placeholder: 'Comment vous appeler',
    name_invalid: 'Saisissez votre nom (2 caractères min).',
    email_label: 'Email',
    email_placeholder: 'vous@email.com',
    email_invalid: 'Saisissez un email valide.',
    email_exists: 'Un compte existe déjà avec cet email. Vous connecter ?',
    email_exists_alert: 'Un compte existe déjà avec cet email.',
    email_exists_inline: 'Cet email a déjà un compte.',
    email_available: 'Email disponible · vous pouvez continuer.',
    email_pending: 'Vous avez déjà commencé l’inscription mais l’email n’est pas validé.',
    email_pending_cta: 'Terminer la validation →',
    email_checking: 'Vérification…',
    password_label: 'Mot de passe',
    password_placeholder: '••••••••',
    password_min: '8 caractères minimum.',
    password_hint: 'Utilisez 8+ caractères avec chiffres et symboles.',
    password_strength_weak: 'Faible',
    password_strength_fair: 'Correct',
    password_strength_good: 'Bon',
    password_strength_strong: 'Excellent',
    password_confirm_label: 'Confirmer le mot de passe',
    password_confirm_placeholder: 'Répétez le mot de passe',
    password_confirm_mismatch: 'Les mots de passe ne correspondent pas.',
    show_password: 'Afficher le mot de passe',
    hide_password: 'Masquer le mot de passe',
    promo_toggle_coupon: 'J’ai un coupon',
    promo_toggle_license: 'J’ai une licence',
    promo_label_coupon: 'Code coupon',
    promo_label_license: 'Code licence',
    promo_placeholder_coupon: 'p. ex. TVPRO2026',
    promo_placeholder_license: 'p. ex. CLUB-XXXX',
    promo_validate: 'Appliquer',
    promo_validating: 'Validation…',
    promo_remove: 'Retirer',
    promo_invalid: 'Code invalide.',
    promo_expired: 'Code expiré.',
    promo_used: 'Code déjà utilisé.',
    accept_terms_a: 'J’accepte les',
    accept_terms_link: 'Conditions Générales',
    accept_privacy_a: 'J’ai lu la',
    accept_privacy_link: 'Politique de Confidentialité',
    accept_marketing: 'Recevoir les actualités par email (optionnel)',
    accept_required_alert: 'Vous devez accepter les Conditions et la Politique de Confidentialité.',
    submit: 'Suivant',
    submit_loading: 'Création du compte…',
    have_account_q: 'Vous avez déjà un compte ?',
    login_link: 'Se connecter',
    error_generic_title: 'Inscription impossible',
    error_generic_body: 'Une erreur est survenue. Réessayez dans quelques secondes.',
  },
  step2: {
    title: 'Vérifiez votre email',
    subtitle_a: 'Nous avons envoyé un code à 6 chiffres à',
    subtitle_b: '. Collez ou saisissez le code.',
    code_label: 'Code à 6 chiffres',
    submit: 'Vérifier',
    submit_loading: 'Vérification…',
    resend: 'Renvoyer le code',
    resend_cooldown: 'Renvoyer dans {seconds}s',
    change_email: 'Changer d’email',
    error_invalid: 'Code incorrect. Vérifiez votre email.',
    error_expired: 'Code expiré. Demandez-en un nouveau.',
  },
  step3: {
    title: 'Bienvenue sur TrainingView !',
    subtitle: 'Dites-nous comment vous l’utiliserez. On personnalise pour vous.',
    intent_explanation: 'Votre rôle principal par défaut est Sportif·ve — toujours.',
    card_athlete_title: 'Sportif·ve',
    card_athlete_body: 'Entraîner, enregistrer des séances, analyser les progrès.',
    card_pro_title: 'Professionnel (coach ou santé)',
    card_pro_body: 'Planifier, attribuer des entraînements et gérer des athlètes.',
    card_business_title: 'Entreprise ou Organisation',
    card_business_body: 'Club, fédération, centre ou société avec plusieurs utilisateurs.',
    rn_note:
      'Vous pouvez activer des profils professionnels ou créer votre organisation à tout moment depuis les Réglages.',
    submit: 'Commencer',
    submit_loading: 'Préparation de votre espace…',
    skip: 'Passer pour l’instant',
  },
  welcome: {
    nav_aria_home: 'TrainingView, aller à l’accueil',
    nav_step_label: 'Étape 2 sur 2',
    skip: 'Passer pour l’instant',
    eyebrow: 'Étape 2 sur 2 • Profil',
    title: 'Quelle est votre approche ?',
    subtitle:
      'Sélectionnez le profil qui décrit le mieux vos besoins actuels afin que nous configurions votre tableau de bord.',
    card_athlete_title: 'Sportif·ve',
    card_athlete_body:
      'Optimisez vos performances personnelles avec un suivi biomécanique et des métriques de puissance avancées.',
    card_athlete_tag: 'Personnel · Pro · Élite',
    card_pro_title: 'Professionnel',
    card_pro_body:
      'Entraînez et gérez vos athlètes avec des plans, des analyses et un suivi professionnel.',
    card_pro_tag: 'Coach · Entraîneur · Kiné',
    card_business_title: 'Entreprise',
    card_business_body:
      'Des solutions complètes pour les équipes. Tableau de bord de gestion collective et analyse de la santé organisationnelle.',
    card_business_tag: 'Club · Salle · Fédération',
    card_coming_soon: 'Bientôt disponible',
    selected_aria: 'Sélectionné',
    back: 'Retour',
    autosave: 'Enregistrement automatique · Chiffré',
    continue: 'Continuer',
  },
};

const de: RegisterDict = {
  steps: {
    label: 'Schritt {current} von {total}',
    step1: 'Konto',
    step2: 'Verifizierung',
    step3: 'Personalisierung',
  },
  sso: {
    hero_pill: 'Fast drin',
    hero_headline_a: 'Fast',
    hero_headline_b: 'drin.',
    hero_subhead: 'Nur noch ein paar Angaben, um deine Registrierung abzuschließen.',
    brand_eyebrow: 'FAST FERTIG',
    brand_headline_a: 'Verbunden.',
    brand_headline_b: 'Nur ein paar Angaben.',
    brand_subhead: 'Wir haben dein Konto mit {provider} verifiziert. Fertig in unter 30 Sekunden.',
    verifying_title: 'Verifizierung mit {provider}',
    verifying_subtitle: 'Wir bestätigen deine Daten. Einen Moment…',
    completing_title: 'Registrierung abschließen',
    completing_subtitle:
      'Dein {provider}-Konto ist verbunden. Wir brauchen noch ein paar Angaben für dein Profil.',
    provider_chip_label: 'Verifiziert durch {provider}',
    name_prefilled_hint: 'Aus {provider} vorausgefüllt. Du kannst es ändern.',
    username_label: 'Username',
    username_placeholder: 'dein_username',
    username_invalid: 'Gib einen gültigen Username ein (3-40 Zeichen).',
    next: 'Weiter',
    next_loading: 'Wird fortgesetzt…',
    tc_lead: 'Mit dem Fortfahren akzeptierst du die',
    tc_and: 'und die',
    submit: 'Registrierung abschließen',
    submit_loading: 'Wird abgeschlossen…',
    cancel: 'Abbrechen und zurück',
    error_title: 'Konto konnte nicht verifiziert werden',
    error_oauth_failed: 'Authentifizierung mit {provider} fehlgeschlagen. Erneut versuchen.',
    error_state_mismatch: 'Die Sitzung ist aus Sicherheitsgründen abgelaufen. Erneut beginnen.',
    error_token_expired: 'Der Verifizierungslink ist abgelaufen. Erneut beginnen.',
    error_provider_unavailable: '{provider} ist momentan nicht verfügbar. Andere Option versuchen.',
    back_to_register: 'Zurück zur Registrierung',
  },
  brand_panel: {
    eyebrow_step1: 'KONTO ERSTELLEN',
    eyebrow_step2: 'E-MAIL BESTÄTIGEN',
    eyebrow_step3: 'WILLKOMMEN',
    headline_step1_a: 'Komm dazu.',
    headline_step1_b: 'Trainiere.',
    headline_step1_c: 'Beherrsche.',
    headline_step2_a: 'Nur ein',
    headline_step2_b: 'Schritt mehr.',
    headline_step3_a: 'Bereit zu',
    headline_step3_b: 'starten.',
    subhead_step1:
      'Registriere dich kostenlos und entdecke, wie SIKU AI, Train-Link und 8 Sportarten dein Training transformieren.',
    subhead_step2:
      'Wir haben einen 6-stelligen Code gesendet. Gib ihn ein, um dein Konto zu aktivieren.',
    subhead_step3: 'Personalisiere deine Erfahrung — wir bauen mit dir.',
    bullet_1: '14 Tage Pro · keine Karte',
    bullet_2: '8 Sportarten · 11 Profile',
    bullet_3: 'SIKU AI · Multi-Agent-Analyse',
  },
  step1: {
    title: 'Konto erstellen',
    subtitle: 'Komm dazu und trainiere wie ein Profi.',
    intent_athlete: 'Athlet',
    intent_pro: 'Profi',
    intent_business: 'Unternehmen',
    sso_google: 'Mit Google registrieren',
    sso_apple: 'Mit Apple registrieren',
    sso_microsoft: 'Mit Microsoft registrieren',
    sso_facebook: 'Mit Facebook registrieren',
    divider: 'Oder registriere dich mit',
    avatar_aria: 'Profilfoto hochladen',
    name_label: 'Vollständiger Name',
    name_placeholder: 'Wie sollen wir dich nennen',
    name_invalid: 'Gib deinen Namen ein (mindestens 2 Zeichen).',
    email_label: 'E-Mail',
    email_placeholder: 'du@email.com',
    email_invalid: 'Gib eine gültige E-Mail ein.',
    email_exists: 'Es existiert bereits ein Konto mit dieser E-Mail. Anmelden?',
    email_exists_alert: 'Es existiert bereits ein Konto mit dieser E-Mail.',
    email_exists_inline: 'Diese E-Mail hat bereits ein Konto.',
    email_available: 'E-Mail verfügbar · du kannst fortfahren.',
    email_pending: 'Du hast die Registrierung begonnen, aber die E-Mail ist noch nicht bestätigt.',
    email_pending_cta: 'Bestätigung abschließen →',
    email_checking: 'Wird geprüft…',
    password_label: 'Passwort',
    password_placeholder: '••••••••',
    password_min: 'Mindestens 8 Zeichen.',
    password_hint: 'Verwende 8+ Zeichen mit Zahlen und Symbolen.',
    password_strength_weak: 'Schwach',
    password_strength_fair: 'Akzeptabel',
    password_strength_good: 'Gut',
    password_strength_strong: 'Ausgezeichnet',
    password_confirm_label: 'Passwort bestätigen',
    password_confirm_placeholder: 'Passwort wiederholen',
    password_confirm_mismatch: 'Passwörter stimmen nicht überein.',
    show_password: 'Passwort anzeigen',
    hide_password: 'Passwort ausblenden',
    promo_toggle_coupon: 'Ich habe einen Gutschein',
    promo_toggle_license: 'Ich habe eine Lizenz',
    promo_label_coupon: 'Gutscheincode',
    promo_label_license: 'Lizenzcode',
    promo_placeholder_coupon: 'z. B. TVPRO2026',
    promo_placeholder_license: 'z. B. CLUB-XXXX',
    promo_validate: 'Anwenden',
    promo_validating: 'Validierung…',
    promo_remove: 'Entfernen',
    promo_invalid: 'Code ungültig.',
    promo_expired: 'Code abgelaufen.',
    promo_used: 'Code bereits verwendet.',
    accept_terms_a: 'Ich akzeptiere die',
    accept_terms_link: 'Nutzungsbedingungen',
    accept_privacy_a: 'Ich habe die',
    accept_privacy_link: 'Datenschutzerklärung gelesen',
    accept_marketing: 'Updates per E-Mail erhalten (optional)',
    accept_required_alert:
      'Du musst die Nutzungsbedingungen und die Datenschutzerklärung akzeptieren.',
    submit: 'Weiter',
    submit_loading: 'Konto wird erstellt…',
    have_account_q: 'Hast du bereits ein Konto?',
    login_link: 'Anmelden',
    error_generic_title: 'Registrierung fehlgeschlagen',
    error_generic_body: 'Etwas ist schiefgelaufen. Bitte erneut versuchen.',
  },
  step2: {
    title: 'E-Mail bestätigen',
    subtitle_a: 'Wir haben einen 6-stelligen Code gesendet an',
    subtitle_b: '. Code einfügen oder eingeben.',
    code_label: '6-stelliger Code',
    submit: 'Bestätigen',
    submit_loading: 'Bestätigen…',
    resend: 'Code erneut senden',
    resend_cooldown: 'Erneut senden in {seconds}s',
    change_email: 'E-Mail ändern',
    error_invalid: 'Falscher Code. Prüfe deine E-Mail.',
    error_expired: 'Code abgelaufen. Fordere einen neuen an.',
  },
  step3: {
    title: 'Willkommen bei TrainingView!',
    subtitle: 'Sag uns, wie du es nutzen wirst. Wir personalisieren es für dich.',
    intent_explanation: 'Deine Hauptrolle ist standardmäßig Athlet — immer.',
    card_athlete_title: 'Athlet',
    card_athlete_body: 'Trainieren, Sessions tracken und Fortschritt analysieren.',
    card_pro_title: 'Profi (Coach oder Gesundheit)',
    card_pro_body: 'Planen, Trainings zuweisen und Athleten verwalten.',
    card_business_title: 'Unternehmen oder Organisation',
    card_business_body: 'Verein, Verband, Zentrum oder Firma mit mehreren Nutzern.',
    rn_note:
      'Du kannst Profi-Profile aktivieren oder deine Organisation jederzeit in den Einstellungen erstellen.',
    submit: 'Loslegen',
    submit_loading: 'Bereite deinen Bereich vor…',
    skip: 'Vorerst überspringen',
  },
  welcome: {
    nav_aria_home: 'TrainingView, zur Startseite',
    nav_step_label: 'Schritt 2 von 2',
    skip: 'Vorerst überspringen',
    eyebrow: 'Schritt 2 von 2 • Profil',
    title: 'Was ist dein Schwerpunkt?',
    subtitle:
      'Wähle das Profil, das deine aktuellen Bedürfnisse am besten beschreibt, damit wir dein Dashboard einrichten können.',
    card_athlete_title: 'Athlet',
    card_athlete_body:
      'Optimiere deine persönliche Leistung mit biomechanischem Tracking und fortgeschrittenen Leistungsmetriken.',
    card_athlete_tag: 'Personal · Pro · Elite',
    card_pro_title: 'Profi',
    card_pro_body:
      'Trainiere und verwalte deine Athleten mit Plänen, Analysen und professionellem Tracking.',
    card_pro_tag: 'Coach · Trainer · Physio',
    card_business_title: 'Unternehmen',
    card_business_body:
      'Ganzheitliche Lösungen für Teams. Dashboard für Gruppenmanagement und Analyse der Organisationsgesundheit.',
    card_business_tag: 'Verein · Studio · Verband',
    card_coming_soon: 'Demnächst',
    selected_aria: 'Ausgewählt',
    back: 'Zurück',
    autosave: 'Automatisch gespeichert · Verschlüsselt',
    continue: 'Weiter',
  },
};

const it: RegisterDict = {
  steps: {
    label: 'Passo {current} di {total}',
    step1: 'Account',
    step2: 'Verifica',
    step3: 'Personalizzazione',
  },
  sso: {
    hero_pill: 'Quasi dentro',
    hero_headline_a: 'Quasi',
    hero_headline_b: 'dentro.',
    hero_subhead: 'Mancano solo pochi dati per completare la registrazione.',
    brand_eyebrow: 'QUASI FATTO',
    brand_headline_a: 'Connesso.',
    brand_headline_b: 'Ancora pochi dati.',
    brand_subhead:
      'Abbiamo verificato il tuo account con {provider}. Finisci in meno di 30 secondi.',
    verifying_title: 'Verifica con {provider}',
    verifying_subtitle: 'Stiamo confermando i tuoi dati. Un momento…',
    completing_title: 'Completa la registrazione',
    completing_subtitle:
      'Il tuo account {provider} è collegato. Servono solo pochi dati per creare il profilo.',
    provider_chip_label: 'Verificato da {provider}',
    name_prefilled_hint: 'Pre-compilato da {provider}. Puoi modificarlo.',
    username_label: 'Username',
    username_placeholder: 'il_tuo_username',
    username_invalid: 'Inserisci un username valido (3-40 caratteri).',
    next: 'Avanti',
    next_loading: 'Continuando…',
    tc_lead: 'Continuando accetti i',
    tc_and: 'e la',
    submit: 'Completa registrazione',
    submit_loading: 'Completando…',
    cancel: 'Annulla e torna',
    error_title: 'Non abbiamo potuto verificare il tuo account',
    error_oauth_failed: 'L’autenticazione con {provider} è fallita. Riprova.',
    error_state_mismatch: 'La sessione è scaduta per sicurezza. Ricomincia il processo.',
    error_token_expired: 'Il link di verifica è scaduto. Ricomincia.',
    error_provider_unavailable: '{provider} non è disponibile ora. Prova un’altra opzione.',
    back_to_register: 'Torna alla registrazione',
  },
  brand_panel: {
    eyebrow_step1: 'CREA IL TUO ACCOUNT',
    eyebrow_step2: 'CONFERMA LA TUA EMAIL',
    eyebrow_step3: 'BENVENUTO',
    headline_step1_a: 'Unisciti.',
    headline_step1_b: 'Allenati.',
    headline_step1_c: 'Domina.',
    headline_step2_a: 'Solo un',
    headline_step2_b: 'passo in più.',
    headline_step3_a: 'Pronto a',
    headline_step3_b: 'iniziare.',
    subhead_step1:
      'Registrati gratis e scopri come SIKU AI, Train-Link e 8 sport possono trasformare il tuo allenamento.',
    subhead_step2: 'Ti abbiamo inviato un codice a 6 cifre. Inseriscilo per attivare l’account.',
    subhead_step3: 'Personalizza la tua esperienza, costruiamo insieme.',
    bullet_1: '14 giorni Pro · senza carta',
    bullet_2: '8 sport · 11 profili',
    bullet_3: 'SIKU AI · analisi multi-agente',
  },
  step1: {
    title: 'Crea il tuo account',
    subtitle: 'Unisciti e inizia ad allenarti come un professionista.',
    intent_athlete: 'Atleta',
    intent_pro: 'Professionista',
    intent_business: 'Azienda',
    sso_google: 'Registrati con Google',
    sso_apple: 'Registrati con Apple',
    sso_microsoft: 'Registrati con Microsoft',
    sso_facebook: 'Registrati con Facebook',
    divider: 'Oppure registrati con',
    avatar_aria: 'Carica foto profilo',
    name_label: 'Nome completo',
    name_placeholder: 'Come ti chiami',
    name_invalid: 'Inserisci il tuo nome (minimo 2 caratteri).',
    email_label: 'Email',
    email_placeholder: 'tu@email.com',
    email_invalid: 'Inserisci un email valida.',
    email_exists: 'Esiste già un account con questa email. Vuoi accedere?',
    email_exists_alert: 'Esiste già un account con questa email.',
    email_exists_inline: 'Questa email ha già un account.',
    email_available: 'Email disponibile · puoi continuare.',
    email_pending: 'Hai già iniziato la registrazione ma manca la verifica dell’email.',
    email_pending_cta: 'Completa la verifica →',
    email_checking: 'Controllo…',
    password_label: 'Password',
    password_placeholder: '••••••••',
    password_min: 'Minimo 8 caratteri.',
    password_hint: 'Usa 8+ caratteri con numeri e simboli.',
    password_strength_weak: 'Debole',
    password_strength_fair: 'Accettabile',
    password_strength_good: 'Buona',
    password_strength_strong: 'Eccellente',
    password_confirm_label: 'Conferma password',
    password_confirm_placeholder: 'Ripeti la password',
    password_confirm_mismatch: 'Le password non coincidono.',
    show_password: 'Mostra password',
    hide_password: 'Nascondi password',
    promo_toggle_coupon: 'Ho un coupon',
    promo_toggle_license: 'Ho una licenza',
    promo_label_coupon: 'Codice coupon',
    promo_label_license: 'Codice licenza',
    promo_placeholder_coupon: 'es. TVPRO2026',
    promo_placeholder_license: 'es. CLUB-XXXX',
    promo_validate: 'Applica',
    promo_validating: 'Validando…',
    promo_remove: 'Rimuovi',
    promo_invalid: 'Codice non valido.',
    promo_expired: 'Codice scaduto.',
    promo_used: 'Codice già usato.',
    accept_terms_a: 'Accetto i',
    accept_terms_link: 'Termini e Condizioni',
    accept_privacy_a: 'Ho letto la',
    accept_privacy_link: 'Privacy Policy',
    accept_marketing: 'Voglio ricevere novità via email (opzionale)',
    accept_required_alert: 'Devi accettare i Termini e la Privacy Policy.',
    submit: 'Avanti',
    submit_loading: 'Creando account…',
    have_account_q: 'Hai già un account?',
    login_link: 'Accedi',
    error_generic_title: 'Registrazione non completata',
    error_generic_body: 'Qualcosa è andato storto. Riprova fra qualche secondo.',
  },
  step2: {
    title: 'Verifica la tua email',
    subtitle_a: 'Abbiamo inviato un codice a 6 cifre a',
    subtitle_b: '. Incolla o inserisci il codice.',
    code_label: 'Codice a 6 cifre',
    submit: 'Verifica',
    submit_loading: 'Verifica…',
    resend: 'Reinvia codice',
    resend_cooldown: 'Reinvia in {seconds}s',
    change_email: 'Cambia email',
    error_invalid: 'Codice errato. Controlla l’email.',
    error_expired: 'Codice scaduto. Richiedine uno nuovo.',
  },
  step3: {
    title: 'Benvenuto su TrainingView!',
    subtitle: 'Dicci come lo userai. Lo personalizziamo per te.',
    intent_explanation: 'Il tuo ruolo principale di default è Atleta — sempre.',
    card_athlete_title: 'Atleta',
    card_athlete_body: 'Allenarsi, registrare sessioni e analizzare i progressi.',
    card_pro_title: 'Professionista (coach o salute)',
    card_pro_body: 'Pianificare, assegnare allenamenti e gestire atleti.',
    card_business_title: 'Azienda o Organizzazione',
    card_business_body: 'Club, federazione, centro o azienda con più utenti.',
    rn_note:
      'Puoi attivare profili professionali o creare la tua organizzazione in qualsiasi momento dalle Impostazioni.',
    submit: 'Inizia',
    submit_loading: 'Preparando il tuo spazio…',
    skip: 'Salta per ora',
  },
  welcome: {
    nav_aria_home: 'TrainingView, vai alla home',
    nav_step_label: 'Passo 2 di 2',
    skip: 'Salta per ora',
    eyebrow: 'Passo 2 di 2 • Profilo',
    title: 'Qual è il tuo obiettivo?',
    subtitle:
      'Seleziona il profilo che meglio descrive le tue esigenze attuali così possiamo configurare la tua dashboard.',
    card_athlete_title: 'Atleta',
    card_athlete_body:
      'Ottimizza le tue prestazioni personali con tracciamento biomeccanico e metriche di potenza avanzate.',
    card_athlete_tag: 'Personal · Pro · Elite',
    card_pro_title: 'Professionista',
    card_pro_body:
      'Allena e gestisci i tuoi atleti con piani, analisi e monitoraggio professionale.',
    card_pro_tag: 'Coach · Allenatore · Fisio',
    card_business_title: 'Azienda',
    card_business_body:
      'Soluzioni integrali per i team. Dashboard di gestione di gruppo e analisi della salute organizzativa.',
    card_business_tag: 'Club · Palestra · Federazione',
    card_coming_soon: 'Prossimamente',
    selected_aria: 'Selezionato',
    back: 'Indietro',
    autosave: 'Salvataggio automatico · Crittografato',
    continue: 'Continua',
  },
};

const pt: RegisterDict = {
  steps: {
    label: 'Passo {current} de {total}',
    step1: 'Conta',
    step2: 'Verificação',
    step3: 'Personalização',
  },
  sso: {
    hero_pill: 'Quase dentro',
    hero_headline_a: 'Quase',
    hero_headline_b: 'dentro.',
    hero_subhead: 'Só faltam alguns dados para terminar o teu registo.',
    brand_eyebrow: 'QUASE PRONTO',
    brand_headline_a: 'Conectado.',
    brand_headline_b: 'Só faltam alguns dados.',
    brand_subhead: 'Verificámos a tua conta com {provider}. Termina em menos de 30 segundos.',
    verifying_title: 'A verificar com {provider}',
    verifying_subtitle: 'A confirmar os teus dados. Um momento…',
    completing_title: 'Completa o teu registo',
    completing_subtitle:
      'A tua conta {provider} está ligada. Só faltam alguns dados para criar o teu perfil.',
    provider_chip_label: 'Verificado por {provider}',
    name_prefilled_hint: 'Pré-preenchido a partir de {provider}. Podes editá-lo.',
    username_label: 'Username',
    username_placeholder: 'o_teu_username',
    username_invalid: 'Introduz um username válido (3-40 caracteres).',
    next: 'Seguinte',
    next_loading: 'A continuar…',
    tc_lead: 'Ao continuar aceitas os',
    tc_and: 'e a',
    submit: 'Completar registo',
    submit_loading: 'A completar…',
    cancel: 'Cancelar e voltar',
    error_title: 'Não foi possível verificar a tua conta',
    error_oauth_failed: 'A autenticação com {provider} falhou. Tenta de novo.',
    error_state_mismatch: 'A sessão expirou por segurança. Reinicia o processo.',
    error_token_expired: 'O link de verificação caducou. Recomeça.',
    error_provider_unavailable: '{provider} não está disponível agora. Tenta outra opção.',
    back_to_register: 'Voltar ao registo',
  },
  brand_panel: {
    eyebrow_step1: 'CRIA A TUA CONTA',
    eyebrow_step2: 'CONFIRMA O TEU EMAIL',
    eyebrow_step3: 'BEM-VINDO',
    headline_step1_a: 'Junta-te.',
    headline_step1_b: 'Treina.',
    headline_step1_c: 'Domina.',
    headline_step2_a: 'Só mais',
    headline_step2_b: 'um passo.',
    headline_step3_a: 'Pronto para',
    headline_step3_b: 'começar.',
    subhead_step1:
      'Regista-te grátis e descobre como SIKU AI, Train-Link e 8 desportos podem transformar o teu treino.',
    subhead_step2: 'Enviámos um código de 6 dígitos. Introduz-o para ativar a tua conta.',
    subhead_step3: 'Personaliza a tua experiência — começamos a construir contigo.',
    bullet_1: '14 dias Pro · sem cartão',
    bullet_2: '8 desportos · 11 perfis',
    bullet_3: 'SIKU AI · análise multi-agente',
  },
  step1: {
    title: 'Cria a tua conta',
    subtitle: 'Junta-te e começa a treinar como um profissional.',
    intent_athlete: 'Atleta',
    intent_pro: 'Profissional',
    intent_business: 'Empresa',
    sso_google: 'Regista-te com Google',
    sso_apple: 'Regista-te com Apple',
    sso_microsoft: 'Regista-te com Microsoft',
    sso_facebook: 'Regista-te com Facebook',
    divider: 'Ou regista-te com',
    avatar_aria: 'Carregar foto de perfil',
    name_label: 'Nome completo',
    name_placeholder: 'Como te chamas',
    name_invalid: 'Introduz o teu nome (mínimo 2 caracteres).',
    email_label: 'Email',
    email_placeholder: 'tu@email.com',
    email_invalid: 'Introduz um email válido.',
    email_exists: 'Já existe uma conta com este email. Queres iniciar sessão?',
    email_exists_alert: 'Já existe uma conta com este email.',
    email_exists_inline: 'Este email já tem conta.',
    email_available: 'Email disponível · podes continuar.',
    email_pending: 'Já começaste o registo mas falta validar o email.',
    email_pending_cta: 'Completar validação →',
    email_checking: 'A verificar…',
    password_label: 'Palavra-passe',
    password_placeholder: '••••••••',
    password_min: 'Mínimo 8 caracteres.',
    password_hint: 'Usa 8+ caracteres com números e símbolos.',
    password_strength_weak: 'Fraca',
    password_strength_fair: 'Aceitável',
    password_strength_good: 'Boa',
    password_strength_strong: 'Excelente',
    password_confirm_label: 'Confirma a palavra-passe',
    password_confirm_placeholder: 'Repete a palavra-passe',
    password_confirm_mismatch: 'As palavras-passe não coincidem.',
    show_password: 'Mostrar palavra-passe',
    hide_password: 'Ocultar palavra-passe',
    promo_toggle_coupon: 'Tenho um cupão',
    promo_toggle_license: 'Tenho uma licença',
    promo_label_coupon: 'Código do cupão',
    promo_label_license: 'Código da licença',
    promo_placeholder_coupon: 'p. ex. TVPRO2026',
    promo_placeholder_license: 'p. ex. CLUB-XXXX',
    promo_validate: 'Aplicar',
    promo_validating: 'A validar…',
    promo_remove: 'Remover',
    promo_invalid: 'Código inválido.',
    promo_expired: 'Código caducado.',
    promo_used: 'Código já utilizado.',
    accept_terms_a: 'Aceito os',
    accept_terms_link: 'Termos e Condições',
    accept_privacy_a: 'Li a',
    accept_privacy_link: 'Política de Privacidade',
    accept_marketing: 'Quero receber novidades por email (opcional)',
    accept_required_alert: 'Deves aceitar os Termos e a Política de Privacidade.',
    submit: 'Seguinte',
    submit_loading: 'A criar conta…',
    have_account_q: 'Já tens conta?',
    login_link: 'Iniciar sessão',
    error_generic_title: 'Não foi possível completar o registo',
    error_generic_body: 'Algo correu mal. Tenta de novo dentro de alguns segundos.',
  },
  step2: {
    title: 'Verifica o teu email',
    subtitle_a: 'Enviámos um código de 6 dígitos para',
    subtitle_b: '. Cola ou introduz o código.',
    code_label: 'Código de 6 dígitos',
    submit: 'Verificar',
    submit_loading: 'A verificar…',
    resend: 'Reenviar código',
    resend_cooldown: 'Reenviar em {seconds}s',
    change_email: 'Mudar email',
    error_invalid: 'Código incorreto. Verifica o email.',
    error_expired: 'Código caducado. Pede um novo.',
  },
  step3: {
    title: 'Bem-vindo ao TrainingView!',
    subtitle: 'Diz-nos como vais usar. Personalizamos por ti.',
    intent_explanation: 'O teu papel principal por defeito é Atleta — sempre.',
    card_athlete_title: 'Atleta',
    card_athlete_body: 'Treinar, registar sessões e analisar progresso.',
    card_pro_title: 'Profissional (treinador ou saúde)',
    card_pro_body: 'Planear, atribuir treinos e gerir atletas.',
    card_business_title: 'Empresa ou Organização',
    card_business_body: 'Clube, federação, centro ou empresa com múltiplos utilizadores.',
    rn_note:
      'Podes ativar perfis profissionais ou criar a tua organização a qualquer momento nas Definições.',
    submit: 'Começar',
    submit_loading: 'A preparar o teu espaço…',
    skip: 'Saltar por agora',
  },
  welcome: {
    nav_aria_home: 'TrainingView, ir para o início',
    nav_step_label: 'Passo 2 de 2',
    skip: 'Saltar por agora',
    eyebrow: 'Passo 2 de 2 • Perfil',
    title: 'Qual é o teu foco?',
    subtitle:
      'Seleciona o perfil que melhor descreve as tuas necessidades atuais para podermos configurar o teu painel.',
    card_athlete_title: 'Atleta',
    card_athlete_body:
      'Otimiza o teu desempenho pessoal com seguimento biomecânico e métricas de potência avançadas.',
    card_athlete_tag: 'Personal · Pro · Elite',
    card_pro_title: 'Profissional',
    card_pro_body: 'Treina e gere os teus atletas com planos, análise e seguimento profissional.',
    card_pro_tag: 'Coach · Treinador · Fisio',
    card_business_title: 'Empresa',
    card_business_body:
      'Soluções integrais para equipas. Painel de gestão de grupo e análise de saúde organizacional.',
    card_business_tag: 'Clube · Ginásio · Federação',
    card_coming_soon: 'Em breve',
    selected_aria: 'Selecionado',
    back: 'Voltar',
    autosave: 'Guardado automaticamente · Encriptado',
    continue: 'Continuar',
  },
};

export const REGISTER_DICTIONARIES: Record<Locale, RegisterDict> = {
  es,
  en,
  ca,
  fr,
  de,
  it,
  pt,
};

/** Helper para sustituir placeholders {key} en strings traducidas. */
export function tInterpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
}
