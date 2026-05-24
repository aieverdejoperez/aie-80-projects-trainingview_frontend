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

// MVP castellano. Resto de locales fallback a ES — se traducirá tras feedback piloto.
export const ONBOARDING_DICTIONARIES: Record<Locale, OnboardingDictionary> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};
