// i18n — R004 Onboarding Atleta. Solo ES en MVP; estructura preparada para EN.
// UIUX §8 + Figma copy R004.C001-C113.

import type { Locale } from '@/lib/i18n/locales';

export interface OnboardingDictionary {
  shell: {
    eyebrow: string;
    skip_now: string;
    later_settings: string;
    duration_hint: string;
    next: string;
    back: string;
    finish: string;
    saving: string;
    skip_step: string;
    mandatory_badge: string;
    optional_badge: string;
  };
  steps: Record<
    'bienvenida' | 'perfil' | 'deportes' | 'nivel' | 'objetivos' | 'preferencias',
    string
  >;
  bienvenida: {
    eyebrow: string;
    title: string;
    subtitle: string;
    cta_start: string;
    duration_microcopy: string;
    value_props: ReadonlyArray<{ title: string; body: string }>;
  };
  perfil: {
    title: string;
    subtitle: string;
    mandatory_note: string;
    field_first_name_label: string;
    field_first_name_placeholder: string;
    field_last_name_label: string;
    field_last_name_placeholder: string;
    field_birthdate_label: string;
    field_birthdate_help: string;
    field_gender_label: string;
    field_gender_options: Record<'male' | 'female' | 'prefer_not_say', string>;
    field_country_label: string;
    field_bio_label: string;
    field_bio_placeholder: string;
    field_bio_helper: string;
    field_phone_label: string;
    field_phone_placeholder: string;
    field_phone_helper: string;
    avatar_upload_label: string;
    avatar_upload_hint: string;
    avatar_change: string;
    error_required: string;
    error_min_age: string;
  };
  deportes: {
    title: string;
    subtitle: string;
    primary_badge: string;
    select_at_least_one: string;
    ai_suggestion_eyebrow: string;
    ai_suggestion_body: string;
    ai_suggestion_cta: string;
    sport_labels: Record<
      'swimming' | 'cycling' | 'running' | 'strength' | 'triathlon' | 'trail' | 'kayak' | 'hiking',
      string
    >;
  };
  nivel: {
    title: string;
    subtitle: string;
    manual_card_title: string;
    manual_card_body: string;
    ai_card_title: string;
    ai_card_body: string;
    level_options: Record<'beginner' | 'intermediate' | 'advanced' | 'elite', string>;
    experience_label: string;
    experience_unit: string;
    ai_intro_title: string;
    ai_intro_body: string;
    ai_intro_cta: string;
    ai_quiz_q1: string;
    ai_quiz_progress: string;
    ai_result_title: string;
    ai_result_body: string;
  };
  objetivos: {
    title: string;
    subtitle: string;
    goal_options: Record<
      | 'performance'
      | 'weight_loss'
      | 'strength_gain'
      | 'competition_prep'
      | 'maintenance'
      | 'injury_recovery'
      | 'fun',
      string
    >;
    target_event_eyebrow: string;
    target_event_title: string;
    target_event_body: string;
    target_event_cta_add: string;
    target_event_form_name: string;
    target_event_form_date: string;
    target_event_form_sport: string;
    target_event_form_distance: string;
    ai_chat_eyebrow: string;
    ai_chat_placeholder: string;
  };
  preferencias: {
    title: string;
    subtitle: string;
    sessions_label: string;
    sessions_unit_singular: string;
    sessions_unit_plural: string;
    duration_label: string;
    duration_options: Record<'30' | '45' | '60' | '90' | '120' | '150' | '180+', string>;
    availability_eyebrow: string;
    availability_help: string;
    availability_days: ReadonlyArray<string>;
    availability_slots_morning: string;
    availability_slots_midday: string;
    availability_slots_evening: string;
    integrations_eyebrow: string;
    integrations_garmin_title: string;
    integrations_garmin_body: string;
    integrations_strava_title: string;
    integrations_strava_body: string;
    integrations_apple_title: string;
    integrations_apple_body: string;
    integrations_connect: string;
    integrations_connecting: string;
    integrations_connected: string;
    health_eyebrow: string;
    health_consent_label: string;
    health_consent_body: string;
    siku_eyebrow: string;
    siku_tone_label: string;
    siku_tone_options: Record<'friendly' | 'pro' | 'strict', string>;
  };
  skip_modal: {
    title: string;
    body: string;
    cancel: string;
    confirm: string;
    reminder_note: string;
  };
  skip_step_warning: {
    title: string;
    body_optional: string;
    body_mandatory: string;
    cancel: string;
    confirm: string;
  };
  finish: {
    saving: string;
    redirect_message: string;
    badge_unlocked: string;
  };
}

const es: OnboardingDictionary = {
  shell: {
    eyebrow: '¡TU VIAJE COMO ATLETA EMPIEZA AQUÍ!',
    skip_now: 'Saltar por ahora',
    later_settings: 'Configurar más tarde desde Ajustes',
    duration_hint: '~3 minutos · 6 pasos · Puedes volver atrás',
    next: 'Siguiente',
    back: 'Anterior',
    finish: 'Finalizar configuración',
    saving: 'Guardando…',
    skip_step: 'Saltar este paso',
    mandatory_badge: 'Obligatorio',
    optional_badge: 'Opcional',
  },
  steps: {
    bienvenida: 'Bienvenida',
    perfil: 'Perfil',
    deportes: 'Deportes',
    nivel: 'Nivel',
    objetivos: 'Objetivos',
    preferencias: 'Preferencias',
  },
  bienvenida: {
    eyebrow: '¡TU VIAJE COMO ATLETA EMPIEZA AQUÍ!',
    title: 'Hola, bienvenido a TrainingView',
    subtitle:
      'Configura tu perfil en solo 3 minutos y recibirás tu primer plan de entrenamiento personalizado con IA.',
    cta_start: 'Comenzar configuración',
    duration_microcopy: '~3 minutos · 6 pasos · Puedes volver atrás',
    value_props: [
      { title: 'Planes con IA', body: 'Personalizados a tu nivel y objetivos' },
      { title: 'Sincronización', body: 'Garmin · Strava · Apple Watch' },
      { title: 'Comunidad', body: 'Comparte y compite con otros atletas' },
      { title: 'Analíticas PRO', body: 'CTL · TSB · Zonas de intensidad' },
    ],
  },
  perfil: {
    title: 'Cuéntanos quién eres',
    subtitle:
      'Estos datos básicos nos permiten ajustar la IA, las zonas de intensidad y la comunidad a tu perfil.',
    mandatory_note:
      'Este es el único paso obligatorio del onboarding — el resto los puedes saltar y completar más tarde.',
    field_first_name_label: 'Nombre',
    field_first_name_placeholder: 'Tu nombre',
    field_last_name_label: 'Apellidos',
    field_last_name_placeholder: 'Tus apellidos',
    field_birthdate_label: 'Fecha de nacimiento',
    field_birthdate_help:
      'Sólo usada para zonas de intensidad y filtros de competición. Edad mínima 14.',
    field_gender_label: 'Género',
    field_gender_options: {
      male: 'Hombre',
      female: 'Mujer',
      prefer_not_say: 'Prefiero no decirlo',
    },
    field_country_label: 'País',
    field_bio_label: 'Bio (opcional)',
    field_bio_placeholder: 'Cuéntanos algo sobre ti y tu experiencia deportiva…',
    field_bio_helper: 'Visible en tu perfil público. Máx 280 caracteres.',
    field_phone_label: 'Teléfono (opcional)',
    field_phone_placeholder: '+34 600 000 000',
    field_phone_helper: 'Sólo para alertas críticas y verificación 2FA. No se comparte.',
    avatar_upload_label: 'Foto de perfil',
    avatar_upload_hint: 'JPG/PNG · máx 5 MB',
    avatar_change: 'Cambiar foto',
    error_required: 'Este campo es obligatorio',
    error_min_age: 'Debes tener al menos 14 años para registrarte',
  },
  deportes: {
    title: '¿Qué deportes practicas?',
    subtitle:
      'Selecciona tus deportes y marca uno como principal. Personalizaremos tu plan, métricas y comunidad.',
    primary_badge: 'Principal',
    select_at_least_one: 'Selecciona al menos un deporte para continuar.',
    ai_suggestion_eyebrow: 'Sugerencia SIKU',
    ai_suggestion_body:
      'Basándonos en deportistas con tu edad y objetivo, te sugerimos comenzar con Running + Fuerza.',
    ai_suggestion_cta: 'Aplicar sugerencia',
    sport_labels: {
      swimming: 'Natación',
      cycling: 'Ciclismo',
      running: 'Running',
      strength: 'Fuerza',
      triathlon: 'Triatlón',
      trail: 'Trail running',
      kayak: 'Kayak',
      hiking: 'Senderismo',
    },
  },
  nivel: {
    title: '¿Cuál es tu nivel?',
    subtitle:
      'Define tu nivel manualmente o deja que SIKU te calibre con un quiz rápido. Podrás ajustarlo más tarde.',
    manual_card_title: 'Lo defino yo',
    manual_card_body: 'Selecciono mi nivel por deporte. Rápido si ya entrenas con métricas.',
    ai_card_title: 'Calibración SIKU',
    ai_card_body: 'Te hago 4 preguntas y propongo un nivel inicial. Recomendado para empezar.',
    level_options: {
      beginner: 'Principiante',
      intermediate: 'Intermedio',
      advanced: 'Avanzado',
      elite: 'Élite / competición',
    },
    experience_label: 'Años de experiencia',
    experience_unit: 'años',
    ai_intro_title: 'SIKU te calibra en 90 segundos',
    ai_intro_body:
      'Te hago 4 preguntas sobre tus mejores marcas, frecuencia y sensación de esfuerzo. Sin tests físicos.',
    ai_intro_cta: 'Empezar quiz',
    ai_quiz_q1:
      '¿Cuántos kilómetros corres en una semana habitual? Si no corres, marca «No aplica».',
    ai_quiz_progress: 'Pregunta {n} de 4',
    ai_result_title: 'Listo. Te calibramos como',
    ai_result_body:
      'Puedes ajustar el nivel manualmente desde Configuración cuando quieras. Esta calibración inicial no afecta a competiciones reales.',
  },
  objetivos: {
    title: '¿Cuáles son tus objetivos?',
    subtitle:
      'Elige uno o varios. Si tienes una competición en mente, añádela y SIKU planificará un macrociclo hacia ella.',
    goal_options: {
      performance: 'Mejorar rendimiento',
      weight_loss: 'Perder peso',
      strength_gain: 'Ganar fuerza',
      competition_prep: 'Preparar competición',
      maintenance: 'Mantener forma',
      injury_recovery: 'Recuperación de lesión',
      fun: 'Diversión',
    },
    target_event_eyebrow: 'Competición objetivo (opcional)',
    target_event_title: '¿Tienes una carrera o evento en el horizonte?',
    target_event_body:
      'Si nos cuentas la fecha, SIKU diseñará un plan macro con periodización clásica + tapering.',
    target_event_cta_add: 'Añadir competición',
    target_event_form_name: 'Nombre del evento',
    target_event_form_date: 'Fecha',
    target_event_form_sport: 'Deporte',
    target_event_form_distance: 'Distancia (km)',
    ai_chat_eyebrow: 'Refinar con SIKU',
    ai_chat_placeholder:
      'Cuéntame algo más sobre tu objetivo (ej. «quiero bajar de 4h en mi primer maratón»)…',
  },
  preferencias: {
    title: 'Tus preferencias semanales',
    subtitle:
      'Frecuencia, duración y ventanas horarias. Conecta dispositivos para sincronizar actividades automáticas.',
    sessions_label: 'Sesiones por semana',
    sessions_unit_singular: 'día/semana',
    sessions_unit_plural: 'días/semana',
    duration_label: 'Duración media de tus sesiones',
    duration_options: {
      '30': '30 min',
      '45': '45 min',
      '60': '1 h',
      '90': '1 h 30 min',
      '120': '2 h',
      '150': '2 h 30 min',
      '180+': '3 h o más',
    },
    availability_eyebrow: 'Disponibilidad horaria',
    availability_help:
      'Marca las franjas en las que sueles entrenar. SIKU ajustará la propuesta semanal a tu disponibilidad.',
    availability_days: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
    availability_slots_morning: 'Mañana (06–12)',
    availability_slots_midday: 'Mediodía (12–17)',
    availability_slots_evening: 'Tarde-noche (17–22)',
    integrations_eyebrow: 'Conecta tus dispositivos',
    integrations_garmin_title: 'Garmin Connect',
    integrations_garmin_body: 'Sincroniza Forerunner, Fenix, Venu, Edge y wearables Garmin.',
    integrations_strava_title: 'Strava',
    integrations_strava_body: 'Importa tus actividades vía webhooks en tiempo real.',
    integrations_apple_title: 'Apple Health',
    integrations_apple_body: 'Sincroniza desde tu iPhone (sólo iOS — pendiente de la app móvil).',
    integrations_connect: 'Conectar',
    integrations_connecting: 'Conectando…',
    integrations_connected: 'Conectado',
    health_eyebrow: 'Salud (opcional)',
    health_consent_label: 'Quiero recibir recomendaciones adaptadas a mi salud',
    health_consent_body:
      'Si activas el consentimiento, podrás añadir lesiones y condiciones desde Ajustes. SIKU las tendrá en cuenta. Cumple RGPD.',
    siku_eyebrow: 'SIKU — tu IA',
    siku_tone_label: '¿Cómo prefieres que te hable SIKU?',
    siku_tone_options: {
      friendly: 'Cercano y motivador',
      pro: 'Profesional y directo',
      strict: 'Riguroso de coach',
    },
  },
  skip_modal: {
    title: '¿Saltar el onboarding?',
    body: 'Podrás retomarlo cuando quieras desde Ajustes. Verás una tarjeta recordatoria en tu Inicio durante 7 días.',
    cancel: 'Seguir aquí',
    confirm: 'Sí, saltar',
    reminder_note: 'Sin tu perfil deportivo, SIKU usará configuración genérica.',
  },
  skip_step_warning: {
    title: 'Saltar este paso',
    body_optional:
      'Podrás completarlo más adelante desde Ajustes. Sin esta info, las recomendaciones serán menos precisas.',
    body_mandatory:
      'Este paso es obligatorio para acceder a TrainingView. Necesitamos al menos tu nombre, fecha de nacimiento y país.',
    cancel: 'Volver',
    confirm: 'Saltar igualmente',
  },
  finish: {
    saving: 'Guardando tu configuración…',
    redirect_message: 'Llevamos tu perfil al Inicio…',
    badge_unlocked: '¡Insignia desbloqueada!',
  },
};

const en: OnboardingDictionary = {
  shell: {
    eyebrow: 'YOUR JOURNEY AS AN ATHLETE STARTS HERE!',
    skip_now: 'Skip for now',
    later_settings: 'Set up later from Settings',
    duration_hint: '~3 minutes · 6 steps · You can go back',
    next: 'Next',
    back: 'Back',
    finish: 'Finish setup',
    saving: 'Saving…',
    skip_step: 'Skip this step',
    mandatory_badge: 'Required',
    optional_badge: 'Optional',
  },
  steps: {
    bienvenida: 'Welcome',
    perfil: 'Profile',
    deportes: 'Sports',
    nivel: 'Level',
    objetivos: 'Goals',
    preferencias: 'Preferences',
  },
  bienvenida: {
    eyebrow: 'YOUR JOURNEY AS AN ATHLETE STARTS HERE!',
    title: 'Hi, welcome to TrainingView',
    subtitle:
      'Set up your profile in just 3 minutes and get your first AI-powered training plan, tailored to you.',
    cta_start: 'Start setup',
    duration_microcopy: '~3 minutes · 6 steps · You can go back',
    value_props: [
      { title: 'AI plans', body: 'Tailored to your level and goals' },
      { title: 'Sync', body: 'Garmin · Strava · Apple Watch' },
      { title: 'Community', body: 'Share and compete with other athletes' },
      { title: 'PRO analytics', body: 'CTL · TSB · Intensity zones' },
    ],
  },
  perfil: {
    title: 'Tell us who you are',
    subtitle:
      'These basics let us tune the AI, your intensity zones and the community to fit your profile.',
    mandatory_note:
      'This is the only required step in onboarding — you can skip the rest and finish them later.',
    field_first_name_label: 'First name',
    field_first_name_placeholder: 'Your first name',
    field_last_name_label: 'Last name',
    field_last_name_placeholder: 'Your last name',
    field_birthdate_label: 'Date of birth',
    field_birthdate_help: 'Only used for intensity zones and competition filters. Minimum age 14.',
    field_gender_label: 'Gender',
    field_gender_options: {
      male: 'Male',
      female: 'Female',
      prefer_not_say: 'Prefer not to say',
    },
    field_country_label: 'Country',
    field_bio_label: 'Bio (optional)',
    field_bio_placeholder: 'Tell us a bit about yourself and your sporting background…',
    field_bio_helper: 'Visible on your public profile. Max 280 characters.',
    field_phone_label: 'Phone (optional)',
    field_phone_placeholder: '+34 600 000 000',
    field_phone_helper: 'Only for critical alerts and 2FA verification. Never shared.',
    avatar_upload_label: 'Profile photo',
    avatar_upload_hint: 'JPG/PNG · max 5 MB',
    avatar_change: 'Change photo',
    error_required: 'This field is required',
    error_min_age: 'You must be at least 14 to sign up',
  },
  deportes: {
    title: 'Which sports do you do?',
    subtitle:
      'Pick your sports and mark one as your main. We will tailor your plan, metrics and community.',
    primary_badge: 'Main',
    select_at_least_one: 'Select at least one sport to continue.',
    ai_suggestion_eyebrow: 'SIKU suggestion',
    ai_suggestion_body:
      'Based on athletes your age with your goal, we suggest starting with Running + Strength.',
    ai_suggestion_cta: 'Apply suggestion',
    sport_labels: {
      swimming: 'Swimming',
      cycling: 'Cycling',
      running: 'Running',
      strength: 'Strength',
      triathlon: 'Triathlon',
      trail: 'Trail running',
      kayak: 'Kayak',
      hiking: 'Hiking',
    },
  },
  nivel: {
    title: 'What is your level?',
    subtitle:
      'Set your level manually or let SIKU calibrate it with a quick quiz. You can adjust it later.',
    manual_card_title: 'I will set it',
    manual_card_body: 'I pick my level per sport. Fast if you already train with metrics.',
    ai_card_title: 'SIKU calibration',
    ai_card_body: 'I ask 4 questions and suggest a starting level. Recommended to begin.',
    level_options: {
      beginner: 'Beginner',
      intermediate: 'Intermediate',
      advanced: 'Advanced',
      elite: 'Elite / competition',
    },
    experience_label: 'Years of experience',
    experience_unit: 'years',
    ai_intro_title: 'SIKU calibrates you in 90 seconds',
    ai_intro_body:
      'I ask 4 questions about your best times, frequency and perceived effort. No fitness tests.',
    ai_intro_cta: 'Start quiz',
    ai_quiz_q1:
      'How many kilometres do you run in a typical week? If you do not run, choose “Not applicable”.',
    ai_quiz_progress: 'Question {n} of 4',
    ai_result_title: 'Done. We calibrated you as',
    ai_result_body:
      'You can adjust your level manually from Settings whenever you like. This initial calibration does not affect real competitions.',
  },
  objetivos: {
    title: 'What are your goals?',
    subtitle:
      'Choose one or more. If you have a race in mind, add it and SIKU will plan a macrocycle towards it.',
    goal_options: {
      performance: 'Improve performance',
      weight_loss: 'Lose weight',
      strength_gain: 'Gain strength',
      competition_prep: 'Prepare for a race',
      maintenance: 'Stay fit',
      injury_recovery: 'Injury recovery',
      fun: 'Fun',
    },
    target_event_eyebrow: 'Target race (optional)',
    target_event_title: 'Got a race or event on the horizon?',
    target_event_body:
      'Tell us the date and SIKU will design a macro plan with classic periodisation + tapering.',
    target_event_cta_add: 'Add race',
    target_event_form_name: 'Event name',
    target_event_form_date: 'Date',
    target_event_form_sport: 'Sport',
    target_event_form_distance: 'Distance (km)',
    ai_chat_eyebrow: 'Refine with SIKU',
    ai_chat_placeholder:
      'Tell me a bit more about your goal (e.g. “I want to go under 4h in my first marathon”)…',
  },
  preferencias: {
    title: 'Your weekly preferences',
    subtitle:
      'Frequency, duration and time windows. Connect your devices to sync activities automatically.',
    sessions_label: 'Sessions per week',
    sessions_unit_singular: 'day/week',
    sessions_unit_plural: 'days/week',
    duration_label: 'Average length of your sessions',
    duration_options: {
      '30': '30 min',
      '45': '45 min',
      '60': '1 h',
      '90': '1 h 30 min',
      '120': '2 h',
      '150': '2 h 30 min',
      '180+': '3 h or more',
    },
    availability_eyebrow: 'Time availability',
    availability_help:
      'Mark the slots when you usually train. SIKU will fit the weekly plan to your availability.',
    availability_days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    availability_slots_morning: 'Morning (06–12)',
    availability_slots_midday: 'Midday (12–17)',
    availability_slots_evening: 'Evening (17–22)',
    integrations_eyebrow: 'Connect your devices',
    integrations_garmin_title: 'Garmin Connect',
    integrations_garmin_body: 'Sync Forerunner, Fenix, Venu, Edge and Garmin wearables.',
    integrations_strava_title: 'Strava',
    integrations_strava_body: 'Import your activities via real-time webhooks.',
    integrations_apple_title: 'Apple Health',
    integrations_apple_body: 'Sync from your iPhone (iOS only — pending the mobile app).',
    integrations_connect: 'Connect',
    integrations_connecting: 'Connecting…',
    integrations_connected: 'Connected',
    health_eyebrow: 'Health (optional)',
    health_consent_label: 'I want recommendations tailored to my health',
    health_consent_body:
      'If you give consent, you can add injuries and conditions from Settings. SIKU will take them into account. GDPR compliant.',
    siku_eyebrow: 'SIKU — your AI',
    siku_tone_label: 'How would you like SIKU to talk to you?',
    siku_tone_options: {
      friendly: 'Friendly and motivating',
      pro: 'Professional and direct',
      strict: 'Tough-coach style',
    },
  },
  skip_modal: {
    title: 'Skip onboarding?',
    body: 'You can pick it up again anytime from Settings. A reminder card will show on your Home for 7 days.',
    cancel: 'Stay here',
    confirm: 'Yes, skip',
    reminder_note: 'Without your sports profile, SIKU will use a generic setup.',
  },
  skip_step_warning: {
    title: 'Skip this step',
    body_optional:
      'You can complete it later from Settings. Without this info, recommendations will be less accurate.',
    body_mandatory:
      'This step is required to access TrainingView. We need at least your name, date of birth and country.',
    cancel: 'Go back',
    confirm: 'Skip anyway',
  },
  finish: {
    saving: 'Saving your setup…',
    redirect_message: 'Taking your profile to Home…',
    badge_unlocked: 'Badge unlocked!',
  },
};

const ca: OnboardingDictionary = {
  shell: {
    eyebrow: 'EL TEU VIATGE COM A ATLETA COMENÇA AQUÍ!',
    skip_now: 'Ometre per ara',
    later_settings: 'Configura-ho més tard des d’Ajustos',
    duration_hint: '~3 minuts · 6 passos · Pots tornar enrere',
    next: 'Següent',
    back: 'Anterior',
    finish: 'Finalitzar la configuració',
    saving: 'Desant…',
    skip_step: 'Ometre aquest pas',
    mandatory_badge: 'Obligatori',
    optional_badge: 'Opcional',
  },
  steps: {
    bienvenida: 'Benvinguda',
    perfil: 'Perfil',
    deportes: 'Esports',
    nivel: 'Nivell',
    objetivos: 'Objectius',
    preferencias: 'Preferències',
  },
  bienvenida: {
    eyebrow: 'EL TEU VIATGE COM A ATLETA COMENÇA AQUÍ!',
    title: 'Hola, et donem la benvinguda a TrainingView',
    subtitle:
      'Configura el teu perfil en només 3 minuts i rebràs el teu primer pla d’entrenament personalitzat amb IA.',
    cta_start: 'Començar la configuració',
    duration_microcopy: '~3 minuts · 6 passos · Pots tornar enrere',
    value_props: [
      { title: 'Plans amb IA', body: 'Personalitzats al teu nivell i objectius' },
      { title: 'Sincronització', body: 'Garmin · Strava · Apple Watch' },
      { title: 'Comunitat', body: 'Comparteix i competeix amb altres atletes' },
      { title: 'Analítiques PRO', body: 'CTL · TSB · Zones d’intensitat' },
    ],
  },
  perfil: {
    title: 'Explica’ns qui ets',
    subtitle:
      'Aquestes dades bàsiques ens permeten ajustar la IA, les zones d’intensitat i la comunitat al teu perfil.',
    mandatory_note:
      'Aquest és l’únic pas obligatori de l’onboarding — la resta els pots ometre i completar més tard.',
    field_first_name_label: 'Nom',
    field_first_name_placeholder: 'El teu nom',
    field_last_name_label: 'Cognoms',
    field_last_name_placeholder: 'Els teus cognoms',
    field_birthdate_label: 'Data de naixement',
    field_birthdate_help:
      'Només s’utilitza per a les zones d’intensitat i els filtres de competició. Edat mínima 14.',
    field_gender_label: 'Gènere',
    field_gender_options: {
      male: 'Home',
      female: 'Dona',
      prefer_not_say: 'Prefereixo no dir-ho',
    },
    field_country_label: 'País',
    field_bio_label: 'Bio (opcional)',
    field_bio_placeholder: 'Explica’ns alguna cosa sobre tu i la teva experiència esportiva…',
    field_bio_helper: 'Visible al teu perfil públic. Màx. 280 caràcters.',
    field_phone_label: 'Telèfon (opcional)',
    field_phone_placeholder: '+34 600 000 000',
    field_phone_helper: 'Només per a alertes crítiques i verificació 2FA. No es comparteix.',
    avatar_upload_label: 'Foto de perfil',
    avatar_upload_hint: 'JPG/PNG · màx. 5 MB',
    avatar_change: 'Canviar la foto',
    error_required: 'Aquest camp és obligatori',
    error_min_age: 'Has de tenir com a mínim 14 anys per registrar-te',
  },
  deportes: {
    title: 'Quins esports practiques?',
    subtitle:
      'Selecciona els teus esports i marca’n un com a principal. Personalitzarem el teu pla, mètriques i comunitat.',
    primary_badge: 'Principal',
    select_at_least_one: 'Selecciona almenys un esport per continuar.',
    ai_suggestion_eyebrow: 'Suggeriment SIKU',
    ai_suggestion_body:
      'A partir d’esportistes de la teva edat i objectiu, et suggerim començar amb Running + Força.',
    ai_suggestion_cta: 'Aplicar el suggeriment',
    sport_labels: {
      swimming: 'Natació',
      cycling: 'Ciclisme',
      running: 'Running',
      strength: 'Força',
      triathlon: 'Triatló',
      trail: 'Trail running',
      kayak: 'Kayak',
      hiking: 'Senderisme',
    },
  },
  nivel: {
    title: 'Quin és el teu nivell?',
    subtitle:
      'Defineix el teu nivell manualment o deixa que SIKU et calibri amb un test ràpid. El podràs ajustar més tard.',
    manual_card_title: 'El defineixo jo',
    manual_card_body: 'Selecciono el meu nivell per esport. Ràpid si ja entrenes amb mètriques.',
    ai_card_title: 'Calibratge SIKU',
    ai_card_body: 'Et faig 4 preguntes i et proposo un nivell inicial. Recomanat per començar.',
    level_options: {
      beginner: 'Principiant',
      intermediate: 'Intermedi',
      advanced: 'Avançat',
      elite: 'Elit / competició',
    },
    experience_label: 'Anys d’experiència',
    experience_unit: 'anys',
    ai_intro_title: 'SIKU et calibra en 90 segons',
    ai_intro_body:
      'Et faig 4 preguntes sobre les teves millors marques, freqüència i sensació d’esforç. Sense tests físics.',
    ai_intro_cta: 'Començar el test',
    ai_quiz_q1:
      'Quants quilòmetres corres en una setmana habitual? Si no corres, marca «No aplica».',
    ai_quiz_progress: 'Pregunta {n} de 4',
    ai_result_title: 'Llest. T’hem calibrat com a',
    ai_result_body:
      'Pots ajustar el nivell manualment des de Configuració quan vulguis. Aquest calibratge inicial no afecta les competicions reals.',
  },
  objetivos: {
    title: 'Quins són els teus objectius?',
    subtitle:
      'Tria’n un o diversos. Si tens una competició al cap, afegeix-la i SIKU planificarà un macrocicle cap a ella.',
    goal_options: {
      performance: 'Millorar el rendiment',
      weight_loss: 'Perdre pes',
      strength_gain: 'Guanyar força',
      competition_prep: 'Preparar una competició',
      maintenance: 'Mantenir la forma',
      injury_recovery: 'Recuperació de lesió',
      fun: 'Diversió',
    },
    target_event_eyebrow: 'Competició objectiu (opcional)',
    target_event_title: 'Tens una cursa o un esdeveniment a l’horitzó?',
    target_event_body:
      'Si ens dius la data, SIKU dissenyarà un pla macro amb periodització clàssica + tapering.',
    target_event_cta_add: 'Afegir competició',
    target_event_form_name: 'Nom de l’esdeveniment',
    target_event_form_date: 'Data',
    target_event_form_sport: 'Esport',
    target_event_form_distance: 'Distància (km)',
    ai_chat_eyebrow: 'Refinar amb SIKU',
    ai_chat_placeholder:
      'Explica’m alguna cosa més sobre el teu objectiu (p. ex. «vull baixar de 4h al meu primer marató»)…',
  },
  preferencias: {
    title: 'Les teves preferències setmanals',
    subtitle:
      'Freqüència, durada i franges horàries. Connecta dispositius per sincronitzar activitats automàticament.',
    sessions_label: 'Sessions per setmana',
    sessions_unit_singular: 'dia/setmana',
    sessions_unit_plural: 'dies/setmana',
    duration_label: 'Durada mitjana de les teves sessions',
    duration_options: {
      '30': '30 min',
      '45': '45 min',
      '60': '1 h',
      '90': '1 h 30 min',
      '120': '2 h',
      '150': '2 h 30 min',
      '180+': '3 h o més',
    },
    availability_eyebrow: 'Disponibilitat horària',
    availability_help:
      'Marca les franges en què sols entrenar. SIKU ajustarà la proposta setmanal a la teva disponibilitat.',
    availability_days: ['Dl', 'Dt', 'Dc', 'Dj', 'Dv', 'Ds', 'Dg'],
    availability_slots_morning: 'Matí (06–12)',
    availability_slots_midday: 'Migdia (12–17)',
    availability_slots_evening: 'Tarda-vespre (17–22)',
    integrations_eyebrow: 'Connecta els teus dispositius',
    integrations_garmin_title: 'Garmin Connect',
    integrations_garmin_body: 'Sincronitza Forerunner, Fenix, Venu, Edge i wearables Garmin.',
    integrations_strava_title: 'Strava',
    integrations_strava_body: 'Importa les teves activitats via webhooks en temps real.',
    integrations_apple_title: 'Apple Health',
    integrations_apple_body: 'Sincronitza des del teu iPhone (només iOS — pendent de l’app mòbil).',
    integrations_connect: 'Connectar',
    integrations_connecting: 'Connectant…',
    integrations_connected: 'Connectat',
    health_eyebrow: 'Salut (opcional)',
    health_consent_label: 'Vull rebre recomanacions adaptades a la meva salut',
    health_consent_body:
      'Si actives el consentiment, podràs afegir lesions i condicions des d’Ajustos. SIKU les tindrà en compte. Compleix el RGPD.',
    siku_eyebrow: 'SIKU — la teva IA',
    siku_tone_label: 'Com prefereixes que et parli SIKU?',
    siku_tone_options: {
      friendly: 'Proper i motivador',
      pro: 'Professional i directe',
      strict: 'Rigorós d’entrenador',
    },
  },
  skip_modal: {
    title: 'Ometre l’onboarding?',
    body: 'El podràs reprendre quan vulguis des d’Ajustos. Veuràs una targeta recordatori a l’Inici durant 7 dies.',
    cancel: 'Quedar-me aquí',
    confirm: 'Sí, ometre',
    reminder_note: 'Sense el teu perfil esportiu, SIKU farà servir una configuració genèrica.',
  },
  skip_step_warning: {
    title: 'Ometre aquest pas',
    body_optional:
      'El podràs completar més endavant des d’Ajustos. Sense aquesta informació, les recomanacions seran menys precises.',
    body_mandatory:
      'Aquest pas és obligatori per accedir a TrainingView. Necessitem com a mínim el teu nom, data de naixement i país.',
    cancel: 'Tornar',
    confirm: 'Ometre igualment',
  },
  finish: {
    saving: 'Desant la teva configuració…',
    redirect_message: 'Portem el teu perfil a l’Inici…',
    badge_unlocked: 'Insígnia desbloquejada!',
  },
};

const fr: OnboardingDictionary = {
  shell: {
    eyebrow: 'VOTRE PARCOURS D’ATHLÈTE COMMENCE ICI !',
    skip_now: 'Passer pour l’instant',
    later_settings: 'Configurer plus tard depuis les Réglages',
    duration_hint: '~3 minutes · 6 étapes · Vous pouvez revenir en arrière',
    next: 'Suivant',
    back: 'Précédent',
    finish: 'Terminer la configuration',
    saving: 'Enregistrement…',
    skip_step: 'Passer cette étape',
    mandatory_badge: 'Obligatoire',
    optional_badge: 'Facultatif',
  },
  steps: {
    bienvenida: 'Bienvenue',
    perfil: 'Profil',
    deportes: 'Sports',
    nivel: 'Niveau',
    objetivos: 'Objectifs',
    preferencias: 'Préférences',
  },
  bienvenida: {
    eyebrow: 'VOTRE PARCOURS D’ATHLÈTE COMMENCE ICI !',
    title: 'Bonjour et bienvenue sur TrainingView',
    subtitle:
      'Configurez votre profil en 3 minutes seulement et recevez votre premier plan d’entraînement personnalisé par l’IA.',
    cta_start: 'Démarrer la configuration',
    duration_microcopy: '~3 minutes · 6 étapes · Vous pouvez revenir en arrière',
    value_props: [
      { title: 'Plans par IA', body: 'Adaptés à votre niveau et vos objectifs' },
      { title: 'Synchronisation', body: 'Garmin · Strava · Apple Watch' },
      { title: 'Communauté', body: 'Partagez et rivalisez avec d’autres athlètes' },
      { title: 'Analyses PRO', body: 'CTL · TSB · Zones d’intensité' },
    ],
  },
  perfil: {
    title: 'Dites-nous qui vous êtes',
    subtitle:
      'Ces informations de base nous permettent d’ajuster l’IA, les zones d’intensité et la communauté à votre profil.',
    mandatory_note:
      'C’est la seule étape obligatoire de l’onboarding — vous pouvez passer le reste et le compléter plus tard.',
    field_first_name_label: 'Prénom',
    field_first_name_placeholder: 'Votre prénom',
    field_last_name_label: 'Nom',
    field_last_name_placeholder: 'Votre nom',
    field_birthdate_label: 'Date de naissance',
    field_birthdate_help:
      'Utilisée uniquement pour les zones d’intensité et les filtres de compétition. Âge minimum 14 ans.',
    field_gender_label: 'Genre',
    field_gender_options: {
      male: 'Homme',
      female: 'Femme',
      prefer_not_say: 'Je préfère ne pas le dire',
    },
    field_country_label: 'Pays',
    field_bio_label: 'Bio (facultatif)',
    field_bio_placeholder: 'Parlez-nous un peu de vous et de votre expérience sportive…',
    field_bio_helper: 'Visible sur votre profil public. 280 caractères max.',
    field_phone_label: 'Téléphone (facultatif)',
    field_phone_placeholder: '+34 600 000 000',
    field_phone_helper:
      'Uniquement pour les alertes critiques et la vérification 2FA. Jamais partagé.',
    avatar_upload_label: 'Photo de profil',
    avatar_upload_hint: 'JPG/PNG · 5 Mo max',
    avatar_change: 'Changer la photo',
    error_required: 'Ce champ est obligatoire',
    error_min_age: 'Vous devez avoir au moins 14 ans pour vous inscrire',
  },
  deportes: {
    title: 'Quels sports pratiquez-vous ?',
    subtitle:
      'Sélectionnez vos sports et désignez-en un comme principal. Nous personnaliserons votre plan, vos métriques et la communauté.',
    primary_badge: 'Principal',
    select_at_least_one: 'Sélectionnez au moins un sport pour continuer.',
    ai_suggestion_eyebrow: 'Suggestion SIKU',
    ai_suggestion_body:
      'D’après les sportifs de votre âge ayant le même objectif, nous vous suggérons de commencer par Running + Renforcement.',
    ai_suggestion_cta: 'Appliquer la suggestion',
    sport_labels: {
      swimming: 'Natation',
      cycling: 'Cyclisme',
      running: 'Running',
      strength: 'Renforcement',
      triathlon: 'Triathlon',
      trail: 'Trail running',
      kayak: 'Kayak',
      hiking: 'Randonnée',
    },
  },
  nivel: {
    title: 'Quel est votre niveau ?',
    subtitle:
      'Définissez votre niveau manuellement ou laissez SIKU le calibrer avec un quiz rapide. Vous pourrez l’ajuster plus tard.',
    manual_card_title: 'Je le définis',
    manual_card_body:
      'Je choisis mon niveau par sport. Rapide si vous vous entraînez déjà avec des métriques.',
    ai_card_title: 'Calibrage SIKU',
    ai_card_body:
      'Je vous pose 4 questions et propose un niveau de départ. Recommandé pour commencer.',
    level_options: {
      beginner: 'Débutant',
      intermediate: 'Intermédiaire',
      advanced: 'Avancé',
      elite: 'Élite / compétition',
    },
    experience_label: 'Années d’expérience',
    experience_unit: 'ans',
    ai_intro_title: 'SIKU vous calibre en 90 secondes',
    ai_intro_body:
      'Je vous pose 4 questions sur vos meilleurs temps, votre fréquence et votre ressenti d’effort. Sans tests physiques.',
    ai_intro_cta: 'Démarrer le quiz',
    ai_quiz_q1:
      'Combien de kilomètres courez-vous dans une semaine type ? Si vous ne courez pas, choisissez « Non applicable ».',
    ai_quiz_progress: 'Question {n} sur 4',
    ai_result_title: 'C’est fait. Nous vous avons calibré comme',
    ai_result_body:
      'Vous pouvez ajuster votre niveau manuellement depuis les Réglages quand vous le souhaitez. Ce calibrage initial n’affecte pas les compétitions réelles.',
  },
  objetivos: {
    title: 'Quels sont vos objectifs ?',
    subtitle:
      'Choisissez-en un ou plusieurs. Si vous avez une compétition en tête, ajoutez-la et SIKU planifiera un macrocycle vers celle-ci.',
    goal_options: {
      performance: 'Améliorer la performance',
      weight_loss: 'Perdre du poids',
      strength_gain: 'Gagner en force',
      competition_prep: 'Préparer une compétition',
      maintenance: 'Garder la forme',
      injury_recovery: 'Récupération de blessure',
      fun: 'Plaisir',
    },
    target_event_eyebrow: 'Compétition objectif (facultatif)',
    target_event_title: 'Une course ou un événement à l’horizon ?',
    target_event_body:
      'Donnez-nous la date et SIKU concevra un plan macro avec périodisation classique + affûtage.',
    target_event_cta_add: 'Ajouter une compétition',
    target_event_form_name: 'Nom de l’événement',
    target_event_form_date: 'Date',
    target_event_form_sport: 'Sport',
    target_event_form_distance: 'Distance (km)',
    ai_chat_eyebrow: 'Affiner avec SIKU',
    ai_chat_placeholder:
      'Parlez-moi davantage de votre objectif (ex. « je veux passer sous les 4h à mon premier marathon »)…',
  },
  preferencias: {
    title: 'Vos préférences hebdomadaires',
    subtitle:
      'Fréquence, durée et créneaux horaires. Connectez vos appareils pour synchroniser automatiquement vos activités.',
    sessions_label: 'Séances par semaine',
    sessions_unit_singular: 'jour/semaine',
    sessions_unit_plural: 'jours/semaine',
    duration_label: 'Durée moyenne de vos séances',
    duration_options: {
      '30': '30 min',
      '45': '45 min',
      '60': '1 h',
      '90': '1 h 30',
      '120': '2 h',
      '150': '2 h 30',
      '180+': '3 h ou plus',
    },
    availability_eyebrow: 'Disponibilité horaire',
    availability_help:
      'Indiquez les créneaux où vous vous entraînez habituellement. SIKU adaptera la proposition hebdomadaire à votre disponibilité.',
    availability_days: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
    availability_slots_morning: 'Matin (06–12)',
    availability_slots_midday: 'Midi (12–17)',
    availability_slots_evening: 'Soir (17–22)',
    integrations_eyebrow: 'Connectez vos appareils',
    integrations_garmin_title: 'Garmin Connect',
    integrations_garmin_body: 'Synchronisez Forerunner, Fenix, Venu, Edge et les wearables Garmin.',
    integrations_strava_title: 'Strava',
    integrations_strava_body: 'Importez vos activités via des webhooks en temps réel.',
    integrations_apple_title: 'Apple Health',
    integrations_apple_body:
      'Synchronisez depuis votre iPhone (iOS uniquement — en attente de l’app mobile).',
    integrations_connect: 'Connecter',
    integrations_connecting: 'Connexion…',
    integrations_connected: 'Connecté',
    health_eyebrow: 'Santé (facultatif)',
    health_consent_label: 'Je souhaite recevoir des recommandations adaptées à ma santé',
    health_consent_body:
      'Si vous donnez votre consentement, vous pourrez ajouter blessures et conditions depuis les Réglages. SIKU en tiendra compte. Conforme au RGPD.',
    siku_eyebrow: 'SIKU — votre IA',
    siku_tone_label: 'Comment préférez-vous que SIKU vous parle ?',
    siku_tone_options: {
      friendly: 'Proche et motivant',
      pro: 'Professionnel et direct',
      strict: 'Rigoureux comme un coach',
    },
  },
  skip_modal: {
    title: 'Passer l’onboarding ?',
    body: 'Vous pourrez le reprendre quand vous voudrez depuis les Réglages. Une carte de rappel s’affichera sur votre Accueil pendant 7 jours.',
    cancel: 'Rester ici',
    confirm: 'Oui, passer',
    reminder_note: 'Sans votre profil sportif, SIKU utilisera une configuration générique.',
  },
  skip_step_warning: {
    title: 'Passer cette étape',
    body_optional:
      'Vous pourrez la compléter plus tard depuis les Réglages. Sans cette information, les recommandations seront moins précises.',
    body_mandatory:
      'Cette étape est obligatoire pour accéder à TrainingView. Il nous faut au moins votre nom, votre date de naissance et votre pays.',
    cancel: 'Revenir',
    confirm: 'Passer quand même',
  },
  finish: {
    saving: 'Enregistrement de votre configuration…',
    redirect_message: 'Nous amenons votre profil vers l’Accueil…',
    badge_unlocked: 'Badge débloqué !',
  },
};

const de: OnboardingDictionary = {
  shell: {
    eyebrow: 'DEINE REISE ALS ATHLET BEGINNT HIER!',
    skip_now: 'Vorerst überspringen',
    later_settings: 'Später in den Einstellungen einrichten',
    duration_hint: '~3 Minuten · 6 Schritte · Du kannst zurückgehen',
    next: 'Weiter',
    back: 'Zurück',
    finish: 'Einrichtung abschließen',
    saving: 'Wird gespeichert…',
    skip_step: 'Diesen Schritt überspringen',
    mandatory_badge: 'Pflicht',
    optional_badge: 'Optional',
  },
  steps: {
    bienvenida: 'Willkommen',
    perfil: 'Profil',
    deportes: 'Sportarten',
    nivel: 'Niveau',
    objetivos: 'Ziele',
    preferencias: 'Präferenzen',
  },
  bienvenida: {
    eyebrow: 'DEINE REISE ALS ATHLET BEGINNT HIER!',
    title: 'Hallo und willkommen bei TrainingView',
    subtitle:
      'Richte dein Profil in nur 3 Minuten ein und erhalte deinen ersten persönlichen Trainingsplan mit KI.',
    cta_start: 'Einrichtung starten',
    duration_microcopy: '~3 Minuten · 6 Schritte · Du kannst zurückgehen',
    value_props: [
      { title: 'KI-Pläne', body: 'Auf dein Niveau und deine Ziele zugeschnitten' },
      { title: 'Synchronisierung', body: 'Garmin · Strava · Apple Watch' },
      { title: 'Community', body: 'Teile und miss dich mit anderen Athleten' },
      { title: 'PRO-Analysen', body: 'CTL · TSB · Intensitätszonen' },
    ],
  },
  perfil: {
    title: 'Erzähl uns, wer du bist',
    subtitle:
      'Mit diesen Basisdaten passen wir die KI, deine Intensitätszonen und die Community an dein Profil an.',
    mandatory_note:
      'Das ist der einzige Pflichtschritt im Onboarding — den Rest kannst du überspringen und später erledigen.',
    field_first_name_label: 'Vorname',
    field_first_name_placeholder: 'Dein Vorname',
    field_last_name_label: 'Nachname',
    field_last_name_placeholder: 'Dein Nachname',
    field_birthdate_label: 'Geburtsdatum',
    field_birthdate_help:
      'Wird nur für Intensitätszonen und Wettkampffilter verwendet. Mindestalter 14.',
    field_gender_label: 'Geschlecht',
    field_gender_options: {
      male: 'Männlich',
      female: 'Weiblich',
      prefer_not_say: 'Keine Angabe',
    },
    field_country_label: 'Land',
    field_bio_label: 'Bio (optional)',
    field_bio_placeholder: 'Erzähl uns etwas über dich und deine sportliche Erfahrung…',
    field_bio_helper: 'Auf deinem öffentlichen Profil sichtbar. Max. 280 Zeichen.',
    field_phone_label: 'Telefon (optional)',
    field_phone_placeholder: '+34 600 000 000',
    field_phone_helper: 'Nur für kritische Hinweise und 2FA-Verifizierung. Wird nicht geteilt.',
    avatar_upload_label: 'Profilfoto',
    avatar_upload_hint: 'JPG/PNG · max. 5 MB',
    avatar_change: 'Foto ändern',
    error_required: 'Dieses Feld ist erforderlich',
    error_min_age: 'Du musst mindestens 14 Jahre alt sein, um dich zu registrieren',
  },
  deportes: {
    title: 'Welche Sportarten machst du?',
    subtitle:
      'Wähle deine Sportarten und markiere eine als Hauptsportart. Wir passen deinen Plan, deine Metriken und die Community an.',
    primary_badge: 'Hauptsportart',
    select_at_least_one: 'Wähle mindestens eine Sportart aus, um fortzufahren.',
    ai_suggestion_eyebrow: 'SIKU-Vorschlag',
    ai_suggestion_body:
      'Basierend auf Sportlern in deinem Alter mit deinem Ziel empfehlen wir, mit Running + Kraft zu starten.',
    ai_suggestion_cta: 'Vorschlag übernehmen',
    sport_labels: {
      swimming: 'Schwimmen',
      cycling: 'Radfahren',
      running: 'Running',
      strength: 'Kraft',
      triathlon: 'Triathlon',
      trail: 'Trailrunning',
      kayak: 'Kajak',
      hiking: 'Wandern',
    },
  },
  nivel: {
    title: 'Wie ist dein Niveau?',
    subtitle:
      'Lege dein Niveau manuell fest oder lass SIKU es mit einem kurzen Quiz kalibrieren. Du kannst es später anpassen.',
    manual_card_title: 'Ich lege es fest',
    manual_card_body:
      'Ich wähle mein Niveau pro Sportart. Schnell, wenn du schon mit Metriken trainierst.',
    ai_card_title: 'SIKU-Kalibrierung',
    ai_card_body:
      'Ich stelle dir 4 Fragen und schlage ein Startniveau vor. Zum Einstieg empfohlen.',
    level_options: {
      beginner: 'Anfänger',
      intermediate: 'Fortgeschritten',
      advanced: 'Erfahren',
      elite: 'Elite / Wettkampf',
    },
    experience_label: 'Jahre Erfahrung',
    experience_unit: 'Jahre',
    ai_intro_title: 'SIKU kalibriert dich in 90 Sekunden',
    ai_intro_body:
      'Ich stelle dir 4 Fragen zu deinen Bestzeiten, deiner Häufigkeit und deinem Anstrengungsgefühl. Ohne Leistungstests.',
    ai_intro_cta: 'Quiz starten',
    ai_quiz_q1:
      'Wie viele Kilometer läufst du in einer typischen Woche? Wenn du nicht läufst, wähle „Nicht zutreffend“.',
    ai_quiz_progress: 'Frage {n} von 4',
    ai_result_title: 'Fertig. Wir haben dich eingestuft als',
    ai_result_body:
      'Du kannst dein Niveau jederzeit manuell in den Einstellungen anpassen. Diese erste Kalibrierung wirkt sich nicht auf echte Wettkämpfe aus.',
  },
  objetivos: {
    title: 'Was sind deine Ziele?',
    subtitle:
      'Wähle eines oder mehrere aus. Wenn du einen Wettkampf im Kopf hast, füge ihn hinzu und SIKU plant einen Makrozyklus darauf hin.',
    goal_options: {
      performance: 'Leistung verbessern',
      weight_loss: 'Abnehmen',
      strength_gain: 'Kraft aufbauen',
      competition_prep: 'Wettkampf vorbereiten',
      maintenance: 'Form halten',
      injury_recovery: 'Verletzungsreha',
      fun: 'Spaß',
    },
    target_event_eyebrow: 'Zielwettkampf (optional)',
    target_event_title: 'Hast du ein Rennen oder Event am Horizont?',
    target_event_body:
      'Nenn uns das Datum und SIKU entwirft einen Makroplan mit klassischer Periodisierung + Tapering.',
    target_event_cta_add: 'Wettkampf hinzufügen',
    target_event_form_name: 'Name des Events',
    target_event_form_date: 'Datum',
    target_event_form_sport: 'Sportart',
    target_event_form_distance: 'Distanz (km)',
    ai_chat_eyebrow: 'Mit SIKU verfeinern',
    ai_chat_placeholder:
      'Erzähl mir mehr über dein Ziel (z. B. „Ich will bei meinem ersten Marathon unter 4 Std. bleiben“)…',
  },
  preferencias: {
    title: 'Deine wöchentlichen Präferenzen',
    subtitle:
      'Häufigkeit, Dauer und Zeitfenster. Verbinde Geräte, um Aktivitäten automatisch zu synchronisieren.',
    sessions_label: 'Einheiten pro Woche',
    sessions_unit_singular: 'Tag/Woche',
    sessions_unit_plural: 'Tage/Woche',
    duration_label: 'Durchschnittliche Dauer deiner Einheiten',
    duration_options: {
      '30': '30 Min.',
      '45': '45 Min.',
      '60': '1 Std.',
      '90': '1 Std. 30 Min.',
      '120': '2 Std.',
      '150': '2 Std. 30 Min.',
      '180+': '3 Std. oder mehr',
    },
    availability_eyebrow: 'Zeitliche Verfügbarkeit',
    availability_help:
      'Markiere die Zeitfenster, in denen du normalerweise trainierst. SIKU passt den Wochenplan an deine Verfügbarkeit an.',
    availability_days: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'],
    availability_slots_morning: 'Morgen (06–12)',
    availability_slots_midday: 'Mittag (12–17)',
    availability_slots_evening: 'Abend (17–22)',
    integrations_eyebrow: 'Verbinde deine Geräte',
    integrations_garmin_title: 'Garmin Connect',
    integrations_garmin_body: 'Synchronisiere Forerunner, Fenix, Venu, Edge und Garmin-Wearables.',
    integrations_strava_title: 'Strava',
    integrations_strava_body: 'Importiere deine Aktivitäten per Echtzeit-Webhooks.',
    integrations_apple_title: 'Apple Health',
    integrations_apple_body: 'Synchronisiere von deinem iPhone (nur iOS — die mobile App folgt).',
    integrations_connect: 'Verbinden',
    integrations_connecting: 'Verbinde…',
    integrations_connected: 'Verbunden',
    health_eyebrow: 'Gesundheit (optional)',
    health_consent_label: 'Ich möchte auf meine Gesundheit abgestimmte Empfehlungen erhalten',
    health_consent_body:
      'Wenn du die Einwilligung aktivierst, kannst du Verletzungen und Beschwerden in den Einstellungen hinzufügen. SIKU berücksichtigt sie. DSGVO-konform.',
    siku_eyebrow: 'SIKU — deine KI',
    siku_tone_label: 'Wie soll SIKU mit dir sprechen?',
    siku_tone_options: {
      friendly: 'Nahbar und motivierend',
      pro: 'Professionell und direkt',
      strict: 'Streng wie ein Coach',
    },
  },
  skip_modal: {
    title: 'Onboarding überspringen?',
    body: 'Du kannst es jederzeit in den Einstellungen fortsetzen. Auf deiner Startseite siehst du 7 Tage lang eine Erinnerungskarte.',
    cancel: 'Hier bleiben',
    confirm: 'Ja, überspringen',
    reminder_note: 'Ohne dein Sportprofil nutzt SIKU eine generische Konfiguration.',
  },
  skip_step_warning: {
    title: 'Diesen Schritt überspringen',
    body_optional:
      'Du kannst ihn später in den Einstellungen abschließen. Ohne diese Angaben sind die Empfehlungen weniger genau.',
    body_mandatory:
      'Dieser Schritt ist erforderlich, um TrainingView zu nutzen. Wir brauchen mindestens deinen Namen, dein Geburtsdatum und dein Land.',
    cancel: 'Zurück',
    confirm: 'Trotzdem überspringen',
  },
  finish: {
    saving: 'Deine Konfiguration wird gespeichert…',
    redirect_message: 'Wir bringen dein Profil zur Startseite…',
    badge_unlocked: 'Abzeichen freigeschaltet!',
  },
};

const it: OnboardingDictionary = {
  shell: {
    eyebrow: 'IL TUO PERCORSO DA ATLETA INIZIA QUI!',
    skip_now: 'Salta per ora',
    later_settings: 'Configura più tardi dalle Impostazioni',
    duration_hint: '~3 minuti · 6 passi · Puoi tornare indietro',
    next: 'Avanti',
    back: 'Indietro',
    finish: 'Completa la configurazione',
    saving: 'Salvataggio…',
    skip_step: 'Salta questo passaggio',
    mandatory_badge: 'Obbligatorio',
    optional_badge: 'Facoltativo',
  },
  steps: {
    bienvenida: 'Benvenuto',
    perfil: 'Profilo',
    deportes: 'Sport',
    nivel: 'Livello',
    objetivos: 'Obiettivi',
    preferencias: 'Preferenze',
  },
  bienvenida: {
    eyebrow: 'IL TUO PERCORSO DA ATLETA INIZIA QUI!',
    title: 'Ciao, ti diamo il benvenuto su TrainingView',
    subtitle:
      'Configura il tuo profilo in soli 3 minuti e ricevi il tuo primo piano di allenamento personalizzato con l’IA.',
    cta_start: 'Inizia la configurazione',
    duration_microcopy: '~3 minuti · 6 passi · Puoi tornare indietro',
    value_props: [
      { title: 'Piani con IA', body: 'Personalizzati sul tuo livello e i tuoi obiettivi' },
      { title: 'Sincronizzazione', body: 'Garmin · Strava · Apple Watch' },
      { title: 'Community', body: 'Condividi e gareggia con altri atleti' },
      { title: 'Analisi PRO', body: 'CTL · TSB · Zone di intensità' },
    ],
  },
  perfil: {
    title: 'Raccontaci chi sei',
    subtitle:
      'Questi dati di base ci permettono di adattare l’IA, le zone di intensità e la community al tuo profilo.',
    mandatory_note:
      'Questo è l’unico passaggio obbligatorio dell’onboarding — il resto puoi saltarlo e completarlo più tardi.',
    field_first_name_label: 'Nome',
    field_first_name_placeholder: 'Il tuo nome',
    field_last_name_label: 'Cognome',
    field_last_name_placeholder: 'Il tuo cognome',
    field_birthdate_label: 'Data di nascita',
    field_birthdate_help:
      'Usata solo per le zone di intensità e i filtri di competizione. Età minima 14 anni.',
    field_gender_label: 'Genere',
    field_gender_options: {
      male: 'Uomo',
      female: 'Donna',
      prefer_not_say: 'Preferisco non dirlo',
    },
    field_country_label: 'Paese',
    field_bio_label: 'Bio (facoltativa)',
    field_bio_placeholder: 'Raccontaci qualcosa su di te e sulla tua esperienza sportiva…',
    field_bio_helper: 'Visibile sul tuo profilo pubblico. Max 280 caratteri.',
    field_phone_label: 'Telefono (facoltativo)',
    field_phone_placeholder: '+34 600 000 000',
    field_phone_helper: 'Solo per avvisi critici e verifica 2FA. Non viene condiviso.',
    avatar_upload_label: 'Foto profilo',
    avatar_upload_hint: 'JPG/PNG · max 5 MB',
    avatar_change: 'Cambia foto',
    error_required: 'Questo campo è obbligatorio',
    error_min_age: 'Devi avere almeno 14 anni per registrarti',
  },
  deportes: {
    title: 'Quali sport pratichi?',
    subtitle:
      'Seleziona i tuoi sport e contrassegnane uno come principale. Personalizzeremo piano, metriche e community.',
    primary_badge: 'Principale',
    select_at_least_one: 'Seleziona almeno uno sport per continuare.',
    ai_suggestion_eyebrow: 'Suggerimento SIKU',
    ai_suggestion_body:
      'In base agli sportivi della tua età con il tuo obiettivo, ti suggeriamo di iniziare con Running + Forza.',
    ai_suggestion_cta: 'Applica il suggerimento',
    sport_labels: {
      swimming: 'Nuoto',
      cycling: 'Ciclismo',
      running: 'Running',
      strength: 'Forza',
      triathlon: 'Triathlon',
      trail: 'Trail running',
      kayak: 'Kayak',
      hiking: 'Escursionismo',
    },
  },
  nivel: {
    title: 'Qual è il tuo livello?',
    subtitle:
      'Definisci il tuo livello manualmente o lascia che SIKU ti calibri con un quiz rapido. Potrai modificarlo in seguito.',
    manual_card_title: 'Lo definisco io',
    manual_card_body:
      'Scelgo il mio livello per ogni sport. Veloce se ti alleni già con le metriche.',
    ai_card_title: 'Calibrazione SIKU',
    ai_card_body: 'Ti faccio 4 domande e propongo un livello iniziale. Consigliato per cominciare.',
    level_options: {
      beginner: 'Principiante',
      intermediate: 'Intermedio',
      advanced: 'Avanzato',
      elite: 'Élite / competizione',
    },
    experience_label: 'Anni di esperienza',
    experience_unit: 'anni',
    ai_intro_title: 'SIKU ti calibra in 90 secondi',
    ai_intro_body:
      'Ti faccio 4 domande sui tuoi tempi migliori, sulla frequenza e sulla percezione dello sforzo. Senza test fisici.',
    ai_intro_cta: 'Inizia il quiz',
    ai_quiz_q1:
      'Quanti chilometri corri in una settimana tipica? Se non corri, seleziona «Non applicabile».',
    ai_quiz_progress: 'Domanda {n} di 4',
    ai_result_title: 'Fatto. Ti abbiamo calibrato come',
    ai_result_body:
      'Puoi modificare il livello manualmente dalle Impostazioni quando vuoi. Questa calibrazione iniziale non influisce sulle competizioni reali.',
  },
  objetivos: {
    title: 'Quali sono i tuoi obiettivi?',
    subtitle:
      'Scegline uno o più. Se hai una competizione in mente, aggiungila e SIKU pianificherà un macrociclo verso di essa.',
    goal_options: {
      performance: 'Migliorare la performance',
      weight_loss: 'Perdere peso',
      strength_gain: 'Aumentare la forza',
      competition_prep: 'Preparare una competizione',
      maintenance: 'Mantenere la forma',
      injury_recovery: 'Recupero da infortunio',
      fun: 'Divertimento',
    },
    target_event_eyebrow: 'Competizione obiettivo (facoltativa)',
    target_event_title: 'Hai una gara o un evento all’orizzonte?',
    target_event_body:
      'Dacci la data e SIKU progetterà un piano macro con periodizzazione classica + tapering.',
    target_event_cta_add: 'Aggiungi competizione',
    target_event_form_name: 'Nome dell’evento',
    target_event_form_date: 'Data',
    target_event_form_sport: 'Sport',
    target_event_form_distance: 'Distanza (km)',
    ai_chat_eyebrow: 'Affina con SIKU',
    ai_chat_placeholder:
      'Raccontami qualcosa in più sul tuo obiettivo (es. «voglio scendere sotto le 4h alla mia prima maratona»)…',
  },
  preferencias: {
    title: 'Le tue preferenze settimanali',
    subtitle:
      'Frequenza, durata e fasce orarie. Collega i dispositivi per sincronizzare le attività automaticamente.',
    sessions_label: 'Sessioni a settimana',
    sessions_unit_singular: 'giorno/settimana',
    sessions_unit_plural: 'giorni/settimana',
    duration_label: 'Durata media delle tue sessioni',
    duration_options: {
      '30': '30 min',
      '45': '45 min',
      '60': '1 h',
      '90': '1 h 30 min',
      '120': '2 h',
      '150': '2 h 30 min',
      '180+': '3 h o più',
    },
    availability_eyebrow: 'Disponibilità oraria',
    availability_help:
      'Indica le fasce in cui ti alleni di solito. SIKU adatterà la proposta settimanale alla tua disponibilità.',
    availability_days: ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'],
    availability_slots_morning: 'Mattina (06–12)',
    availability_slots_midday: 'Mezzogiorno (12–17)',
    availability_slots_evening: 'Sera (17–22)',
    integrations_eyebrow: 'Collega i tuoi dispositivi',
    integrations_garmin_title: 'Garmin Connect',
    integrations_garmin_body: 'Sincronizza Forerunner, Fenix, Venu, Edge e i wearable Garmin.',
    integrations_strava_title: 'Strava',
    integrations_strava_body: 'Importa le tue attività tramite webhook in tempo reale.',
    integrations_apple_title: 'Apple Health',
    integrations_apple_body: 'Sincronizza dal tuo iPhone (solo iOS — in attesa dell’app mobile).',
    integrations_connect: 'Collega',
    integrations_connecting: 'Collegamento…',
    integrations_connected: 'Collegato',
    health_eyebrow: 'Salute (facoltativa)',
    health_consent_label: 'Voglio ricevere consigli adattati alla mia salute',
    health_consent_body:
      'Se attivi il consenso, potrai aggiungere infortuni e condizioni dalle Impostazioni. SIKU ne terrà conto. Conforme al GDPR.',
    siku_eyebrow: 'SIKU — la tua IA',
    siku_tone_label: 'Come preferisci che SIKU ti parli?',
    siku_tone_options: {
      friendly: 'Vicino e motivante',
      pro: 'Professionale e diretto',
      strict: 'Rigoroso da coach',
    },
  },
  skip_modal: {
    title: 'Saltare l’onboarding?',
    body: 'Potrai riprenderlo quando vuoi dalle Impostazioni. Vedrai una scheda promemoria nella tua Home per 7 giorni.',
    cancel: 'Resta qui',
    confirm: 'Sì, salta',
    reminder_note: 'Senza il tuo profilo sportivo, SIKU userà una configurazione generica.',
  },
  skip_step_warning: {
    title: 'Salta questo passaggio',
    body_optional:
      'Potrai completarlo più avanti dalle Impostazioni. Senza queste informazioni, i consigli saranno meno precisi.',
    body_mandatory:
      'Questo passaggio è obbligatorio per accedere a TrainingView. Ci servono almeno il tuo nome, la data di nascita e il Paese.',
    cancel: 'Torna indietro',
    confirm: 'Salta comunque',
  },
  finish: {
    saving: 'Salvataggio della tua configurazione…',
    redirect_message: 'Portiamo il tuo profilo alla Home…',
    badge_unlocked: 'Distintivo sbloccato!',
  },
};

const pt: OnboardingDictionary = {
  shell: {
    eyebrow: 'A TUA JORNADA COMO ATLETA COMEÇA AQUI!',
    skip_now: 'Ignorar por agora',
    later_settings: 'Configurar mais tarde nas Definições',
    duration_hint: '~3 minutos · 6 passos · Podes voltar atrás',
    next: 'Seguinte',
    back: 'Anterior',
    finish: 'Concluir a configuração',
    saving: 'A guardar…',
    skip_step: 'Ignorar este passo',
    mandatory_badge: 'Obrigatório',
    optional_badge: 'Opcional',
  },
  steps: {
    bienvenida: 'Boas-vindas',
    perfil: 'Perfil',
    deportes: 'Desportos',
    nivel: 'Nível',
    objetivos: 'Objetivos',
    preferencias: 'Preferências',
  },
  bienvenida: {
    eyebrow: 'A TUA JORNADA COMO ATLETA COMEÇA AQUI!',
    title: 'Olá, bem-vindo ao TrainingView',
    subtitle:
      'Configura o teu perfil em apenas 3 minutos e recebe o teu primeiro plano de treino personalizado com IA.',
    cta_start: 'Começar a configuração',
    duration_microcopy: '~3 minutos · 6 passos · Podes voltar atrás',
    value_props: [
      { title: 'Planos com IA', body: 'Personalizados ao teu nível e objetivos' },
      { title: 'Sincronização', body: 'Garmin · Strava · Apple Watch' },
      { title: 'Comunidade', body: 'Partilha e compete com outros atletas' },
      { title: 'Análises PRO', body: 'CTL · TSB · Zonas de intensidade' },
    ],
  },
  perfil: {
    title: 'Conta-nos quem és',
    subtitle:
      'Estes dados básicos permitem-nos ajustar a IA, as zonas de intensidade e a comunidade ao teu perfil.',
    mandatory_note:
      'Este é o único passo obrigatório do onboarding — os restantes podes ignorar e completar mais tarde.',
    field_first_name_label: 'Nome',
    field_first_name_placeholder: 'O teu nome',
    field_last_name_label: 'Apelidos',
    field_last_name_placeholder: 'Os teus apelidos',
    field_birthdate_label: 'Data de nascimento',
    field_birthdate_help:
      'Usada apenas para zonas de intensidade e filtros de competição. Idade mínima 14.',
    field_gender_label: 'Género',
    field_gender_options: {
      male: 'Homem',
      female: 'Mulher',
      prefer_not_say: 'Prefiro não dizer',
    },
    field_country_label: 'País',
    field_bio_label: 'Bio (opcional)',
    field_bio_placeholder: 'Conta-nos algo sobre ti e a tua experiência desportiva…',
    field_bio_helper: 'Visível no teu perfil público. Máx. 280 caracteres.',
    field_phone_label: 'Telefone (opcional)',
    field_phone_placeholder: '+34 600 000 000',
    field_phone_helper: 'Apenas para alertas críticos e verificação 2FA. Não é partilhado.',
    avatar_upload_label: 'Foto de perfil',
    avatar_upload_hint: 'JPG/PNG · máx. 5 MB',
    avatar_change: 'Mudar foto',
    error_required: 'Este campo é obrigatório',
    error_min_age: 'Tens de ter pelo menos 14 anos para te registares',
  },
  deportes: {
    title: 'Que desportos praticas?',
    subtitle:
      'Seleciona os teus desportos e marca um como principal. Vamos personalizar o teu plano, métricas e comunidade.',
    primary_badge: 'Principal',
    select_at_least_one: 'Seleciona pelo menos um desporto para continuar.',
    ai_suggestion_eyebrow: 'Sugestão SIKU',
    ai_suggestion_body:
      'Com base em desportistas da tua idade e objetivo, sugerimos começar com Running + Força.',
    ai_suggestion_cta: 'Aplicar sugestão',
    sport_labels: {
      swimming: 'Natação',
      cycling: 'Ciclismo',
      running: 'Running',
      strength: 'Força',
      triathlon: 'Triatlo',
      trail: 'Trail running',
      kayak: 'Kayak',
      hiking: 'Caminhada',
    },
  },
  nivel: {
    title: 'Qual é o teu nível?',
    subtitle:
      'Define o teu nível manualmente ou deixa o SIKU calibrar-te com um teste rápido. Poderás ajustá-lo mais tarde.',
    manual_card_title: 'Defino eu',
    manual_card_body: 'Seleciono o meu nível por desporto. Rápido se já treinas com métricas.',
    ai_card_title: 'Calibração SIKU',
    ai_card_body: 'Faço-te 4 perguntas e proponho um nível inicial. Recomendado para começar.',
    level_options: {
      beginner: 'Principiante',
      intermediate: 'Intermédio',
      advanced: 'Avançado',
      elite: 'Elite / competição',
    },
    experience_label: 'Anos de experiência',
    experience_unit: 'anos',
    ai_intro_title: 'O SIKU calibra-te em 90 segundos',
    ai_intro_body:
      'Faço-te 4 perguntas sobre as tuas melhores marcas, frequência e sensação de esforço. Sem testes físicos.',
    ai_intro_cta: 'Começar o teste',
    ai_quiz_q1:
      'Quantos quilómetros corres numa semana habitual? Se não corres, marca «Não aplicável».',
    ai_quiz_progress: 'Pergunta {n} de 4',
    ai_result_title: 'Pronto. Calibrámos-te como',
    ai_result_body:
      'Podes ajustar o nível manualmente nas Definições quando quiseres. Esta calibração inicial não afeta competições reais.',
  },
  objetivos: {
    title: 'Quais são os teus objetivos?',
    subtitle:
      'Escolhe um ou vários. Se tens uma competição em mente, adiciona-a e o SIKU planeará um macrociclo até ela.',
    goal_options: {
      performance: 'Melhorar o desempenho',
      weight_loss: 'Perder peso',
      strength_gain: 'Ganhar força',
      competition_prep: 'Preparar competição',
      maintenance: 'Manter a forma',
      injury_recovery: 'Recuperação de lesão',
      fun: 'Diversão',
    },
    target_event_eyebrow: 'Competição objetivo (opcional)',
    target_event_title: 'Tens uma corrida ou evento no horizonte?',
    target_event_body:
      'Diz-nos a data e o SIKU desenhará um plano macro com periodização clássica + tapering.',
    target_event_cta_add: 'Adicionar competição',
    target_event_form_name: 'Nome do evento',
    target_event_form_date: 'Data',
    target_event_form_sport: 'Desporto',
    target_event_form_distance: 'Distância (km)',
    ai_chat_eyebrow: 'Refinar com SIKU',
    ai_chat_placeholder:
      'Conta-me um pouco mais sobre o teu objetivo (ex.: «quero baixar das 4h na minha primeira maratona»)…',
  },
  preferencias: {
    title: 'As tuas preferências semanais',
    subtitle:
      'Frequência, duração e janelas horárias. Liga dispositivos para sincronizar atividades automaticamente.',
    sessions_label: 'Sessões por semana',
    sessions_unit_singular: 'dia/semana',
    sessions_unit_plural: 'dias/semana',
    duration_label: 'Duração média das tuas sessões',
    duration_options: {
      '30': '30 min',
      '45': '45 min',
      '60': '1 h',
      '90': '1 h 30 min',
      '120': '2 h',
      '150': '2 h 30 min',
      '180+': '3 h ou mais',
    },
    availability_eyebrow: 'Disponibilidade horária',
    availability_help:
      'Marca as faixas em que costumas treinar. O SIKU ajustará a proposta semanal à tua disponibilidade.',
    availability_days: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'],
    availability_slots_morning: 'Manhã (06–12)',
    availability_slots_midday: 'Meio-dia (12–17)',
    availability_slots_evening: 'Tarde-noite (17–22)',
    integrations_eyebrow: 'Liga os teus dispositivos',
    integrations_garmin_title: 'Garmin Connect',
    integrations_garmin_body: 'Sincroniza Forerunner, Fenix, Venu, Edge e wearables Garmin.',
    integrations_strava_title: 'Strava',
    integrations_strava_body: 'Importa as tuas atividades via webhooks em tempo real.',
    integrations_apple_title: 'Apple Health',
    integrations_apple_body:
      'Sincroniza a partir do teu iPhone (apenas iOS — a aguardar a app móvel).',
    integrations_connect: 'Ligar',
    integrations_connecting: 'A ligar…',
    integrations_connected: 'Ligado',
    health_eyebrow: 'Saúde (opcional)',
    health_consent_label: 'Quero receber recomendações adaptadas à minha saúde',
    health_consent_body:
      'Se ativares o consentimento, poderás adicionar lesões e condições nas Definições. O SIKU tê-las-á em conta. Cumpre o RGPD.',
    siku_eyebrow: 'SIKU — a tua IA',
    siku_tone_label: 'Como preferes que o SIKU fale contigo?',
    siku_tone_options: {
      friendly: 'Próximo e motivador',
      pro: 'Profissional e direto',
      strict: 'Rigoroso de treinador',
    },
  },
  skip_modal: {
    title: 'Ignorar o onboarding?',
    body: 'Poderás retomá-lo quando quiseres nas Definições. Verás um cartão de lembrete no teu Início durante 7 dias.',
    cancel: 'Ficar aqui',
    confirm: 'Sim, ignorar',
    reminder_note: 'Sem o teu perfil desportivo, o SIKU usará uma configuração genérica.',
  },
  skip_step_warning: {
    title: 'Ignorar este passo',
    body_optional:
      'Poderás completá-lo mais tarde nas Definições. Sem esta informação, as recomendações serão menos precisas.',
    body_mandatory:
      'Este passo é obrigatório para aceder ao TrainingView. Precisamos pelo menos do teu nome, data de nascimento e país.',
    cancel: 'Voltar',
    confirm: 'Ignorar mesmo assim',
  },
  finish: {
    saving: 'A guardar a tua configuração…',
    redirect_message: 'A levar o teu perfil para o Início…',
    badge_unlocked: 'Medalha desbloqueada!',
  },
};

// 7 locales con traducción real. Fuente de verdad: es.
export const ONBOARDING_DICTIONARIES: Record<Locale, OnboardingDictionary> = {
  es,
  en,
  ca,
  fr,
  de,
  it,
  pt,
};
