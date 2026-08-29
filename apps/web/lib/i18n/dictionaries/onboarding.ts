// i18n — R004 Onboarding Atleta. Solo ES en MVP; estructura preparada para EN.
// UIUX §8 + Figma copy R004.C001-C113.

import type { Locale } from '@/lib/i18n/locales';

export interface OnboardingDictionary {
  shell: {
    eyebrow: string;
    skip_now: string;
    later_settings: string;
    duration_hint: string;
    autosave_hint: string;
    selected_counter: string;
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
    brand_aria: string;
    pill: string;
    greeting_line_a: string;
    greeting_fallback: string;
    hero_caption: string;
    panel_title: string;
    panel_subtitle: string;
    roadmap: ReadonlyArray<{ title: string; hint: string }>;
    cta_start: string;
    later_settings: string;
  };
  branch_shell: {
    brand_aria: string;
    step_label: string;
    skip_now: string;
  };
  pro_welcome: {
    eyebrow: string;
    greeting: string;
    greeting_with_name: string;
    subtitle: string;
    value_cards: ReadonlyArray<{ title: string; body: string }>;
    cta_start: string;
    skip_explore: string;
    showcase_title: string;
    roadmap: ReadonlyArray<string>;
    kyc_note: string;
  };
  // R005 coach onboarding (C002-C009). Copy de los 8 pasos del wizard coach/pro.
  pro: {
    shell: {
      next: string;
      back: string;
      saving: string;
      finish: string;
    };
    details: {
      eyebrow: string;
      title: string;
      subtitle: string;
      avatar_title: string;
      avatar_hint: string;
      avatar_upload: string;
      field_name_label: string;
      field_name_placeholder: string;
      field_alias_label: string;
      field_alias_placeholder: string;
      field_bio_label: string;
      field_bio_placeholder: string;
      field_languages_label: string;
      field_languages_add: string;
      field_experience_label: string;
      field_experience_placeholder: string;
      field_location_label: string;
      field_location_placeholder: string;
      field_modality_label: string;
      modality_options: Record<'remote' | 'hybrid' | 'in_person', string>;
      preview_eyebrow: string;
      preview_pending_badge: string;
      preview_cta: string;
      preview_stat_experience: string;
      preview_stat_location: string;
      preview_stat_languages: string;
      preview_search_hint: string;
      error_required: string;
    };
    expertise: {
      title: string;
      subtitle: string;
      primary_badge: string;
      multi_sport: string;
      select_at_least_one: string;
      certs_title: string;
      certs_optional: string;
      certs_kyc_note: string;
      certs_add: string;
      certs_placeholder: string;
      footer_summary: string;
    };
    verify_identity: {
      title: string;
      subtitle: string;
      privacy_title: string;
      privacy_body: string;
      doc_identity_label: string;
      doc_activity_label: string;
      drop_hint: string;
      select_file: string;
      replace: string;
      uploaded: string;
      requirements: ReadonlyArray<string>;
      legal_note: string;
      trust: ReadonlyArray<{ title: string; body: string }>;
      submit: string;
      error_required: string;
    };
    verify_processing: {
      title: string;
      subtitle: string;
      timeline: ReadonlyArray<{ title: string; body: string }>;
      meanwhile_title: string;
      meanwhile: ReadonlyArray<string>;
      eta: string;
      hint: string;
      cta: string;
    };
    verified: {
      title: string;
      subtitle: string;
      seal_badge: string;
      certificate_valid: string;
      certificate_id: string;
      benefits_title: string;
      benefits: ReadonlyArray<string>;
      cta: string;
    };
    services: {
      title: string;
      subtitle: string;
      stripe_connected_title: string;
      stripe_connected_body: string;
      stripe_manage: string;
      services_eyebrow: string;
      service_active: string;
      add_service: string;
      payout_eyebrow: string;
      payout_client_pays: string;
      payout_stripe_fee: string;
      payout_tv_fee: string;
      payout_net_title: string;
      payout_net_pct: string;
    };
    session_tour: {
      title: string;
      subtitle: string;
      session_name: string;
      saved_badge: string;
      assign_btn: string;
      warmup_label: string;
      warmup_value: string;
      warmup_desc: string;
      main_label: string;
      main_value: string;
      main_desc: string;
      cool_label: string;
      cool_value: string;
      cool_desc: string;
      metrics: Record<'duration' | 'load' | 'acuteLoad' | 'zone' | 'sport' | 'assignments', string>;
      action_duplicate: string;
      action_assign: string;
      action_siku: string;
      preview_note: string;
      features: ReadonlyArray<{ title: string; body: string }>;
    };
    invite: {
      title: string;
      subtitle: string;
      link_title: string;
      link_subtitle: string;
      link_validity: string;
      share_whatsapp: string;
      share_email: string;
      share_copy: string;
      copied: string;
      manage_link: string;
      qr_title: string;
      qr_subtitle: string;
      qr_download: string;
      email_label: string;
      email_placeholder: string;
      email_send: string;
      email_sending: string;
      email_sent: string;
      email_invalid: string;
      how_title: string;
      how_steps: ReadonlyArray<{ title: string; body: string }>;
      later_title: string;
      later_body: string;
      later_remind: string;
      skip_invite: string;
      finish: string;
    };
  };
  org_tipo: {
    step_label: string;
    title: string;
    subtitle: string;
    cards: Record<
      'club' | 'centro' | 'academia' | 'federacion',
      {
        title: string;
        subtitle: string;
        features: readonly [string, string, string];
      }
    >;
    back: string;
    continue: string;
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
    make_primary: string;
    make_primary_aria: string;
    catalog_loading: string;
    catalog_error: string;
    catalog_retry: string;
    catalog_empty: string;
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
    health_title: string;
    health_assurances: ReadonlyArray<{ title: string; body: string }>;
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
    autosave_hint: 'Guardado automático · Cifrado',
    selected_counter: '{n} de {total} seleccionados',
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
    brand_aria: 'TrainingView, ir a inicio',
    pill: 'Performance',
    greeting_line_a: 'Bienvenido',
    greeting_fallback: 'Atleta',
    hero_caption: 'Optimización de alto rendimiento',
    panel_title: 'Vamos a configurar tu perfil',
    panel_subtitle:
      'En 3 minutos tendrás tu primer plan de entrenamiento personalizado con IA. Estos son los pasos:',
    roadmap: [
      { title: 'Perfil básico', hint: 'Tus datos físicos' },
      { title: 'Deportes', hint: 'Qué practicas' },
      { title: 'Nivel', hint: 'Tu experiencia por deporte' },
      { title: 'Objetivos', hint: 'Qué quieres conseguir' },
      { title: 'Preferencias', hint: 'Frecuencia, salud e integraciones' },
    ],
    cta_start: 'Comenzar configuración',
    later_settings: 'Configurar más tarde desde Ajustes',
  },
  branch_shell: {
    brand_aria: 'TrainingView, ir a inicio',
    step_label: 'Paso {current} de {total}',
    skip_now: 'Saltar por ahora',
  },
  pro_welcome: {
    eyebrow: 'Bienvenida · Coach',
    greeting: 'Hola',
    greeting_with_name: 'Hola, {greeting}',
    subtitle: 'Configura tu negocio de coaching en 8 pasos. Unos 10 minutos.',
    value_cards: [
      {
        title: 'Gestiona tus deportistas',
        body: '1-to-1 y grupos · planes y seguimiento',
      },
      {
        title: 'SIKU AI diseña tus planes',
        body: 'Templates + sugerencias por atleta',
      },
      {
        title: 'Cobra con Stripe Connect',
        body: 'Payouts automáticos · comisión 5%',
      },
      {
        title: 'Analítica Train-Link',
        body: 'Carga Crónica/Readiness de todos tus clientes',
      },
    ],
    cta_start: 'Empezar configuración',
    skip_explore: 'Saltar y explorar primero',
    showcase_title: 'Tu configuración en 8 pasos',
    roadmap: [
      'Datos profesionales',
      'Deportes y especialización',
      'Documentos KYC (verificación)',
      'Verificación automática',
      'Certificación verificada',
      'Servicios y precios',
      'Tour de una sesión',
      'Invitar primer deportista',
    ],
    kyc_note: 'Unos 10 min · el KYC puede tardar 24-48h',
  },
  pro: {
    shell: {
      next: 'Siguiente',
      back: 'Anterior',
      saving: 'Guardando…',
      finish: 'Finalizar onboarding',
    },
    details: {
      eyebrow: 'Paso 2 · Perfil profesional',
      title: 'Cuéntanos quién eres',
      subtitle: 'Así aparecerás ante los deportistas. Ve el resultado en vivo a la derecha.',
      avatar_title: 'Foto profesional',
      avatar_hint: 'JPG o PNG · máx 5MB · 400×400 recomendado',
      avatar_upload: 'Subir foto',
      field_name_label: 'Nombre profesional',
      field_name_placeholder: 'Tu nombre y apellidos',
      field_alias_label: 'Alias público',
      field_alias_placeholder: '@tu_alias',
      field_bio_label: 'Biografía',
      field_bio_placeholder: 'Cuéntales tu experiencia, especialidad y filosofía de entrenamiento…',
      field_languages_label: 'Idiomas que hablas',
      field_languages_add: '+ Añadir',
      field_experience_label: 'Años de experiencia',
      field_experience_placeholder: 'p. ej. 12',
      field_location_label: 'Ubicación base',
      field_location_placeholder: 'Ciudad, país',
      field_modality_label: 'Modalidad de trabajo',
      modality_options: {
        remote: 'Remoto',
        hybrid: 'Híbrido',
        in_person: 'Presencial',
      },
      preview_eyebrow: 'Vista previa · tu perfil público',
      preview_pending_badge: 'Verificación pendiente',
      preview_cta: 'Reservar sesión',
      preview_stat_experience: 'Experiencia',
      preview_stat_location: 'Ubicación',
      preview_stat_languages: 'Idiomas',
      preview_search_hint: 'Aparecerás en búsquedas de {sport} · {location}',
      error_required: 'Necesitamos al menos tu nombre profesional y alias público.',
    },
    expertise: {
      title: 'Tus deportes y especialización',
      subtitle: 'Elige hasta 3 deportes y marca tu especialización principal',
      primary_badge: 'PRINCIPAL',
      multi_sport: 'Multi-deporte',
      select_at_least_one: 'Selecciona al menos un deporte para continuar.',
      certs_title: 'Certificaciones',
      certs_optional: '(opcional)',
      certs_kyc_note: 'Tras validación KYC aparecerán como verificadas',
      certs_add: 'Añadir certificación',
      certs_placeholder: 'Nombre de la certificación',
      footer_summary: '{count} de 3 deportes · {primary} principal',
    },
    verify_identity: {
      title: 'Verificación de identidad',
      subtitle:
        'Sube los documentos requeridos para obtener tu certificación KYC (proceso Stripe Identity · 24-48h)',
      privacy_title: 'Tus documentos están cifrados y solo se usan para verificación',
      privacy_body:
        'RGPD + Stripe · no aparecen en tu perfil público · se eliminan 30 días tras verificar',
      doc_identity_label: 'DNI / Pasaporte',
      doc_activity_label: 'Justificante de actividad',
      drop_hint: 'Arrastra aquí o selecciona un archivo',
      select_file: 'Seleccionar',
      replace: 'Reemplazar',
      uploaded: 'subido',
      requirements: [
        'Formatos JPG, PNG o PDF',
        'Máx. 10 MB por archivo',
        'Documento válido (no caducado)',
        'Legible y sin recortes',
      ],
      legal_note:
        'Stripe actúa como procesador KYC bajo nuestro contrato DPA · Cumplimiento GDPR Art.9, PSD2 SCA · Dudas: kyc@trainingview.es',
      trust: [
        { title: 'Pagos seguros', body: 'Cobra vía Stripe sin riesgos' },
        { title: 'Cumplimiento legal', body: 'GDPR Art.9 y PSD2 SCA' },
        {
          title: 'Sello verificado',
          body: 'Tu perfil muestra Coach verificado',
        },
      ],
      submit: 'Enviar a verificación',
      error_required: 'Sube al menos un documento para continuar.',
    },
    verify_processing: {
      title: 'Tu KYC está en proceso',
      subtitle: 'Stripe Identity está revisando tus documentos.',
      timeline: [
        { title: 'Documentos recibidos', body: 'Hace 2 minutos' },
        {
          title: 'Análisis de documentos',
          body: 'Escaneo OCR + verificación facial',
        },
        {
          title: 'Verificación manual (si requerida)',
          body: 'En revisión por equipo Stripe',
        },
        { title: 'Resultado final', body: 'Recibirás un email' },
      ],
      meanwhile_title: 'Mientras esperas, puedes:',
      meanwhile: [
        'Configura tus servicios y precios',
        'Explora tu dashboard de coach',
        'Invita a tus primeros atletas',
      ],
      eta: 'Tiempo estimado: 24-48 horas',
      hint: 'Puedes continuar configurando tu cuenta mientras esperamos la verificación.',
      cta: 'Continuar configurando',
    },
    verified: {
      title: '¡Estás verificado!',
      subtitle: 'Ahora apareces como Coach certificado en TrainingView',
      seal_badge: 'COACH VERIFICADO',
      certificate_valid: 'Verificado el {verified} · Válido hasta {valid}',
      certificate_id: 'Certificate ID · {id}',
      benefits_title: 'Ahora puedes:',
      benefits: [
        'Cobrar con Stripe Connect',
        'Aparecer en búsquedas destacadas',
        'Usar el sello oficial en tu perfil',
      ],
      cta: 'Continuar',
    },
    services: {
      title: 'Tus servicios y precios',
      subtitle: 'Define qué ofreces y a qué precio · Stripe Connect + comisión 5%',
      stripe_connected_title: 'Stripe Connect activado',
      stripe_connected_body: 'acct_1Nxxx · payouts automáticos semanales · comisión TV 5%',
      stripe_manage: 'Gestionar',
      services_eyebrow: 'TUS SERVICIOS',
      service_active: 'Activo',
      add_service: 'Añadir servicio',
      payout_eyebrow: 'Ejemplo · plan mensual',
      payout_client_pays: 'Paga el cliente',
      payout_stripe_fee: 'Stripe (1,5% + 0,25€)',
      payout_tv_fee: 'Comisión TV (5%)',
      payout_net_title: 'Tú recibes (neto)',
      payout_net_pct: '93,3% del precio',
    },
    session_tour: {
      title: 'Así diseñas una sesión',
      subtitle: 'Preview interactivo del editor SIKU AI',
      session_name: 'Sesión · Intervalos Pyramid 6×400m',
      saved_badge: 'Guardado',
      assign_btn: 'Asignar',
      warmup_label: 'WARM-UP',
      warmup_value: '10 min Z1',
      warmup_desc: 'Rodaje suave',
      main_label: 'BLOQUE PRINCIPAL · PYRAMID 6×400M',
      main_value: '6 × 400m',
      main_desc: '24-25 con recuperación 200m Z1',
      cool_label: 'COOL-DOWN',
      cool_value: '10 min Z1',
      cool_desc: 'Vuelta a la calma',
      metrics: {
        duration: 'Duración total',
        load: 'Carga estimado',
        acuteLoad: 'Fatiga Aguda impacto',
        zone: 'Zona principal',
        sport: 'Deporte',
        assignments: 'Asignaciones',
      },
      action_duplicate: 'Duplicar a plantilla',
      action_assign: 'Asignar a atleta',
      action_siku: 'SIKU · Optimizar con AI',
      preview_note:
        'Esto es solo una preview. Tu primera sesión real se guardará cuando asignes a un atleta.',
      features: [
        {
          title: 'Ajuste por ACWR',
          body: 'Carga según tu ratio agudo:crónico',
        },
        {
          title: 'Bloques con IA',
          body: 'SIKU propone series y recuperaciones',
        },
        {
          title: 'Plantillas reutilizables',
          body: 'Guarda y duplica sesiones en un clic',
        },
      ],
    },
    invite: {
      title: 'Invita a tu primer deportista',
      subtitle: 'Genera un enlace o código QR para empezar',
      link_title: 'Enlace de invitación',
      link_subtitle: 'Comparte con cualquier deportista',
      link_validity: 'Enlace válido 30 días · sin límite de usos · {count} aceptaciones',
      share_whatsapp: 'WhatsApp',
      share_email: 'Email',
      share_copy: 'Copiar',
      copied: '¡Copiado!',
      manage_link: 'Gestionar enlace',
      qr_title: 'Código QR',
      qr_subtitle: 'Escanea desde la app del deportista',
      qr_download: 'Descargar QR',
      email_label: 'O invita por email directamente',
      email_placeholder: 'email@deportista.com',
      email_send: 'Enviar',
      email_sending: 'Enviando…',
      email_sent: 'Invitación enviada',
      email_invalid: 'Introduce un email válido.',
      how_title: 'Cómo funciona',
      how_steps: [
        { title: 'Comparte el enlace o QR', body: 'Por WhatsApp, email o QR' },
        {
          title: 'El deportista crea su cuenta',
          body: 'Con tu enlace queda vinculado',
        },
        {
          title: 'Aparece en tu dashboard',
          body: 'Listo para asignarle sesiones',
        },
      ],
      later_title: 'Invitar luego',
      later_body:
        'Puedes añadir deportistas desde tu dashboard en cualquier momento. Este paso es opcional.',
      later_remind: 'Recordar en 24h por email',
      skip_invite: 'Saltar invitación',
      finish: 'Finalizar onboarding',
    },
  },
  org_tipo: {
    step_label: 'Paso 1 de 6',
    title: '¿Qué tipo de organización estás creando?',
    subtitle: 'Adaptamos la configuración según tu modelo de negocio',
    cards: {
      club: {
        title: 'Club deportivo',
        subtitle: 'Club amateur o federado · Gestión de socios',
        features: [
          'Multi-equipos por categoría',
          'Categorías por edad',
          'Cuotas mensuales automáticas',
        ],
      },
      centro: {
        title: 'Centro deportivo',
        subtitle: 'Gym, box o centro privado · Reservas',
        features: [
          'Reservas online desde la app',
          'Múltiples instalaciones',
          'Bonos de acceso flexibles',
        ],
      },
      academia: {
        title: 'Academia formativa',
        subtitle: 'Escuela técnica · Cursos y certificaciones',
        features: [
          'Planes formativos por nivel',
          'Alumnos por cohort',
          'Evaluaciones y certificados',
        ],
      },
      federacion: {
        title: 'Federación / Asociación',
        subtitle: 'Organismo regulador · Clubs afiliados',
        features: ['Jerarquía de clubs', 'Competiciones y ligas', 'Ránkings federados'],
      },
    },
    back: 'Anterior',
    continue: 'Siguiente',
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
      'Basándonos en deportistas con tu edad y objetivo, te sugerimos comenzar con {sports}.',
    ai_suggestion_cta: 'Aplicar sugerencia',
    make_primary: 'Hacer principal',
    make_primary_aria: 'Marcar {sport} como principal',
    catalog_loading: 'Cargando el catálogo de deportes…',
    catalog_error: 'No hemos podido cargar el catálogo de deportes.',
    catalog_retry: 'Reintentar',
    catalog_empty: 'Ahora mismo no hay ningún deporte disponible en el catálogo.',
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
    health_title: 'Tu salud, totalmente en tus manos',
    health_assurances: [
      {
        title: 'Cifrado end-to-end',
        body: 'Solo tú y proveedores autorizados por ti',
      },
      {
        title: 'Control total',
        body: 'Ver, editar o borrar en cualquier momento',
      },
      {
        title: 'Nunca compartido',
        body: 'Sin uso publicitario · sin venta a terceros',
      },
    ],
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
    autosave_hint: 'Autosaved · Encrypted',
    selected_counter: '{n} of {total} selected',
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
    brand_aria: 'TrainingView, go to home',
    pill: 'Performance',
    greeting_line_a: 'Welcome',
    greeting_fallback: 'Athlete',
    hero_caption: 'High-performance optimization',
    panel_title: 'Let’s set up your profile',
    panel_subtitle:
      'In 3 minutes you’ll have your first AI-powered training plan, tailored to you. These are the steps:',
    roadmap: [
      { title: 'Basic profile', hint: 'Your physical data' },
      { title: 'Sports', hint: 'What you practise' },
      { title: 'Level', hint: 'Your experience per sport' },
      { title: 'Goals', hint: 'What you want to achieve' },
      { title: 'Preferences', hint: 'Frequency, health and integrations' },
    ],
    cta_start: 'Start setup',
    later_settings: 'Set up later from Settings',
  },
  branch_shell: {
    brand_aria: 'TrainingView, go to home',
    step_label: 'Step {current} of {total}',
    skip_now: 'Skip for now',
  },
  pro_welcome: {
    eyebrow: 'Welcome · Coach',
    greeting: 'Hi',
    greeting_with_name: 'Hi, {greeting}',
    subtitle: 'Set up your coaching business in 8 steps. About 10 minutes.',
    value_cards: [
      {
        title: 'Manage your athletes',
        body: '1-to-1 and groups · plans and tracking',
      },
      {
        title: 'SIKU AI designs your plans',
        body: 'Templates + per-athlete suggestions',
      },
      {
        title: 'Get paid with Stripe Connect',
        body: 'Automatic payouts · 5% fee',
      },
      {
        title: 'Train-Link analytics',
        body: 'Carga Crónica/Readiness across all your clients',
      },
    ],
    cta_start: 'Start setup',
    skip_explore: 'Skip and explore first',
    showcase_title: 'Your setup in 8 steps',
    roadmap: [
      'Professional details',
      'Sports and specialization',
      'KYC documents (verification)',
      'Automatic verification',
      'Verified certification',
      'Services and pricing',
      'Tour of a session',
      'Invite first athlete',
    ],
    kyc_note: 'About 10 min · KYC may take 24-48h',
  },
  pro: {
    shell: {
      next: 'Next',
      back: 'Back',
      saving: 'Saving…',
      finish: 'Finish onboarding',
    },
    details: {
      eyebrow: 'Step 2 · Professional profile',
      title: 'Tell us who you are',
      subtitle: 'This is how athletes will see you. Watch the live result on the right.',
      avatar_title: 'Professional photo',
      avatar_hint: 'JPG or PNG · max 5MB · 400×400 recommended',
      avatar_upload: 'Upload photo',
      field_name_label: 'Professional name',
      field_name_placeholder: 'Your first and last name',
      field_alias_label: 'Public alias',
      field_alias_placeholder: '@your_alias',
      field_bio_label: 'Biography',
      field_bio_placeholder: 'Tell them about your experience, specialty and training philosophy…',
      field_languages_label: 'Languages you speak',
      field_languages_add: '+ Add',
      field_experience_label: 'Years of experience',
      field_experience_placeholder: 'e.g. 12',
      field_location_label: 'Home base',
      field_location_placeholder: 'City, country',
      field_modality_label: 'Work modality',
      modality_options: {
        remote: 'Remote',
        hybrid: 'Hybrid',
        in_person: 'In person',
      },
      preview_eyebrow: 'Preview · your public profile',
      preview_pending_badge: 'Verification pending',
      preview_cta: 'Book a session',
      preview_stat_experience: 'Experience',
      preview_stat_location: 'Location',
      preview_stat_languages: 'Languages',
      preview_search_hint: 'You will appear in searches for {sport} · {location}',
      error_required: 'We need at least your professional name and public alias.',
    },
    expertise: {
      title: 'Your sports and specialization',
      subtitle: 'Choose up to 3 sports and mark your main specialization',
      primary_badge: 'PRIMARY',
      multi_sport: 'Multi-sport',
      select_at_least_one: 'Select at least one sport to continue.',
      certs_title: 'Certifications',
      certs_optional: '(optional)',
      certs_kyc_note: 'After KYC validation they will appear as verified',
      certs_add: 'Add certification',
      certs_placeholder: 'Certification name',
      footer_summary: '{count} of 3 sports · {primary} primary',
    },
    verify_identity: {
      title: 'Identity verification',
      subtitle:
        'Upload the required documents to obtain your KYC certification (Stripe Identity process · 24-48h)',
      privacy_title: 'Your documents are encrypted and only used for verification',
      privacy_body:
        'GDPR + Stripe · they do not appear on your public profile · deleted 30 days after verification',
      doc_identity_label: 'ID / Passport',
      doc_activity_label: 'Proof of activity',
      drop_hint: 'Drag here or select a file',
      select_file: 'Select',
      replace: 'Replace',
      uploaded: 'uploaded',
      requirements: [
        'JPG, PNG or PDF formats',
        'Max. 10 MB per file',
        'Valid document (not expired)',
        'Legible and not cropped',
      ],
      legal_note:
        'Stripe acts as KYC processor under our DPA agreement · GDPR Art.9, PSD2 SCA compliance · Questions: kyc@trainingview.es',
      trust: [
        { title: 'Secure payments', body: 'Get paid via Stripe with no risk' },
        { title: 'Legal compliance', body: 'GDPR Art.9 and PSD2 SCA' },
        { title: 'Verified seal', body: 'Your profile shows Verified coach' },
      ],
      submit: 'Submit for verification',
      error_required: 'Upload at least one document to continue.',
    },
    verify_processing: {
      title: 'Your KYC is in progress',
      subtitle: 'Stripe Identity is reviewing your documents.',
      timeline: [
        { title: 'Documents received', body: '2 minutes ago' },
        { title: 'Document analysis', body: 'OCR scan + facial verification' },
        {
          title: 'Manual verification (if required)',
          body: 'Under review by the Stripe team',
        },
        { title: 'Final result', body: 'You will receive an email' },
      ],
      meanwhile_title: 'While you wait, you can:',
      meanwhile: [
        'Set up your services and prices',
        'Explore your coach dashboard',
        'Invite your first athletes',
      ],
      eta: 'Estimated time: 24-48 hours',
      hint: 'You can keep setting up your account while we wait for verification.',
      cta: 'Continue setting up',
    },
    verified: {
      title: 'You are verified!',
      subtitle: 'You now appear as a Certified coach on TrainingView',
      seal_badge: 'VERIFIED COACH',
      certificate_valid: 'Verified on {verified} · Valid until {valid}',
      certificate_id: 'Certificate ID · {id}',
      benefits_title: 'You can now:',
      benefits: [
        'Get paid with Stripe Connect',
        'Appear in featured searches',
        'Use the official seal on your profile',
      ],
      cta: 'Continue',
    },
    services: {
      title: 'Your services and prices',
      subtitle: 'Define what you offer and at what price · Stripe Connect + 5% commission',
      stripe_connected_title: 'Stripe Connect enabled',
      stripe_connected_body: 'acct_1Nxxx · automatic weekly payouts · TV commission 5%',
      stripe_manage: 'Manage',
      services_eyebrow: 'YOUR SERVICES',
      service_active: 'Active',
      add_service: 'Add service',
      payout_eyebrow: 'Example · monthly plan',
      payout_client_pays: 'Client pays',
      payout_stripe_fee: 'Stripe (1.5% + €0.25)',
      payout_tv_fee: 'TV commission (5%)',
      payout_net_title: 'You receive (net)',
      payout_net_pct: '93.3% of the price',
    },
    session_tour: {
      title: 'This is how you design a session',
      subtitle: 'Interactive preview of the SIKU AI editor',
      session_name: 'Session · Pyramid 6×400m intervals',
      saved_badge: 'Saved',
      assign_btn: 'Assign',
      warmup_label: 'WARM-UP',
      warmup_value: '10 min Z1',
      warmup_desc: 'Easy jog',
      main_label: 'MAIN BLOCK · PYRAMID 6×400M',
      main_value: '6 × 400m',
      main_desc: '24-25 with 200m Z1 recovery',
      cool_label: 'COOL-DOWN',
      cool_value: '10 min Z1',
      cool_desc: 'Cool down',
      metrics: {
        duration: 'Total duration',
        load: 'Estimated Carga',
        acuteLoad: 'Fatiga Aguda impact',
        zone: 'Main zone',
        sport: 'Sport',
        assignments: 'Assignments',
      },
      action_duplicate: 'Duplicate to template',
      action_assign: 'Assign to athlete',
      action_siku: 'SIKU · Optimize with AI',
      preview_note:
        'This is just a preview. Your first real session will be saved when you assign it to an athlete.',
      features: [
        {
          title: 'ACWR adjustment',
          body: 'Load based on your acute:chronic ratio',
        },
        {
          title: 'AI-powered blocks',
          body: 'SIKU suggests sets and recoveries',
        },
        {
          title: 'Reusable templates',
          body: 'Save and duplicate sessions in one click',
        },
      ],
    },
    invite: {
      title: 'Invite your first athlete',
      subtitle: 'Generate a link or QR code to get started',
      link_title: 'Invitation link',
      link_subtitle: 'Share with any athlete',
      link_validity: 'Link valid for 30 days · unlimited uses · {count} acceptances',
      share_whatsapp: 'WhatsApp',
      share_email: 'Email',
      share_copy: 'Copy',
      copied: 'Copied!',
      manage_link: 'Manage link',
      qr_title: 'QR code',
      qr_subtitle: 'Scan from the athlete app',
      qr_download: 'Download QR',
      email_label: 'Or invite by email directly',
      email_placeholder: 'email@athlete.com',
      email_send: 'Send',
      email_sending: 'Sending…',
      email_sent: 'Invitation sent',
      email_invalid: 'Enter a valid email.',
      how_title: 'How it works',
      how_steps: [
        { title: 'Share the link or QR', body: 'Via WhatsApp, email or QR' },
        {
          title: 'The athlete creates their account',
          body: 'With your link they are linked',
        },
        {
          title: 'They appear in your dashboard',
          body: 'Ready to assign them sessions',
        },
      ],
      later_title: 'Invite later',
      later_body: 'You can add athletes from your dashboard at any time. This step is optional.',
      later_remind: 'Remind in 24h by email',
      skip_invite: 'Skip invitation',
      finish: 'Finish onboarding',
    },
  },
  org_tipo: {
    step_label: 'Step 1 of 6',
    title: 'What kind of organization are you creating?',
    subtitle: 'We tailor the setup to your business model',
    cards: {
      club: {
        title: 'Sports club',
        subtitle: 'Amateur or federated club · Member management',
        features: ['Multi-teams by category', 'Age categories', 'Automatic monthly fees'],
      },
      centro: {
        title: 'Sports center',
        subtitle: 'Gym, box or private center · Bookings',
        features: ['Online bookings from the app', 'Multiple facilities', 'Flexible access passes'],
      },
      academia: {
        title: 'Training academy',
        subtitle: 'Technical school · Courses and certifications',
        features: ['Training plans by level', 'Students by cohort', 'Assessments and certificates'],
      },
      federacion: {
        title: 'Federation / Association',
        subtitle: 'Regulatory body · Affiliated clubs',
        features: ['Club hierarchy', 'Competitions and leagues', 'Federated rankings'],
      },
    },
    back: 'Back',
    continue: 'Next',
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
      'Based on athletes your age with your goal, we suggest starting with {sports}.',
    ai_suggestion_cta: 'Apply suggestion',
    make_primary: 'Make main',
    make_primary_aria: 'Set {sport} as your main sport',
    catalog_loading: 'Loading the sports catalogue…',
    catalog_error: 'We could not load the sports catalogue.',
    catalog_retry: 'Try again',
    catalog_empty: 'There are no sports available in the catalogue right now.',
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
    health_title: 'Your health, fully in your hands',
    health_assurances: [
      {
        title: 'End-to-end encrypted',
        body: 'Only you and providers you authorize',
      },
      { title: 'Full control', body: 'View, edit or delete anytime' },
      { title: 'Never shared', body: 'No ads · never sold to third parties' },
    ],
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
    autosave_hint: 'Desat automàtic · Xifrat',
    selected_counter: '{n} de {total} seleccionats',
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
    brand_aria: 'TrainingView, anar a l’inici',
    pill: 'Performance',
    greeting_line_a: 'Benvingut',
    greeting_fallback: 'Atleta',
    hero_caption: 'Optimització d’alt rendiment',
    panel_title: 'Configurem el teu perfil',
    panel_subtitle:
      'En 3 minuts tindràs el teu primer pla d’entrenament personalitzat amb IA. Aquests són els passos:',
    roadmap: [
      { title: 'Perfil bàsic', hint: 'Les teves dades físiques' },
      { title: 'Esports', hint: 'Què practiques' },
      { title: 'Nivell', hint: 'La teva experiència per esport' },
      { title: 'Objectius', hint: 'Què vols aconseguir' },
      { title: 'Preferències', hint: 'Freqüència, salut i integracions' },
    ],
    cta_start: 'Començar la configuració',
    later_settings: 'Configura-ho més tard des d’Ajustos',
  },
  branch_shell: {
    brand_aria: 'TrainingView, anar a l’inici',
    step_label: 'Pas {current} de {total}',
    skip_now: 'Ometre per ara',
  },
  pro_welcome: {
    eyebrow: 'Benvinguda · Coach',
    greeting: 'Hola',
    greeting_with_name: 'Hola, {greeting}',
    subtitle: 'Configura el teu negoci de coaching en 8 passos. Uns 10 minuts.',
    value_cards: [
      {
        title: 'Gestiona els teus esportistes',
        body: '1-to-1 i grups · plans i seguiment',
      },
      {
        title: 'SIKU AI dissenya els teus plans',
        body: 'Plantilles + suggeriments per atleta',
      },
      {
        title: 'Cobra amb Stripe Connect',
        body: 'Pagaments automàtics · comissió 5%',
      },
      {
        title: 'Analítica Train-Link',
        body: 'Carga Crónica/Readiness de tots els teus clients',
      },
    ],
    cta_start: 'Començar la configuració',
    skip_explore: 'Ometre i explorar primer',
    showcase_title: 'La teva configuració en 8 passos',
    roadmap: [
      'Dades professionals',
      'Esports i especialització',
      'Documents KYC (verificació)',
      'Verificació automàtica',
      'Certificació verificada',
      'Serveis i preus',
      'Tour d’una sessió',
      'Convidar el primer esportista',
    ],
    kyc_note: 'Uns 10 min · el KYC pot trigar 24-48h',
  },
  pro: {
    shell: {
      next: 'Següent',
      back: 'Anterior',
      saving: 'Desant…',
      finish: 'Finalitzar onboarding',
    },
    details: {
      eyebrow: 'Pas 2 · Perfil professional',
      title: "Explica'ns qui ets",
      subtitle: 'Així apareixeràs davant dels esportistes. Mira el resultat en directe a la dreta.',
      avatar_title: 'Foto professional',
      avatar_hint: 'JPG o PNG · màx 5MB · 400×400 recomanat',
      avatar_upload: 'Pujar foto',
      field_name_label: 'Nom professional',
      field_name_placeholder: 'El teu nom i cognoms',
      field_alias_label: 'Àlies públic',
      field_alias_placeholder: '@el_teu_alias',
      field_bio_label: 'Biografia',
      field_bio_placeholder:
        "Explica'ls la teva experiència, especialitat i filosofia d'entrenament…",
      field_languages_label: 'Idiomes que parles',
      field_languages_add: '+ Afegir',
      field_experience_label: "Anys d'experiència",
      field_experience_placeholder: 'p. ex. 12',
      field_location_label: 'Ubicació base',
      field_location_placeholder: 'Ciutat, país',
      field_modality_label: 'Modalitat de treball',
      modality_options: {
        remote: 'Remot',
        hybrid: 'Híbrid',
        in_person: 'Presencial',
      },
      preview_eyebrow: 'Vista prèvia · el teu perfil públic',
      preview_pending_badge: 'Verificació pendent',
      preview_cta: 'Reservar sessió',
      preview_stat_experience: 'Experiència',
      preview_stat_location: 'Ubicació',
      preview_stat_languages: 'Idiomes',
      preview_search_hint: 'Apareixeràs en cerques de {sport} · {location}',
      error_required: 'Necessitem com a mínim el teu nom professional i àlies públic.',
    },
    expertise: {
      title: 'Els teus esports i especialització',
      subtitle: 'Tria fins a 3 esports i marca la teva especialització principal',
      primary_badge: 'PRINCIPAL',
      multi_sport: 'Multiesport',
      select_at_least_one: 'Selecciona com a mínim un esport per continuar.',
      certs_title: 'Certificacions',
      certs_optional: '(opcional)',
      certs_kyc_note: 'Després de la validació KYC apareixeran com a verificades',
      certs_add: 'Afegir certificació',
      certs_placeholder: 'Nom de la certificació',
      footer_summary: '{count} de 3 esports · {primary} principal',
    },
    verify_identity: {
      title: "Verificació d'identitat",
      subtitle:
        'Puja els documents requerits per obtenir la teva certificació KYC (procés Stripe Identity · 24-48h)',
      privacy_title: "Els teus documents estan xifrats i només s'utilitzen per a la verificació",
      privacy_body:
        "RGPD + Stripe · no apareixen al teu perfil públic · s'eliminen 30 dies després de verificar",
      doc_identity_label: 'DNI / Passaport',
      doc_activity_label: "Justificant d'activitat",
      drop_hint: 'Arrossega aquí o selecciona un fitxer',
      select_file: 'Seleccionar',
      replace: 'Reemplaçar',
      uploaded: 'pujat',
      requirements: [
        'Formats JPG, PNG o PDF',
        'Màx. 10 MB per fitxer',
        'Document vàlid (no caducat)',
        'Llegible i sense retalls',
      ],
      legal_note:
        'Stripe actua com a processador KYC sota el nostre contracte DPA · Compliment GDPR Art.9, PSD2 SCA · Dubtes: kyc@trainingview.es',
      trust: [
        { title: 'Pagaments segurs', body: 'Cobra via Stripe sense riscos' },
        { title: 'Compliment legal', body: 'GDPR Art.9 i PSD2 SCA' },
        {
          title: 'Segell verificat',
          body: 'El teu perfil mostra Coach verificat',
        },
      ],
      submit: 'Enviar a verificació',
      error_required: 'Puja com a mínim un document per continuar.',
    },
    verify_processing: {
      title: 'El teu KYC està en procés',
      subtitle: 'Stripe Identity està revisant els teus documents.',
      timeline: [
        { title: 'Documents rebuts', body: 'Fa 2 minuts' },
        {
          title: 'Anàlisi de documents',
          body: 'Escaneig OCR + verificació facial',
        },
        {
          title: 'Verificació manual (si cal)',
          body: "En revisió per l'equip de Stripe",
        },
        { title: 'Resultat final', body: 'Rebràs un email' },
      ],
      meanwhile_title: 'Mentre esperes, pots:',
      meanwhile: [
        'Configurar els teus serveis i preus',
        'Explorar el teu tauler de coach',
        'Convidar els teus primers atletes',
      ],
      eta: 'Temps estimat: 24-48 hores',
      hint: 'Pots continuar configurant el teu compte mentre esperem la verificació.',
      cta: 'Continuar configurant',
    },
    verified: {
      title: 'Estàs verificat!',
      subtitle: 'Ara apareixes com a Coach certificat a TrainingView',
      seal_badge: 'COACH VERIFICAT',
      certificate_valid: 'Verificat el {verified} · Vàlid fins a {valid}',
      certificate_id: 'Certificate ID · {id}',
      benefits_title: 'Ara pots:',
      benefits: [
        'Cobrar amb Stripe Connect',
        'Aparèixer en cerques destacades',
        'Utilitzar el segell oficial al teu perfil',
      ],
      cta: 'Continuar',
    },
    services: {
      title: 'Els teus serveis i preus',
      subtitle: 'Defineix què ofereixes i a quin preu · Stripe Connect + comissió 5%',
      stripe_connected_title: 'Stripe Connect activat',
      stripe_connected_body: 'acct_1Nxxx · payouts automàtics setmanals · comissió TV 5%',
      stripe_manage: 'Gestionar',
      services_eyebrow: 'ELS TEUS SERVEIS',
      service_active: 'Actiu',
      add_service: 'Afegir servei',
      payout_eyebrow: 'Exemple · pla mensual',
      payout_client_pays: 'Paga el client',
      payout_stripe_fee: 'Stripe (1,5% + 0,25€)',
      payout_tv_fee: 'Comissió TV (5%)',
      payout_net_title: 'Tu reps (net)',
      payout_net_pct: '93,3% del preu',
    },
    session_tour: {
      title: 'Així dissenyes una sessió',
      subtitle: "Vista prèvia interactiva de l'editor SIKU AI",
      session_name: 'Sessió · Intervals Pyramid 6×400m',
      saved_badge: 'Desat',
      assign_btn: 'Assignar',
      warmup_label: 'WARM-UP',
      warmup_value: '10 min Z1',
      warmup_desc: 'Rodatge suau',
      main_label: 'BLOC PRINCIPAL · PYRAMID 6×400M',
      main_value: '6 × 400m',
      main_desc: '24-25 amb recuperació 200m Z1',
      cool_label: 'COOL-DOWN',
      cool_value: '10 min Z1',
      cool_desc: 'Tornada a la calma',
      metrics: {
        duration: 'Durada total',
        load: 'Carga estimat',
        acuteLoad: 'Fatiga Aguda impacte',
        zone: 'Zona principal',
        sport: 'Esport',
        assignments: 'Assignacions',
      },
      action_duplicate: 'Duplicar a plantilla',
      action_assign: 'Assignar a atleta',
      action_siku: 'SIKU · Optimitzar amb AI',
      preview_note:
        "Això és només una vista prèvia. La teva primera sessió real es desarà quan l'assignis a un atleta.",
      features: [
        {
          title: 'Ajust per ACWR',
          body: 'Càrrega segons el teu ràtio agut:crònic',
        },
        { title: 'Blocs amb IA', body: 'SIKU proposa sèries i recuperacions' },
        {
          title: 'Plantilles reutilitzables',
          body: 'Desa i duplica sessions amb un clic',
        },
      ],
    },
    invite: {
      title: 'Convida el teu primer esportista',
      subtitle: 'Genera un enllaç o codi QR per començar',
      link_title: "Enllaç d'invitació",
      link_subtitle: 'Comparteix amb qualsevol esportista',
      link_validity: "Enllaç vàlid 30 dies · sense límit d'usos · {count} acceptacions",
      share_whatsapp: 'WhatsApp',
      share_email: 'Email',
      share_copy: 'Copiar',
      copied: 'Copiat!',
      manage_link: 'Gestionar enllaç',
      qr_title: 'Codi QR',
      qr_subtitle: "Escaneja des de l'app de l'esportista",
      qr_download: 'Descarregar QR',
      email_label: 'O convida per email directament',
      email_placeholder: 'email@esportista.com',
      email_send: 'Enviar',
      email_sending: 'Enviant…',
      email_sent: 'Invitació enviada',
      email_invalid: 'Introdueix un email vàlid.',
      how_title: 'Com funciona',
      how_steps: [
        { title: "Comparteix l'enllaç o QR", body: 'Per WhatsApp, email o QR' },
        {
          title: "L'esportista crea el seu compte",
          body: 'Amb el teu enllaç queda vinculat',
        },
        {
          title: 'Apareix al teu tauler',
          body: 'Llest per assignar-li sessions',
        },
      ],
      later_title: 'Convidar més tard',
      later_body:
        'Pots afegir esportistes des del teu tauler en qualsevol moment. Aquest pas és opcional.',
      later_remind: 'Recordar en 24h per email',
      skip_invite: 'Ometre invitació',
      finish: 'Finalitzar onboarding',
    },
  },
  org_tipo: {
    step_label: 'Pas 1 de 6',
    title: 'Quin tipus d’organització estàs creant?',
    subtitle: 'Adaptem la configuració segons el teu model de negoci',
    cards: {
      club: {
        title: 'Club esportiu',
        subtitle: 'Club amateur o federat · Gestió de socis',
        features: [
          'Multi-equips per categoria',
          'Categories per edat',
          'Quotes mensuals automàtiques',
        ],
      },
      centro: {
        title: 'Centre esportiu',
        subtitle: 'Gimnàs, box o centre privat · Reserves',
        features: [
          'Reserves en línia des de l’app',
          'Múltiples instal·lacions',
          'Bons d’accés flexibles',
        ],
      },
      academia: {
        title: 'Acadèmia formativa',
        subtitle: 'Escola tècnica · Cursos i certificacions',
        features: ['Plans formatius per nivell', 'Alumnes per cohort', 'Avaluacions i certificats'],
      },
      federacion: {
        title: 'Federació / Associació',
        subtitle: 'Organisme regulador · Clubs afiliats',
        features: ['Jerarquia de clubs', 'Competicions i lligues', 'Rànquings federats'],
      },
    },
    back: 'Anterior',
    continue: 'Següent',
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
      'A partir d’esportistes de la teva edat i objectiu, et suggerim començar amb {sports}.',
    ai_suggestion_cta: 'Aplicar el suggeriment',
    make_primary: 'Fer principal',
    make_primary_aria: 'Marcar {sport} com a principal',
    catalog_loading: 'Carregant el catàleg d’esports…',
    catalog_error: 'No hem pogut carregar el catàleg d’esports.',
    catalog_retry: 'Tornar-ho a provar',
    catalog_empty: 'Ara mateix no hi ha cap esport disponible al catàleg.',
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
    health_title: 'La teva salut, totalment a les teves mans',
    health_assurances: [
      {
        title: 'Xifrat d’extrem a extrem',
        body: 'Només tu i proveïdors autoritzats per tu',
      },
      {
        title: 'Control total',
        body: 'Veure, editar o esborrar en qualsevol moment',
      },
      {
        title: 'Mai compartit',
        body: 'Sense ús publicitari · sense venda a tercers',
      },
    ],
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
    autosave_hint: 'Sauvegarde auto · Chiffré',
    selected_counter: '{n} sur {total} sélectionnés',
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
    brand_aria: 'TrainingView, aller à l’accueil',
    pill: 'Performance',
    greeting_line_a: 'Bienvenue',
    greeting_fallback: 'Athlète',
    hero_caption: 'Optimisation de haute performance',
    panel_title: 'Configurons votre profil',
    panel_subtitle:
      'En 3 minutes, vous aurez votre premier plan d’entraînement personnalisé par l’IA. Voici les étapes :',
    roadmap: [
      { title: 'Profil de base', hint: 'Vos données physiques' },
      { title: 'Sports', hint: 'Ce que vous pratiquez' },
      { title: 'Niveau', hint: 'Votre expérience par sport' },
      { title: 'Objectifs', hint: 'Ce que vous voulez atteindre' },
      { title: 'Préférences', hint: 'Fréquence, santé et intégrations' },
    ],
    cta_start: 'Démarrer la configuration',
    later_settings: 'Configurer plus tard depuis les Réglages',
  },
  branch_shell: {
    brand_aria: 'TrainingView, aller à l’accueil',
    step_label: 'Étape {current} sur {total}',
    skip_now: 'Passer pour l’instant',
  },
  pro_welcome: {
    eyebrow: 'Bienvenue · Coach',
    greeting: 'Bonjour',
    greeting_with_name: 'Bonjour, {greeting}',
    subtitle: 'Configurez votre activité de coaching en 8 étapes. Environ 10 minutes.',
    value_cards: [
      {
        title: 'Gérez vos athlètes',
        body: 'Individuel et groupes · plans et suivi',
      },
      {
        title: 'SIKU AI conçoit vos plans',
        body: 'Templates + suggestions par athlète',
      },
      {
        title: 'Encaissez avec Stripe Connect',
        body: 'Virements automatiques · commission 5%',
      },
      {
        title: 'Analytique Train-Link',
        body: 'Carga Crónica/Readiness de tous vos clients',
      },
    ],
    cta_start: 'Commencer la configuration',
    skip_explore: 'Passer et explorer d’abord',
    showcase_title: 'Votre configuration en 8 étapes',
    roadmap: [
      'Données professionnelles',
      'Sports et spécialisation',
      'Documents KYC (vérification)',
      'Vérification automatique',
      'Certification vérifiée',
      'Services et tarifs',
      'Visite d’une séance',
      'Inviter le premier athlète',
    ],
    kyc_note: 'Environ 10 min · le KYC peut prendre 24-48h',
  },
  pro: {
    shell: {
      next: 'Suivant',
      back: 'Précédent',
      saving: 'Enregistrement…',
      finish: "Terminer l'onboarding",
    },
    details: {
      eyebrow: 'Étape 2 · Profil professionnel',
      title: 'Dites-nous qui vous êtes',
      subtitle:
        "C'est ainsi que vous apparaîtrez aux athlètes. Voyez le résultat en direct à droite.",
      avatar_title: 'Photo professionnelle',
      avatar_hint: 'JPG ou PNG · max 5 Mo · 400×400 recommandé',
      avatar_upload: 'Importer une photo',
      field_name_label: 'Nom professionnel',
      field_name_placeholder: 'Vos nom et prénom',
      field_alias_label: 'Alias public',
      field_alias_placeholder: '@votre_alias',
      field_bio_label: 'Biographie',
      field_bio_placeholder:
        "Parlez-leur de votre expérience, votre spécialité et votre philosophie d'entraînement…",
      field_languages_label: 'Langues que vous parlez',
      field_languages_add: '+ Ajouter',
      field_experience_label: "Années d'expérience",
      field_experience_placeholder: 'p. ex. 12',
      field_location_label: 'Localisation principale',
      field_location_placeholder: 'Ville, pays',
      field_modality_label: 'Mode de travail',
      modality_options: {
        remote: 'À distance',
        hybrid: 'Hybride',
        in_person: 'En présentiel',
      },
      preview_eyebrow: 'Aperçu · votre profil public',
      preview_pending_badge: 'Vérification en attente',
      preview_cta: 'Réserver une séance',
      preview_stat_experience: 'Expérience',
      preview_stat_location: 'Localisation',
      preview_stat_languages: 'Langues',
      preview_search_hint: 'Vous apparaîtrez dans les recherches de {sport} · {location}',
      error_required: 'Il nous faut au moins votre nom professionnel et votre alias public.',
    },
    expertise: {
      title: 'Vos sports et votre spécialisation',
      subtitle: "Choisissez jusqu'à 3 sports et indiquez votre spécialisation principale",
      primary_badge: 'PRINCIPAL',
      multi_sport: 'Multisport',
      select_at_least_one: 'Sélectionnez au moins un sport pour continuer.',
      certs_title: 'Certifications',
      certs_optional: '(facultatif)',
      certs_kyc_note: 'Après validation KYC, elles apparaîtront comme vérifiées',
      certs_add: 'Ajouter une certification',
      certs_placeholder: 'Nom de la certification',
      footer_summary: '{count} sur 3 sports · {primary} principal',
    },
    verify_identity: {
      title: "Vérification d'identité",
      subtitle:
        'Importez les documents requis pour obtenir votre certification KYC (processus Stripe Identity · 24-48h)',
      privacy_title: 'Vos documents sont chiffrés et utilisés uniquement pour la vérification',
      privacy_body:
        "RGPD + Stripe · ils n'apparaissent pas sur votre profil public · supprimés 30 jours après vérification",
      doc_identity_label: "Pièce d'identité / Passeport",
      doc_activity_label: "Justificatif d'activité",
      drop_hint: 'Glissez ici ou sélectionnez un fichier',
      select_file: 'Sélectionner',
      replace: 'Remplacer',
      uploaded: 'importé',
      requirements: [
        'Formats JPG, PNG ou PDF',
        'Max. 10 Mo par fichier',
        'Document valide (non expiré)',
        'Lisible et non recadré',
      ],
      legal_note:
        'Stripe agit comme processeur KYC dans le cadre de notre contrat DPA · Conformité RGPD Art.9, PSD2 SCA · Questions : kyc@trainingview.es',
      trust: [
        {
          title: 'Paiements sécurisés',
          body: 'Encaissez via Stripe sans risque',
        },
        { title: 'Conformité légale', body: 'RGPD Art.9 et PSD2 SCA' },
        { title: 'Label vérifié', body: 'Votre profil affiche Coach vérifié' },
      ],
      submit: 'Envoyer pour vérification',
      error_required: 'Importez au moins un document pour continuer.',
    },
    verify_processing: {
      title: 'Votre KYC est en cours',
      subtitle: 'Stripe Identity examine vos documents.',
      timeline: [
        { title: 'Documents reçus', body: 'Il y a 2 minutes' },
        {
          title: 'Analyse des documents',
          body: 'Scan OCR + vérification faciale',
        },
        {
          title: 'Vérification manuelle (si nécessaire)',
          body: "En cours d'examen par l'équipe Stripe",
        },
        { title: 'Résultat final', body: 'Vous recevrez un email' },
      ],
      meanwhile_title: 'En attendant, vous pouvez :',
      meanwhile: [
        'Configurer vos services et tarifs',
        'Explorer votre tableau de bord coach',
        'Inviter vos premiers athlètes',
      ],
      eta: 'Temps estimé : 24-48 heures',
      hint: 'Vous pouvez continuer à configurer votre compte pendant que nous attendons la vérification.',
      cta: 'Continuer la configuration',
    },
    verified: {
      title: 'Vous êtes vérifié !',
      subtitle: 'Vous apparaissez désormais comme Coach certifié sur TrainingView',
      seal_badge: 'COACH VÉRIFIÉ',
      certificate_valid: "Vérifié le {verified} · Valide jusqu'au {valid}",
      certificate_id: 'Certificate ID · {id}',
      benefits_title: 'Vous pouvez maintenant :',
      benefits: [
        'Encaisser avec Stripe Connect',
        'Apparaître dans les recherches mises en avant',
        'Utiliser le label officiel sur votre profil',
      ],
      cta: 'Continuer',
    },
    services: {
      title: 'Vos services et tarifs',
      subtitle: 'Définissez ce que vous proposez et à quel prix · Stripe Connect + commission 5%',
      stripe_connected_title: 'Stripe Connect activé',
      stripe_connected_body:
        'acct_1Nxxx · versements automatiques hebdomadaires · commission TV 5%',
      stripe_manage: 'Gérer',
      services_eyebrow: 'VOS SERVICES',
      service_active: 'Actif',
      add_service: 'Ajouter un service',
      payout_eyebrow: 'Exemple · forfait mensuel',
      payout_client_pays: 'Le client paie',
      payout_stripe_fee: 'Stripe (1,5% + 0,25€)',
      payout_tv_fee: 'Commission TV (5%)',
      payout_net_title: 'Vous recevez (net)',
      payout_net_pct: '93,3% du prix',
    },
    session_tour: {
      title: 'Voici comment concevoir une séance',
      subtitle: "Aperçu interactif de l'éditeur SIKU AI",
      session_name: 'Séance · Intervalles Pyramid 6×400m',
      saved_badge: 'Enregistré',
      assign_btn: 'Assigner',
      warmup_label: 'WARM-UP',
      warmup_value: '10 min Z1',
      warmup_desc: 'Footing léger',
      main_label: 'BLOC PRINCIPAL · PYRAMID 6×400M',
      main_value: '6 × 400m',
      main_desc: '24-25 avec récupération 200m Z1',
      cool_label: 'COOL-DOWN',
      cool_value: '10 min Z1',
      cool_desc: 'Retour au calme',
      metrics: {
        duration: 'Durée totale',
        load: 'Carga estimé',
        acuteLoad: 'Fatiga Aguda impact',
        zone: 'Zone principale',
        sport: 'Sport',
        assignments: 'Assignations',
      },
      action_duplicate: 'Dupliquer en modèle',
      action_assign: 'Assigner à un athlète',
      action_siku: "SIKU · Optimiser avec l'IA",
      preview_note:
        "Ceci n'est qu'un aperçu. Votre première vraie séance sera enregistrée lorsque vous l'assignerez à un athlète.",
      features: [
        {
          title: 'Ajustement par ACWR',
          body: 'Charge selon votre ratio aigu:chronique',
        },
        {
          title: 'Blocs avec IA',
          body: 'SIKU propose des séries et des récupérations',
        },
        {
          title: 'Modèles réutilisables',
          body: 'Enregistrez et dupliquez des séances en un clic',
        },
      ],
    },
    invite: {
      title: 'Invitez votre premier athlète',
      subtitle: 'Générez un lien ou un code QR pour commencer',
      link_title: "Lien d'invitation",
      link_subtitle: "Partagez avec n'importe quel athlète",
      link_validity: "Lien valide 30 jours · sans limite d'utilisations · {count} acceptations",
      share_whatsapp: 'WhatsApp',
      share_email: 'Email',
      share_copy: 'Copier',
      copied: 'Copié !',
      manage_link: 'Gérer le lien',
      qr_title: 'Code QR',
      qr_subtitle: "Scannez depuis l'app de l'athlète",
      qr_download: 'Télécharger le QR',
      email_label: 'Ou invitez directement par email',
      email_placeholder: 'email@athlete.com',
      email_send: 'Envoyer',
      email_sending: 'Envoi…',
      email_sent: 'Invitation envoyée',
      email_invalid: 'Saisissez un email valide.',
      how_title: 'Comment ça marche',
      how_steps: [
        {
          title: 'Partagez le lien ou le QR',
          body: 'Par WhatsApp, email ou QR',
        },
        {
          title: "L'athlète crée son compte",
          body: 'Avec votre lien, il est rattaché',
        },
        {
          title: 'Il apparaît dans votre tableau de bord',
          body: 'Prêt à lui assigner des séances',
        },
      ],
      later_title: 'Inviter plus tard',
      later_body:
        'Vous pouvez ajouter des athlètes depuis votre tableau de bord à tout moment. Cette étape est facultative.',
      later_remind: 'Me rappeler dans 24h par email',
      skip_invite: "Passer l'invitation",
      finish: "Terminer l'onboarding",
    },
  },
  org_tipo: {
    step_label: 'Étape 1 sur 6',
    title: 'Quel type d’organisation créez-vous ?',
    subtitle: 'Nous adaptons la configuration à votre modèle économique',
    cards: {
      club: {
        title: 'Club sportif',
        subtitle: 'Club amateur ou fédéré · Gestion des membres',
        features: [
          'Multi-équipes par catégorie',
          'Catégories par âge',
          'Cotisations mensuelles automatiques',
        ],
      },
      centro: {
        title: 'Centre sportif',
        subtitle: 'Gym, box ou centre privé · Réservations',
        features: [
          'Réservations en ligne depuis l’app',
          'Plusieurs installations',
          'Forfaits d’accès flexibles',
        ],
      },
      academia: {
        title: 'Académie de formation',
        subtitle: 'École technique · Cours et certifications',
        features: [
          'Plans de formation par niveau',
          'Élèves par cohorte',
          'Évaluations et certificats',
        ],
      },
      federacion: {
        title: 'Fédération / Association',
        subtitle: 'Organisme régulateur · Clubs affiliés',
        features: ['Hiérarchie de clubs', 'Compétitions et ligues', 'Classements fédérés'],
      },
    },
    back: 'Précédent',
    continue: 'Suivant',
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
      'D’après les sportifs de votre âge ayant le même objectif, nous vous suggérons de commencer par {sports}.',
    ai_suggestion_cta: 'Appliquer la suggestion',
    make_primary: 'Définir comme principal',
    make_primary_aria: 'Définir {sport} comme sport principal',
    catalog_loading: 'Chargement du catalogue de sports…',
    catalog_error: 'Impossible de charger le catalogue de sports.',
    catalog_retry: 'Réessayer',
    catalog_empty: 'Aucun sport n’est disponible dans le catalogue pour le moment.',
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
    health_title: 'Votre santé, entièrement entre vos mains',
    health_assurances: [
      {
        title: 'Chiffré de bout en bout',
        body: 'Vous seul et les prestataires que vous autorisez',
      },
      {
        title: 'Contrôle total',
        body: 'Voir, modifier ou supprimer à tout moment',
      },
      {
        title: 'Jamais partagé',
        body: 'Pas de publicité · jamais vendu à des tiers',
      },
    ],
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
    autosave_hint: 'Automatisch gespeichert · Verschlüsselt',
    selected_counter: '{n} von {total} ausgewählt',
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
    brand_aria: 'TrainingView, zur Startseite',
    pill: 'Performance',
    greeting_line_a: 'Willkommen',
    greeting_fallback: 'Athlet',
    hero_caption: 'Hochleistungs-Optimierung',
    panel_title: 'Richten wir dein Profil ein',
    panel_subtitle:
      'In 3 Minuten hast du deinen ersten personalisierten KI-Trainingsplan. Das sind die Schritte:',
    roadmap: [
      { title: 'Basisprofil', hint: 'Deine körperlichen Daten' },
      { title: 'Sportarten', hint: 'Was du machst' },
      { title: 'Niveau', hint: 'Deine Erfahrung pro Sportart' },
      { title: 'Ziele', hint: 'Was du erreichen willst' },
      {
        title: 'Präferenzen',
        hint: 'Häufigkeit, Gesundheit und Integrationen',
      },
    ],
    cta_start: 'Einrichtung starten',
    later_settings: 'Später in den Einstellungen einrichten',
  },
  branch_shell: {
    brand_aria: 'TrainingView, zur Startseite',
    step_label: 'Schritt {current} von {total}',
    skip_now: 'Vorerst überspringen',
  },
  pro_welcome: {
    eyebrow: 'Willkommen · Coach',
    greeting: 'Hallo',
    greeting_with_name: 'Hallo, {greeting}',
    subtitle: 'Richte dein Coaching-Geschäft in 8 Schritten ein. Etwa 10 Minuten.',
    value_cards: [
      {
        title: 'Verwalte deine Athleten',
        body: '1-zu-1 und Gruppen · Pläne und Tracking',
      },
      {
        title: 'SIKU AI entwirft deine Pläne',
        body: 'Templates + Vorschläge pro Athlet',
      },
      {
        title: 'Kassiere mit Stripe Connect',
        body: 'Automatische Auszahlungen · 5% Gebühr',
      },
      {
        title: 'Train-Link-Analytik',
        body: 'Carga Crónica/Readiness all deiner Kunden',
      },
    ],
    cta_start: 'Einrichtung starten',
    skip_explore: 'Überspringen und zuerst erkunden',
    showcase_title: 'Deine Einrichtung in 8 Schritten',
    roadmap: [
      'Berufliche Daten',
      'Sportarten und Spezialisierung',
      'KYC-Dokumente (Verifizierung)',
      'Automatische Verifizierung',
      'Verifizierte Zertifizierung',
      'Leistungen und Preise',
      'Rundgang durch eine Einheit',
      'Ersten Athleten einladen',
    ],
    kyc_note: 'Etwa 10 Min · das KYC kann 24-48h dauern',
  },
  pro: {
    shell: {
      next: 'Weiter',
      back: 'Zurück',
      saving: 'Speichern…',
      finish: 'Onboarding abschließen',
    },
    details: {
      eyebrow: 'Schritt 2 · Professionelles Profil',
      title: 'Erzähl uns, wer du bist',
      subtitle: 'So erscheinst du den Athleten. Sieh dir das Ergebnis live rechts an.',
      avatar_title: 'Professionelles Foto',
      avatar_hint: 'JPG oder PNG · max. 5 MB · 400×400 empfohlen',
      avatar_upload: 'Foto hochladen',
      field_name_label: 'Professioneller Name',
      field_name_placeholder: 'Dein Vor- und Nachname',
      field_alias_label: 'Öffentlicher Alias',
      field_alias_placeholder: '@dein_alias',
      field_bio_label: 'Biografie',
      field_bio_placeholder:
        'Erzähl von deiner Erfahrung, deiner Spezialität und deiner Trainingsphilosophie…',
      field_languages_label: 'Sprachen, die du sprichst',
      field_languages_add: '+ Hinzufügen',
      field_experience_label: 'Jahre Erfahrung',
      field_experience_placeholder: 'z. B. 12',
      field_location_label: 'Standort',
      field_location_placeholder: 'Stadt, Land',
      field_modality_label: 'Arbeitsweise',
      modality_options: {
        remote: 'Remote',
        hybrid: 'Hybrid',
        in_person: 'Vor Ort',
      },
      preview_eyebrow: 'Vorschau · dein öffentliches Profil',
      preview_pending_badge: 'Verifizierung ausstehend',
      preview_cta: 'Session buchen',
      preview_stat_experience: 'Erfahrung',
      preview_stat_location: 'Standort',
      preview_stat_languages: 'Sprachen',
      preview_search_hint: 'Du erscheinst in Suchen nach {sport} · {location}',
      error_required:
        'Wir benötigen mindestens deinen professionellen Namen und öffentlichen Alias.',
    },
    expertise: {
      title: 'Deine Sportarten und Spezialisierung',
      subtitle: 'Wähle bis zu 3 Sportarten und markiere deine Hauptspezialisierung',
      primary_badge: 'HAUPT',
      multi_sport: 'Mehrere Sportarten',
      select_at_least_one: 'Wähle mindestens eine Sportart, um fortzufahren.',
      certs_title: 'Zertifizierungen',
      certs_optional: '(optional)',
      certs_kyc_note: 'Nach der KYC-Validierung erscheinen sie als verifiziert',
      certs_add: 'Zertifizierung hinzufügen',
      certs_placeholder: 'Name der Zertifizierung',
      footer_summary: '{count} von 3 Sportarten · {primary} Haupt',
    },
    verify_identity: {
      title: 'Identitätsprüfung',
      subtitle:
        'Lade die erforderlichen Dokumente hoch, um deine KYC-Zertifizierung zu erhalten (Stripe-Identity-Prozess · 24-48h)',
      privacy_title:
        'Deine Dokumente sind verschlüsselt und werden nur zur Verifizierung verwendet',
      privacy_body:
        'DSGVO + Stripe · sie erscheinen nicht in deinem öffentlichen Profil · werden 30 Tage nach der Verifizierung gelöscht',
      doc_identity_label: 'Ausweis / Reisepass',
      doc_activity_label: 'Tätigkeitsnachweis',
      drop_hint: 'Hierher ziehen oder eine Datei auswählen',
      select_file: 'Auswählen',
      replace: 'Ersetzen',
      uploaded: 'hochgeladen',
      requirements: [
        'Formate JPG, PNG oder PDF',
        'Max. 10 MB pro Datei',
        'Gültiges Dokument (nicht abgelaufen)',
        'Lesbar und nicht beschnitten',
      ],
      legal_note:
        'Stripe fungiert als KYC-Verarbeiter im Rahmen unseres DPA-Vertrags · Konformität DSGVO Art.9, PSD2 SCA · Fragen: kyc@trainingview.es',
      trust: [
        {
          title: 'Sichere Zahlungen',
          body: 'Kassiere über Stripe ohne Risiken',
        },
        { title: 'Rechtskonformität', body: 'DSGVO Art.9 und PSD2 SCA' },
        {
          title: 'Verifiziertes Siegel',
          body: 'Dein Profil zeigt Verifizierter Coach',
        },
      ],
      submit: 'Zur Verifizierung senden',
      error_required: 'Lade mindestens ein Dokument hoch, um fortzufahren.',
    },
    verify_processing: {
      title: 'Dein KYC wird bearbeitet',
      subtitle: 'Stripe Identity prüft deine Dokumente.',
      timeline: [
        { title: 'Dokumente erhalten', body: 'Vor 2 Minuten' },
        {
          title: 'Dokumentenanalyse',
          body: 'OCR-Scan + Gesichtsverifizierung',
        },
        {
          title: 'Manuelle Prüfung (falls erforderlich)',
          body: 'In Prüfung durch das Stripe-Team',
        },
        { title: 'Endergebnis', body: 'Du erhältst eine E-Mail' },
      ],
      meanwhile_title: 'Während du wartest, kannst du:',
      meanwhile: [
        'Deine Services und Preise einrichten',
        'Dein Coach-Dashboard erkunden',
        'Deine ersten Athleten einladen',
      ],
      eta: 'Geschätzte Zeit: 24-48 Stunden',
      hint: 'Du kannst dein Konto weiter einrichten, während wir auf die Verifizierung warten.',
      cta: 'Weiter einrichten',
    },
    verified: {
      title: 'Du bist verifiziert!',
      subtitle: 'Du erscheinst jetzt als zertifizierter Coach auf TrainingView',
      seal_badge: 'VERIFIZIERTER COACH',
      certificate_valid: 'Verifiziert am {verified} · Gültig bis {valid}',
      certificate_id: 'Certificate ID · {id}',
      benefits_title: 'Du kannst jetzt:',
      benefits: [
        'Mit Stripe Connect kassieren',
        'In hervorgehobenen Suchen erscheinen',
        'Das offizielle Siegel in deinem Profil verwenden',
      ],
      cta: 'Weiter',
    },
    services: {
      title: 'Deine Services und Preise',
      subtitle: 'Lege fest, was du anbietest und zu welchem Preis · Stripe Connect + 5% Provision',
      stripe_connected_title: 'Stripe Connect aktiviert',
      stripe_connected_body:
        'acct_1Nxxx · automatische wöchentliche Auszahlungen · TV-Provision 5%',
      stripe_manage: 'Verwalten',
      services_eyebrow: 'DEINE SERVICES',
      service_active: 'Aktiv',
      add_service: 'Service hinzufügen',
      payout_eyebrow: 'Beispiel · Monatsplan',
      payout_client_pays: 'Kunde zahlt',
      payout_stripe_fee: 'Stripe (1,5% + 0,25€)',
      payout_tv_fee: 'TV-Provision (5%)',
      payout_net_title: 'Du erhältst (netto)',
      payout_net_pct: '93,3% des Preises',
    },
    session_tour: {
      title: 'So gestaltest du eine Session',
      subtitle: 'Interaktive Vorschau des SIKU-AI-Editors',
      session_name: 'Session · Intervalle Pyramid 6×400m',
      saved_badge: 'Gespeichert',
      assign_btn: 'Zuweisen',
      warmup_label: 'WARM-UP',
      warmup_value: '10 min Z1',
      warmup_desc: 'Lockeres Einlaufen',
      main_label: 'HAUPTBLOCK · PYRAMID 6×400M',
      main_value: '6 × 400m',
      main_desc: '24-25 mit Erholung 200m Z1',
      cool_label: 'COOL-DOWN',
      cool_value: '10 min Z1',
      cool_desc: 'Auslaufen',
      metrics: {
        duration: 'Gesamtdauer',
        load: 'Geschätzter Carga',
        acuteLoad: 'Fatiga Aguda Impact',
        zone: 'Hauptzone',
        sport: 'Sportart',
        assignments: 'Zuweisungen',
      },
      action_duplicate: 'Als Vorlage duplizieren',
      action_assign: 'Athleten zuweisen',
      action_siku: 'SIKU · Mit AI optimieren',
      preview_note:
        'Dies ist nur eine Vorschau. Deine erste echte Session wird gespeichert, wenn du sie einem Athleten zuweist.',
      features: [
        {
          title: 'Anpassung nach ACWR',
          body: 'Belastung je nach deinem Akut:Chronisch-Verhältnis',
        },
        {
          title: 'Blöcke mit KI',
          body: 'SIKU schlägt Serien und Erholungen vor',
        },
        {
          title: 'Wiederverwendbare Vorlagen',
          body: 'Speichere und dupliziere Sessions mit einem Klick',
        },
      ],
    },
    invite: {
      title: 'Lade deinen ersten Athleten ein',
      subtitle: 'Erstelle einen Link oder QR-Code, um loszulegen',
      link_title: 'Einladungslink',
      link_subtitle: 'Teile ihn mit jedem Athleten',
      link_validity: 'Link 30 Tage gültig · unbegrenzte Nutzungen · {count} Annahmen',
      share_whatsapp: 'WhatsApp',
      share_email: 'E-Mail',
      share_copy: 'Kopieren',
      copied: 'Kopiert!',
      manage_link: 'Link verwalten',
      qr_title: 'QR-Code',
      qr_subtitle: 'Scanne aus der Athleten-App',
      qr_download: 'QR herunterladen',
      email_label: 'Oder lade direkt per E-Mail ein',
      email_placeholder: 'email@athlet.com',
      email_send: 'Senden',
      email_sending: 'Senden…',
      email_sent: 'Einladung gesendet',
      email_invalid: 'Gib eine gültige E-Mail ein.',
      how_title: 'So funktioniert es',
      how_steps: [
        {
          title: 'Teile den Link oder QR',
          body: 'Per WhatsApp, E-Mail oder QR',
        },
        {
          title: 'Der Athlet erstellt sein Konto',
          body: 'Mit deinem Link ist er verknüpft',
        },
        {
          title: 'Er erscheint in deinem Dashboard',
          body: 'Bereit, ihm Sessions zuzuweisen',
        },
      ],
      later_title: 'Später einladen',
      later_body:
        'Du kannst Athleten jederzeit über dein Dashboard hinzufügen. Dieser Schritt ist optional.',
      later_remind: 'In 24h per E-Mail erinnern',
      skip_invite: 'Einladung überspringen',
      finish: 'Onboarding abschließen',
    },
  },
  org_tipo: {
    step_label: 'Schritt 1 von 6',
    title: 'Welche Art von Organisation erstellst du?',
    subtitle: 'Wir passen die Einrichtung an dein Geschäftsmodell an',
    cards: {
      club: {
        title: 'Sportverein',
        subtitle: 'Amateur- oder Verbandsverein · Mitgliederverwaltung',
        features: [
          'Mehrere Teams nach Kategorie',
          'Alterskategorien',
          'Automatische Monatsbeiträge',
        ],
      },
      centro: {
        title: 'Sportzentrum',
        subtitle: 'Gym, Box oder Privatzentrum · Buchungen',
        features: ['Online-Buchungen aus der App', 'Mehrere Anlagen', 'Flexible Zugangspässe'],
      },
      academia: {
        title: 'Ausbildungsakademie',
        subtitle: 'Technische Schule · Kurse und Zertifizierungen',
        features: [
          'Ausbildungspläne nach Niveau',
          'Schüler nach Kohorte',
          'Bewertungen und Zertifikate',
        ],
      },
      federacion: {
        title: 'Verband / Vereinigung',
        subtitle: 'Regulierungsstelle · Angeschlossene Vereine',
        features: ['Vereinshierarchie', 'Wettkämpfe und Ligen', 'Verbandsrankings'],
      },
    },
    back: 'Zurück',
    continue: 'Weiter',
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
      'Basierend auf Sportlern in deinem Alter mit deinem Ziel empfehlen wir, mit {sports} zu starten.',
    ai_suggestion_cta: 'Vorschlag übernehmen',
    make_primary: 'Als Hauptsportart',
    make_primary_aria: '{sport} als Hauptsportart festlegen',
    catalog_loading: 'Sportartenkatalog wird geladen…',
    catalog_error: 'Der Sportartenkatalog konnte nicht geladen werden.',
    catalog_retry: 'Erneut versuchen',
    catalog_empty: 'Derzeit ist keine Sportart im Katalog verfügbar.',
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
    health_title: 'Deine Gesundheit, ganz in deiner Hand',
    health_assurances: [
      {
        title: 'Ende-zu-Ende-verschlüsselt',
        body: 'Nur du und von dir autorisierte Anbieter',
      },
      {
        title: 'Volle Kontrolle',
        body: 'Jederzeit ansehen, bearbeiten oder löschen',
      },
      {
        title: 'Niemals geteilt',
        body: 'Keine Werbung · kein Verkauf an Dritte',
      },
    ],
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
    autosave_hint: 'Salvataggio automatico · Crittografato',
    selected_counter: '{n} di {total} selezionati',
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
    brand_aria: 'TrainingView, vai alla home',
    pill: 'Performance',
    greeting_line_a: 'Benvenuto',
    greeting_fallback: 'Atleta',
    hero_caption: 'Ottimizzazione ad alte prestazioni',
    panel_title: 'Configuriamo il tuo profilo',
    panel_subtitle:
      'In 3 minuti avrai il tuo primo piano di allenamento personalizzato con l’IA. Questi sono i passaggi:',
    roadmap: [
      { title: 'Profilo base', hint: 'I tuoi dati fisici' },
      { title: 'Sport', hint: 'Cosa pratichi' },
      { title: 'Livello', hint: 'La tua esperienza per sport' },
      { title: 'Obiettivi', hint: 'Cosa vuoi ottenere' },
      { title: 'Preferenze', hint: 'Frequenza, salute e integrazioni' },
    ],
    cta_start: 'Inizia la configurazione',
    later_settings: 'Configura più tardi dalle Impostazioni',
  },
  branch_shell: {
    brand_aria: 'TrainingView, vai alla home',
    step_label: 'Passaggio {current} di {total}',
    skip_now: 'Salta per ora',
  },
  pro_welcome: {
    eyebrow: 'Benvenuto · Coach',
    greeting: 'Ciao',
    greeting_with_name: 'Ciao, {greeting}',
    subtitle: 'Configura la tua attività di coaching in 8 passaggi. Circa 10 minuti.',
    value_cards: [
      {
        title: 'Gestisci i tuoi atleti',
        body: '1-to-1 e gruppi · piani e monitoraggio',
      },
      {
        title: 'SIKU AI progetta i tuoi piani',
        body: 'Template + suggerimenti per atleta',
      },
      {
        title: 'Incassa con Stripe Connect',
        body: 'Pagamenti automatici · commissione 5%',
      },
      {
        title: 'Analisi Train-Link',
        body: 'Carga Crónica/Readiness di tutti i tuoi clienti',
      },
    ],
    cta_start: 'Inizia la configurazione',
    skip_explore: 'Salta ed esplora prima',
    showcase_title: 'La tua configurazione in 8 passaggi',
    roadmap: [
      'Dati professionali',
      'Sport e specializzazione',
      'Documenti KYC (verifica)',
      'Verifica automatica',
      'Certificazione verificata',
      'Servizi e prezzi',
      'Tour di una sessione',
      'Invita il primo atleta',
    ],
    kyc_note: 'Circa 10 min · il KYC può richiedere 24-48h',
  },
  pro: {
    shell: {
      next: 'Avanti',
      back: 'Indietro',
      saving: 'Salvataggio…',
      finish: 'Completa onboarding',
    },
    details: {
      eyebrow: 'Passo 2 · Profilo professionale',
      title: 'Raccontaci chi sei',
      subtitle: 'Così apparirai agli atleti. Guarda il risultato in tempo reale a destra.',
      avatar_title: 'Foto professionale',
      avatar_hint: 'JPG o PNG · max 5MB · 400×400 consigliato',
      avatar_upload: 'Carica foto',
      field_name_label: 'Nome professionale',
      field_name_placeholder: 'Il tuo nome e cognome',
      field_alias_label: 'Alias pubblico',
      field_alias_placeholder: '@il_tuo_alias',
      field_bio_label: 'Biografia',
      field_bio_placeholder:
        'Raccontagli la tua esperienza, la tua specialità e la tua filosofia di allenamento…',
      field_languages_label: 'Lingue che parli',
      field_languages_add: '+ Aggiungi',
      field_experience_label: 'Anni di esperienza',
      field_experience_placeholder: 'es. 12',
      field_location_label: 'Sede base',
      field_location_placeholder: 'Città, paese',
      field_modality_label: 'Modalità di lavoro',
      modality_options: {
        remote: 'Da remoto',
        hybrid: 'Ibrido',
        in_person: 'In presenza',
      },
      preview_eyebrow: 'Anteprima · il tuo profilo pubblico',
      preview_pending_badge: 'Verifica in sospeso',
      preview_cta: 'Prenota sessione',
      preview_stat_experience: 'Esperienza',
      preview_stat_location: 'Sede',
      preview_stat_languages: 'Lingue',
      preview_search_hint: 'Apparirai nelle ricerche di {sport} · {location}',
      error_required: "Ci servono almeno il tuo nome professionale e l'alias pubblico.",
    },
    expertise: {
      title: 'I tuoi sport e la tua specializzazione',
      subtitle: 'Scegli fino a 3 sport e indica la tua specializzazione principale',
      primary_badge: 'PRINCIPALE',
      multi_sport: 'Multisport',
      select_at_least_one: 'Seleziona almeno uno sport per continuare.',
      certs_title: 'Certificazioni',
      certs_optional: '(facoltativo)',
      certs_kyc_note: 'Dopo la validazione KYC appariranno come verificate',
      certs_add: 'Aggiungi certificazione',
      certs_placeholder: 'Nome della certificazione',
      footer_summary: '{count} di 3 sport · {primary} principale',
    },
    verify_identity: {
      title: "Verifica dell'identità",
      subtitle:
        'Carica i documenti richiesti per ottenere la tua certificazione KYC (processo Stripe Identity · 24-48h)',
      privacy_title: 'I tuoi documenti sono cifrati e usati solo per la verifica',
      privacy_body:
        'GDPR + Stripe · non appaiono nel tuo profilo pubblico · eliminati 30 giorni dopo la verifica',
      doc_identity_label: "Documento d'identità / Passaporto",
      doc_activity_label: 'Giustificativo di attività',
      drop_hint: 'Trascina qui o seleziona un file',
      select_file: 'Seleziona',
      replace: 'Sostituisci',
      uploaded: 'caricato',
      requirements: [
        'Formati JPG, PNG o PDF',
        'Max. 10 MB per file',
        'Documento valido (non scaduto)',
        'Leggibile e non ritagliato',
      ],
      legal_note:
        "Stripe agisce come processore KYC nell'ambito del nostro contratto DPA · Conformità GDPR Art.9, PSD2 SCA · Domande: kyc@trainingview.es",
      trust: [
        {
          title: 'Pagamenti sicuri',
          body: 'Incassa tramite Stripe senza rischi',
        },
        { title: 'Conformità legale', body: 'GDPR Art.9 e PSD2 SCA' },
        {
          title: 'Sigillo verificato',
          body: 'Il tuo profilo mostra Coach verificato',
        },
      ],
      submit: 'Invia per la verifica',
      error_required: 'Carica almeno un documento per continuare.',
    },
    verify_processing: {
      title: 'Il tuo KYC è in corso',
      subtitle: 'Stripe Identity sta esaminando i tuoi documenti.',
      timeline: [
        { title: 'Documenti ricevuti', body: '2 minuti fa' },
        {
          title: 'Analisi dei documenti',
          body: 'Scansione OCR + verifica facciale',
        },
        {
          title: 'Verifica manuale (se necessaria)',
          body: 'In revisione dal team Stripe',
        },
        { title: 'Risultato finale', body: "Riceverai un'email" },
      ],
      meanwhile_title: "Nell'attesa, puoi:",
      meanwhile: [
        'Configurare i tuoi servizi e prezzi',
        'Esplorare la tua dashboard coach',
        'Invitare i tuoi primi atleti',
      ],
      eta: 'Tempo stimato: 24-48 ore',
      hint: 'Puoi continuare a configurare il tuo account mentre attendiamo la verifica.',
      cta: 'Continua a configurare',
    },
    verified: {
      title: 'Sei verificato!',
      subtitle: 'Ora appari come Coach certificato su TrainingView',
      seal_badge: 'COACH VERIFICATO',
      certificate_valid: 'Verificato il {verified} · Valido fino al {valid}',
      certificate_id: 'Certificate ID · {id}',
      benefits_title: 'Ora puoi:',
      benefits: [
        'Incassare con Stripe Connect',
        'Apparire nelle ricerche in evidenza',
        'Usare il sigillo ufficiale sul tuo profilo',
      ],
      cta: 'Continua',
    },
    services: {
      title: 'I tuoi servizi e prezzi',
      subtitle: 'Definisci cosa offri e a quale prezzo · Stripe Connect + commissione 5%',
      stripe_connected_title: 'Stripe Connect attivato',
      stripe_connected_body: 'acct_1Nxxx · payout automatici settimanali · commissione TV 5%',
      stripe_manage: 'Gestisci',
      services_eyebrow: 'I TUOI SERVIZI',
      service_active: 'Attivo',
      add_service: 'Aggiungi servizio',
      payout_eyebrow: 'Esempio · piano mensile',
      payout_client_pays: 'Paga il cliente',
      payout_stripe_fee: 'Stripe (1,5% + 0,25€)',
      payout_tv_fee: 'Commissione TV (5%)',
      payout_net_title: 'Tu ricevi (netto)',
      payout_net_pct: '93,3% del prezzo',
    },
    session_tour: {
      title: 'Ecco come progetti una sessione',
      subtitle: "Anteprima interattiva dell'editor SIKU AI",
      session_name: 'Sessione · Intervalli Pyramid 6×400m',
      saved_badge: 'Salvato',
      assign_btn: 'Assegna',
      warmup_label: 'WARM-UP',
      warmup_value: '10 min Z1',
      warmup_desc: 'Corsa leggera',
      main_label: 'BLOCCO PRINCIPALE · PYRAMID 6×400M',
      main_value: '6 × 400m',
      main_desc: '24-25 con recupero 200m Z1',
      cool_label: 'COOL-DOWN',
      cool_value: '10 min Z1',
      cool_desc: 'Defaticamento',
      metrics: {
        duration: 'Durata totale',
        load: 'Carga stimato',
        acuteLoad: 'Fatiga Aguda impatto',
        zone: 'Zona principale',
        sport: 'Sport',
        assignments: 'Assegnazioni',
      },
      action_duplicate: 'Duplica in modello',
      action_assign: 'Assegna ad atleta',
      action_siku: "SIKU · Ottimizza con l'AI",
      preview_note:
        "Questa è solo un'anteprima. La tua prima sessione reale verrà salvata quando la assegni a un atleta.",
      features: [
        {
          title: 'Regolazione per ACWR',
          body: 'Carico in base al tuo rapporto acuto:cronico',
        },
        { title: 'Blocchi con IA', body: 'SIKU propone serie e recuperi' },
        {
          title: 'Modelli riutilizzabili',
          body: 'Salva e duplica sessioni con un clic',
        },
      ],
    },
    invite: {
      title: 'Invita il tuo primo atleta',
      subtitle: 'Genera un link o un codice QR per iniziare',
      link_title: 'Link di invito',
      link_subtitle: 'Condividi con qualsiasi atleta',
      link_validity: 'Link valido 30 giorni · usi illimitati · {count} accettazioni',
      share_whatsapp: 'WhatsApp',
      share_email: 'Email',
      share_copy: 'Copia',
      copied: 'Copiato!',
      manage_link: 'Gestisci link',
      qr_title: 'Codice QR',
      qr_subtitle: "Scansiona dall'app dell'atleta",
      qr_download: 'Scarica QR',
      email_label: 'O invita direttamente via email',
      email_placeholder: 'email@atleta.com',
      email_send: 'Invia',
      email_sending: 'Invio…',
      email_sent: 'Invito inviato',
      email_invalid: "Inserisci un'email valida.",
      how_title: 'Come funziona',
      how_steps: [
        {
          title: 'Condividi il link o il QR',
          body: 'Via WhatsApp, email o QR',
        },
        {
          title: "L'atleta crea il suo account",
          body: 'Con il tuo link viene collegato',
        },
        {
          title: 'Appare nella tua dashboard',
          body: 'Pronto per assegnargli sessioni',
        },
      ],
      later_title: 'Invita più tardi',
      later_body:
        'Puoi aggiungere atleti dalla tua dashboard in qualsiasi momento. Questo passaggio è facoltativo.',
      later_remind: 'Ricorda tra 24h via email',
      skip_invite: 'Salta invito',
      finish: 'Completa onboarding',
    },
  },
  org_tipo: {
    step_label: 'Passaggio 1 di 6',
    title: 'Che tipo di organizzazione stai creando?',
    subtitle: 'Adattiamo la configurazione al tuo modello di business',
    cards: {
      club: {
        title: 'Club sportivo',
        subtitle: 'Club amatoriale o federato · Gestione soci',
        features: ['Multi-squadre per categoria', 'Categorie per età', 'Quote mensili automatiche'],
      },
      centro: {
        title: 'Centro sportivo',
        subtitle: 'Palestra, box o centro privato · Prenotazioni',
        features: [
          'Prenotazioni online dall’app',
          'Più strutture',
          'Abbonamenti di accesso flessibili',
        ],
      },
      academia: {
        title: 'Accademia formativa',
        subtitle: 'Scuola tecnica · Corsi e certificazioni',
        features: [
          'Piani formativi per livello',
          'Studenti per coorte',
          'Valutazioni e certificati',
        ],
      },
      federacion: {
        title: 'Federazione / Associazione',
        subtitle: 'Organismo regolatore · Club affiliati',
        features: ['Gerarchia di club', 'Competizioni e leghe', 'Classifiche federate'],
      },
    },
    back: 'Indietro',
    continue: 'Avanti',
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
      'In base agli sportivi della tua età con il tuo obiettivo, ti suggeriamo di iniziare con {sports}.',
    ai_suggestion_cta: 'Applica il suggerimento',
    make_primary: 'Rendi principale',
    make_primary_aria: 'Imposta {sport} come sport principale',
    catalog_loading: 'Caricamento del catalogo sport…',
    catalog_error: 'Non siamo riusciti a caricare il catalogo sport.',
    catalog_retry: 'Riprova',
    catalog_empty: 'Al momento non c’è nessuno sport disponibile nel catalogo.',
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
    health_title: 'La tua salute, totalmente nelle tue mani',
    health_assurances: [
      {
        title: 'Crittografia end-to-end',
        body: 'Solo tu e i fornitori da te autorizzati',
      },
      {
        title: 'Controllo totale',
        body: 'Visualizza, modifica o elimina quando vuoi',
      },
      {
        title: 'Mai condiviso',
        body: 'Niente pubblicità · mai venduto a terzi',
      },
    ],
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
    autosave_hint: 'Guardado automático · Encriptado',
    selected_counter: '{n} de {total} selecionados',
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
    brand_aria: 'TrainingView, ir para o início',
    pill: 'Performance',
    greeting_line_a: 'Bem-vindo',
    greeting_fallback: 'Atleta',
    hero_caption: 'Otimização de alto desempenho',
    panel_title: 'Vamos configurar o teu perfil',
    panel_subtitle:
      'Em 3 minutos terás o teu primeiro plano de treino personalizado com IA. Estes são os passos:',
    roadmap: [
      { title: 'Perfil básico', hint: 'Os teus dados físicos' },
      { title: 'Desportos', hint: 'O que praticas' },
      { title: 'Nível', hint: 'A tua experiência por desporto' },
      { title: 'Objetivos', hint: 'O que queres alcançar' },
      { title: 'Preferências', hint: 'Frequência, saúde e integrações' },
    ],
    cta_start: 'Começar a configuração',
    later_settings: 'Configurar mais tarde nas Definições',
  },
  branch_shell: {
    brand_aria: 'TrainingView, ir para o início',
    step_label: 'Passo {current} de {total}',
    skip_now: 'Ignorar por agora',
  },
  pro_welcome: {
    eyebrow: 'Boas-vindas · Coach',
    greeting: 'Olá',
    greeting_with_name: 'Olá, {greeting}',
    subtitle: 'Configura o teu negócio de coaching em 8 passos. Cerca de 10 minutos.',
    value_cards: [
      {
        title: 'Gere os teus atletas',
        body: '1-to-1 e grupos · planos e acompanhamento',
      },
      {
        title: 'SIKU AI desenha os teus planos',
        body: 'Templates + sugestões por atleta',
      },
      {
        title: 'Cobra com Stripe Connect',
        body: 'Pagamentos automáticos · comissão 5%',
      },
      {
        title: 'Analítica Train-Link',
        body: 'Carga Crónica/Readiness de todos os teus clientes',
      },
    ],
    cta_start: 'Começar a configuração',
    skip_explore: 'Ignorar e explorar primeiro',
    showcase_title: 'A tua configuração em 8 passos',
    roadmap: [
      'Dados profissionais',
      'Desportos e especialização',
      'Documentos KYC (verificação)',
      'Verificação automática',
      'Certificação verificada',
      'Serviços e preços',
      'Tour de uma sessão',
      'Convidar primeiro atleta',
    ],
    kyc_note: 'Cerca de 10 min · o KYC pode demorar 24-48h',
  },
  pro: {
    shell: {
      next: 'Seguinte',
      back: 'Anterior',
      saving: 'A guardar…',
      finish: 'Finalizar onboarding',
    },
    details: {
      eyebrow: 'Passo 2 · Perfil profissional',
      title: 'Conta-nos quem és',
      subtitle: 'É assim que aparecerás aos atletas. Vê o resultado ao vivo à direita.',
      avatar_title: 'Foto profissional',
      avatar_hint: 'JPG ou PNG · máx 5MB · 400×400 recomendado',
      avatar_upload: 'Carregar foto',
      field_name_label: 'Nome profissional',
      field_name_placeholder: 'O teu nome e apelidos',
      field_alias_label: 'Alias público',
      field_alias_placeholder: '@o_teu_alias',
      field_bio_label: 'Biografia',
      field_bio_placeholder: 'Conta-lhes a tua experiência, especialidade e filosofia de treino…',
      field_languages_label: 'Idiomas que falas',
      field_languages_add: '+ Adicionar',
      field_experience_label: 'Anos de experiência',
      field_experience_placeholder: 'p. ex. 12',
      field_location_label: 'Localização base',
      field_location_placeholder: 'Cidade, país',
      field_modality_label: 'Modalidade de trabalho',
      modality_options: {
        remote: 'Remoto',
        hybrid: 'Híbrido',
        in_person: 'Presencial',
      },
      preview_eyebrow: 'Pré-visualização · o teu perfil público',
      preview_pending_badge: 'Verificação pendente',
      preview_cta: 'Reservar sessão',
      preview_stat_experience: 'Experiência',
      preview_stat_location: 'Localização',
      preview_stat_languages: 'Idiomas',
      preview_search_hint: 'Aparecerás em pesquisas de {sport} · {location}',
      error_required: 'Precisamos pelo menos do teu nome profissional e alias público.',
    },
    expertise: {
      title: 'Os teus desportos e especialização',
      subtitle: 'Escolhe até 3 desportos e marca a tua especialização principal',
      primary_badge: 'PRINCIPAL',
      multi_sport: 'Multidesporto',
      select_at_least_one: 'Seleciona pelo menos um desporto para continuar.',
      certs_title: 'Certificações',
      certs_optional: '(opcional)',
      certs_kyc_note: 'Após a validação KYC aparecerão como verificadas',
      certs_add: 'Adicionar certificação',
      certs_placeholder: 'Nome da certificação',
      footer_summary: '{count} de 3 desportos · {primary} principal',
    },
    verify_identity: {
      title: 'Verificação de identidade',
      subtitle:
        'Carrega os documentos necessários para obter a tua certificação KYC (processo Stripe Identity · 24-48h)',
      privacy_title: 'Os teus documentos estão cifrados e só são usados para verificação',
      privacy_body:
        'RGPD + Stripe · não aparecem no teu perfil público · são eliminados 30 dias após a verificação',
      doc_identity_label: 'BI / Passaporte',
      doc_activity_label: 'Comprovativo de atividade',
      drop_hint: 'Arrasta aqui ou seleciona um ficheiro',
      select_file: 'Selecionar',
      replace: 'Substituir',
      uploaded: 'carregado',
      requirements: [
        'Formatos JPG, PNG ou PDF',
        'Máx. 10 MB por ficheiro',
        'Documento válido (não expirado)',
        'Legível e sem cortes',
      ],
      legal_note:
        'A Stripe atua como processador KYC ao abrigo do nosso contrato DPA · Conformidade RGPD Art.9, PSD2 SCA · Dúvidas: kyc@trainingview.es',
      trust: [
        { title: 'Pagamentos seguros', body: 'Recebe via Stripe sem riscos' },
        { title: 'Conformidade legal', body: 'RGPD Art.9 e PSD2 SCA' },
        {
          title: 'Selo verificado',
          body: 'O teu perfil mostra Coach verificado',
        },
      ],
      submit: 'Enviar para verificação',
      error_required: 'Carrega pelo menos um documento para continuar.',
    },
    verify_processing: {
      title: 'O teu KYC está em processo',
      subtitle: 'A Stripe Identity está a rever os teus documentos.',
      timeline: [
        { title: 'Documentos recebidos', body: 'Há 2 minutos' },
        {
          title: 'Análise de documentos',
          body: 'Leitura OCR + verificação facial',
        },
        {
          title: 'Verificação manual (se necessária)',
          body: 'Em revisão pela equipa Stripe',
        },
        { title: 'Resultado final', body: 'Receberás um email' },
      ],
      meanwhile_title: 'Enquanto esperas, podes:',
      meanwhile: [
        'Configurar os teus serviços e preços',
        'Explorar o teu painel de coach',
        'Convidar os teus primeiros atletas',
      ],
      eta: 'Tempo estimado: 24-48 horas',
      hint: 'Podes continuar a configurar a tua conta enquanto aguardamos a verificação.',
      cta: 'Continuar a configurar',
    },
    verified: {
      title: 'Estás verificado!',
      subtitle: 'Agora apareces como Coach certificado na TrainingView',
      seal_badge: 'COACH VERIFICADO',
      certificate_valid: 'Verificado a {verified} · Válido até {valid}',
      certificate_id: 'Certificate ID · {id}',
      benefits_title: 'Agora podes:',
      benefits: [
        'Receber com Stripe Connect',
        'Aparecer em pesquisas destacadas',
        'Usar o selo oficial no teu perfil',
      ],
      cta: 'Continuar',
    },
    services: {
      title: 'Os teus serviços e preços',
      subtitle: 'Define o que ofereces e a que preço · Stripe Connect + comissão 5%',
      stripe_connected_title: 'Stripe Connect ativado',
      stripe_connected_body: 'acct_1Nxxx · payouts automáticos semanais · comissão TV 5%',
      stripe_manage: 'Gerir',
      services_eyebrow: 'OS TEUS SERVIÇOS',
      service_active: 'Ativo',
      add_service: 'Adicionar serviço',
      payout_eyebrow: 'Exemplo · plano mensal',
      payout_client_pays: 'Paga o cliente',
      payout_stripe_fee: 'Stripe (1,5% + 0,25€)',
      payout_tv_fee: 'Comissão TV (5%)',
      payout_net_title: 'Tu recebes (líquido)',
      payout_net_pct: '93,3% do preço',
    },
    session_tour: {
      title: 'É assim que desenhas uma sessão',
      subtitle: 'Pré-visualização interativa do editor SIKU AI',
      session_name: 'Sessão · Intervalos Pyramid 6×400m',
      saved_badge: 'Guardado',
      assign_btn: 'Atribuir',
      warmup_label: 'WARM-UP',
      warmup_value: '10 min Z1',
      warmup_desc: 'Corrida suave',
      main_label: 'BLOCO PRINCIPAL · PYRAMID 6×400M',
      main_value: '6 × 400m',
      main_desc: '24-25 com recuperação 200m Z1',
      cool_label: 'COOL-DOWN',
      cool_value: '10 min Z1',
      cool_desc: 'Retorno à calma',
      metrics: {
        duration: 'Duração total',
        load: 'Carga estimado',
        acuteLoad: 'Fatiga Aguda impacto',
        zone: 'Zona principal',
        sport: 'Desporto',
        assignments: 'Atribuições',
      },
      action_duplicate: 'Duplicar para modelo',
      action_assign: 'Atribuir a atleta',
      action_siku: 'SIKU · Otimizar com AI',
      preview_note:
        'Isto é apenas uma pré-visualização. A tua primeira sessão real será guardada quando a atribuíres a um atleta.',
      features: [
        {
          title: 'Ajuste por ACWR',
          body: 'Carga segundo o teu rácio agudo:crónico',
        },
        { title: 'Blocos com IA', body: 'O SIKU propõe séries e recuperações' },
        {
          title: 'Modelos reutilizáveis',
          body: 'Guarda e duplica sessões num clique',
        },
      ],
    },
    invite: {
      title: 'Convida o teu primeiro atleta',
      subtitle: 'Gera um link ou código QR para começar',
      link_title: 'Link de convite',
      link_subtitle: 'Partilha com qualquer atleta',
      link_validity: 'Link válido 30 dias · sem limite de usos · {count} aceitações',
      share_whatsapp: 'WhatsApp',
      share_email: 'Email',
      share_copy: 'Copiar',
      copied: 'Copiado!',
      manage_link: 'Gerir link',
      qr_title: 'Código QR',
      qr_subtitle: 'Digitaliza a partir da app do atleta',
      qr_download: 'Descarregar QR',
      email_label: 'Ou convida por email diretamente',
      email_placeholder: 'email@atleta.com',
      email_send: 'Enviar',
      email_sending: 'A enviar…',
      email_sent: 'Convite enviado',
      email_invalid: 'Introduz um email válido.',
      how_title: 'Como funciona',
      how_steps: [
        { title: 'Partilha o link ou QR', body: 'Por WhatsApp, email ou QR' },
        {
          title: 'O atleta cria a sua conta',
          body: 'Com o teu link fica vinculado',
        },
        {
          title: 'Aparece no teu painel',
          body: 'Pronto para lhe atribuir sessões',
        },
      ],
      later_title: 'Convidar depois',
      later_body:
        'Podes adicionar atletas a partir do teu painel a qualquer momento. Este passo é opcional.',
      later_remind: 'Lembrar em 24h por email',
      skip_invite: 'Saltar convite',
      finish: 'Finalizar onboarding',
    },
  },
  org_tipo: {
    step_label: 'Passo 1 de 6',
    title: 'Que tipo de organização estás a criar?',
    subtitle: 'Adaptamos a configuração ao teu modelo de negócio',
    cards: {
      club: {
        title: 'Clube desportivo',
        subtitle: 'Clube amador ou federado · Gestão de sócios',
        features: [
          'Multi-equipas por categoria',
          'Categorias por idade',
          'Quotas mensais automáticas',
        ],
      },
      centro: {
        title: 'Centro desportivo',
        subtitle: 'Ginásio, box ou centro privado · Reservas',
        features: [
          'Reservas online a partir da app',
          'Várias instalações',
          'Passes de acesso flexíveis',
        ],
      },
      academia: {
        title: 'Academia formativa',
        subtitle: 'Escola técnica · Cursos e certificações',
        features: ['Planos formativos por nível', 'Alunos por cohort', 'Avaliações e certificados'],
      },
      federacion: {
        title: 'Federação / Associação',
        subtitle: 'Organismo regulador · Clubes afiliados',
        features: ['Hierarquia de clubes', 'Competições e ligas', 'Rankings federados'],
      },
    },
    back: 'Anterior',
    continue: 'Seguinte',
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
      'Com base em desportistas da tua idade e objetivo, sugerimos começar com {sports}.',
    ai_suggestion_cta: 'Aplicar sugestão',
    make_primary: 'Tornar principal',
    make_primary_aria: 'Definir {sport} como desporto principal',
    catalog_loading: 'A carregar o catálogo de desportos…',
    catalog_error: 'Não foi possível carregar o catálogo de desportos.',
    catalog_retry: 'Tentar novamente',
    catalog_empty: 'De momento não há desportos disponíveis no catálogo.',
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
    health_title: 'A tua saúde, totalmente nas tuas mãos',
    health_assurances: [
      {
        title: 'Cifrado ponta a ponta',
        body: 'Só tu e os fornecedores que autorizes',
      },
      {
        title: 'Controlo total',
        body: 'Vê, edita ou apaga a qualquer momento',
      },
      {
        title: 'Nunca partilhado',
        body: 'Sem publicidade · nunca vendido a terceiros',
      },
    ],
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
