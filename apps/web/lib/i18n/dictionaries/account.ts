// i18n diccionario ACCOUNT — keys consumidas por las pantallas de Ajustes de cuenta
// (R047 perfil · R048 privacidad · R049 notificaciones · R050 integraciones ·
// R051 suscripción · R052 preferencias · R021 perfil público · R24.C02 seguridad).
//
// Copy de usuario verbatim de las views `features/account/components/*-view.tsx`.
// Mantener orden y estructura idénticos entre locales para que el typecheck detecte gaps.
//
// ⚠️ Solo `es` lleva traducción real. Los otros 6 locales son copia exacta de `es`
// (fallback honesto): el pipeline TV-559 rellenará las traducciones reales más tarde.
// `i18n:audit` reportará esto como deuda de fallback — es esperado y aceptable.

import type { Locale } from '../locales';

export type AccountDict = {
  profile: {
    section_title: string;
    section_description: string;
    loading: string;
    load_error_title: string;
    load_error_body: string;
    saved: string;
    discard: string;
    save: string;
    save_error_title: string;
    incomplete_title: string;
    incomplete_body: string;
    card_identity_title: string;
    field_first_name: string;
    field_last_name: string;
    field_birthdate: string;
    field_phone: string;
    card_public_title: string;
    card_public_description: string;
    field_handle: string;
    field_locale: string;
    field_bio: string;
    field_city: string;
    field_country: string;
    unsupported_field_note: string;
    card_account_title: string;
    field_email: string;
    field_email_hint: string;
    field_username: string;
    field_username_hint: string;
    card_localization_title: string;
    card_localization_description: string;
    field_timezone: string;
    locale_es: string;
    locale_en: string;
    locale_pt: string;
    locale_fr: string;
    country_none: string;
    country_es: string;
    country_pt: string;
    country_fr: string;
    country_it: string;
    country_de: string;
    country_gb: string;
    country_us: string;
    country_ch: string;
  };
  privacy: {
    section_title: string;
    section_description: string;
    save: string;
    loading: string;
    load_error: string;
    field_profile_visibility: string;
    field_activity_visibility: string;
    field_dm_from: string;
    visibility_public: string;
    visibility_followers: string;
    visibility_private: string;
    dm_everyone: string;
    dm_followers: string;
    dm_none: string;
    toggle_searchable_label: string;
    toggle_searchable_desc: string;
    toggle_show_name_label: string;
    toggle_show_name_desc: string;
    toggle_coach_requests_label: string;
    toggle_coach_requests_desc: string;
    export_title: string;
    export_pending: string;
    export_ready: string;
    export_idle: string;
    export_in_progress: string;
    export_cta: string;
    danger_title: string;
    danger_description: string;
    delete_password_placeholder: string;
    delete_password_label: string;
    delete_confirmation_placeholder: string;
    delete_confirmation_label: string;
    delete_cta: string;
  };
  notifications: {
    section_title: string;
    section_description: string;
    save: string;
    loading: string;
    load_error: string;
    column_category: string;
    channel_push: string;
    channel_email: string;
    channel_sms: string;
    category_workout_reminders: string;
    category_social_interactions: string;
    category_coach_messages: string;
    category_marketing: string;
    category_security_alerts: string;
    category_product_updates: string;
  };
  integrations: {
    section_title: string;
    section_description: string;
    loading: string;
    load_error: string;
    empty: string;
    status_connected: string;
    status_disconnected: string;
    last_sync_prefix: string;
    connected_no_sync: string;
    not_connected_hint: string;
    /**
     * Por qué una integración no se puede conectar todavía.
     *
     * Estaba escrito a pelo en el JSX —«No disponible temporalmente»—, que es justo lo
     * que el guard `view-authoring` existe para impedir: una cadena en la vista no se
     * traduce y no se encuentra cuando hay que cambiarla.
     */
    unavailable_hint: string;
    disconnect: string;
    connect: string;
    provider_garmin: string;
    provider_strava: string;
    provider_apple_health: string;
    provider_google_fit: string;
    provider_polar: string;
    provider_wahoo: string;
  };
  subscription: {
    section_title: string;
    section_description: string;
    manage: string;
    loading: string;
    load_error: string;
    renewal_prefix: string;
    card_default: string;
    cancel_notice: string;
    invoices_title: string;
    invoices_empty: string;
    invoice_col_number: string;
    invoice_col_date: string;
    invoice_col_amount: string;
    invoice_col_status: string;
    plan_free: string;
    plan_athlete_basic: string;
    plan_athlete_premium: string;
    plan_coach_basic: string;
    plan_coach_pro: string;
    plan_coach_elite: string;
    plan_health_pro: string;
    plan_club_basic: string;
    plan_club_premium: string;
    plan_club_elite: string;
    plan_center_basic: string;
    plan_center_premium: string;
    status_active: string;
    status_trialing: string;
    status_past_due: string;
    status_canceled: string;
    status_paused: string;
    invoice_status_paid: string;
    invoice_status_pending: string;
    invoice_status_failed: string;
    invoice_status_refunded: string;
  };
  preferences: {
    section_title: string;
    section_description: string;
    save: string;
    loading: string;
    load_error: string;
    field_theme: string;
    field_locale: string;
    field_units_distance: string;
    field_units_weight: string;
    field_units_temperature: string;
    field_week_start: string;
    field_date_format: string;
    field_timezone: string;
    accessibility_title: string;
    reduce_motion: string;
    high_contrast: string;
    field_simplified_vocabulary: string;
    simplified_vocabulary_desc: string;
    theme_tv_default: string;
    theme_executive: string;
    theme_mountain: string;
    theme_studio: string;
    theme_midnight: string;
    theme_paper: string;
    theme_sport: string;
    theme_wellness: string;
    locale_es: string;
    locale_en: string;
    locale_ca: string;
    units_metric: string;
    units_imperial: string;
    units_kg: string;
    units_lbs: string;
    units_celsius: string;
    units_fahrenheit: string;
    week_monday: string;
    week_sunday: string;
    date_format_dmy: string;
    date_format_mdy: string;
    date_format_ymd: string;
    timezone_madrid: string;
    timezone_london: string;
    timezone_new_york: string;
    timezone_los_angeles: string;
  };
  public_profile: {
    load_error: string;
    following: string;
    follow: string;
    stat_followers: string;
    stat_following: string;
    stat_workouts: string;
    badges_title: string;

    /** Perfil público — Figma S4 (`19146:7559`). */
    tab_posts: string;
    tab_badges: string;
    posts_title: string;
    posts_empty: string;
    posts_more: string;
    posts_error: string;
    badges_more: string;
    privacy_title: string;
    /** Qué ve quien mira, según la visibilidad del perfil. */
    visibility_public: string;
    visibility_followers: string;
    visibility_private: string;
    highlight_personal_record: string;
    highlight_new_sport: string;
    highlight_group: string;
    joined: string;
  };
  security: {
    card_title: string;
    card_description: string;
    success_title: string;
    success_revoked_prefix: string;
    success_revoked_one: string;
    success_revoked_many: string;
    success_revoked_suffix: string;
    success_only_session: string;
    field_current_password: string;
    field_new_password: string;
    field_new_password_hint: string;
    field_new_password_confirm: string;
    discard: string;
    submit: string;
  };
};

const es: AccountDict = {
  profile: {
    section_title: 'Perfil',
    section_description: 'Cómo te ven los demás en TrainingView. Datos básicos de tu cuenta.',
    loading: 'Cargando perfil...',
    load_error_title: 'No hemos podido cargar tu perfil',
    load_error_body: 'Recarga la página para volver a intentarlo.',
    saved: 'Guardado',
    discard: 'Descartar',
    save: 'Guardar cambios',
    save_error_title: 'Error',
    incomplete_title: 'Completa tu perfil',
    incomplete_body:
      'Mientras falten estos datos aparecerás por tu email en la app y no podremos guardar el perfil. Te falta:',
    card_identity_title: 'Foto e identidad',
    field_first_name: 'Nombre',
    field_last_name: 'Apellidos',
    field_birthdate: 'Fecha de nacimiento',
    field_phone: 'Teléfono',
    card_public_title: 'Perfil público',
    card_public_description:
      'Estos campos forman parte del prototipo y todavía no se persisten en backend.',
    field_handle: 'Handle público',
    field_locale: 'Idioma',
    field_bio: 'Bio',
    field_city: 'Ciudad',
    field_country: 'País',
    unsupported_field_note: 'Pendiente de integración con backend',
    card_account_title: 'Cuenta',
    field_email: 'Email de acceso',
    field_email_hint: 'No se puede modificar desde aquí.',
    field_username: 'Nombre de usuario',
    field_username_hint: 'Identificador de acceso. No editable.',
    card_localization_title: 'Localización',
    card_localization_description: 'Ajuste de hora local para el entrenamiento y la app.',
    field_timezone: 'Zona horaria',
    locale_es: 'Español',
    locale_en: 'English',
    locale_pt: 'Português',
    locale_fr: 'Français',
    country_none: 'Sin especificar',
    country_es: 'España',
    country_pt: 'Portugal',
    country_fr: 'Francia',
    country_it: 'Italia',
    country_de: 'Alemania',
    country_gb: 'Reino Unido',
    country_us: 'Estados Unidos',
    country_ch: 'Suiza',
  },
  privacy: {
    section_title: 'Privacidad',
    section_description:
      'Controla quién ve tu perfil y tu actividad, exporta tus datos o elimina tu cuenta.',
    save: 'Guardar',
    loading: 'Cargando privacidad',
    load_error: 'No se pudieron cargar tus ajustes de privacidad. Reintenta en unos segundos.',
    field_profile_visibility: 'Visibilidad del perfil',
    field_activity_visibility: 'Visibilidad de la actividad',
    field_dm_from: 'Mensajes directos de',
    visibility_public: 'Público',
    visibility_followers: 'Solo seguidores',
    visibility_private: 'Privado',
    dm_everyone: 'Cualquiera',
    dm_followers: 'Solo seguidores',
    dm_none: 'Nadie',
    toggle_searchable_label: 'Buscable por email',
    toggle_searchable_desc: 'Permite que otros usuarios te encuentren con tu dirección de correo.',
    toggle_show_name_label: 'Mostrar nombre real',
    toggle_show_name_desc: 'Muestra tu nombre real en tu perfil público además del handle.',
    toggle_coach_requests_label: 'Permitir solicitudes de entrenador',
    toggle_coach_requests_desc:
      'Los entrenadores pueden enviarte solicitudes para gestionar tu plan.',
    export_title: 'Exportar mis datos',
    export_pending: 'Estamos preparando tu exportación. Te avisaremos cuando esté lista.',
    export_ready: 'Tu exportación está lista para descargar.',
    export_idle: 'Genera un archivo con todos tus datos (RGPD Art. 20).',
    export_in_progress: 'En proceso…',
    export_cta: 'Exportar datos',
    danger_title: 'Eliminar cuenta',
    danger_description:
      'Esta acción es permanente. Para confirmar, escribe ELIMINAR e introduce tu contraseña actual.',
    delete_password_placeholder: 'Contraseña actual',
    delete_password_label: 'Contraseña actual',
    delete_confirmation_placeholder: 'Escribe ELIMINAR',
    delete_confirmation_label: 'Confirmación de eliminación',
    delete_cta: 'Eliminar mi cuenta',
  },
  notifications: {
    section_title: 'Notificaciones',
    section_description: 'Elige cómo quieres que te avisemos en cada canal: push, email y SMS.',
    save: 'Guardar',
    loading: 'Cargando notificaciones',
    load_error:
      'No se pudieron cargar tus preferencias de notificación. Reintenta en unos segundos.',
    column_category: 'Categoría',
    channel_push: 'Push',
    channel_email: 'Email',
    channel_sms: 'SMS',
    category_workout_reminders: 'Recordatorios de entrenamiento',
    category_social_interactions: 'Interacciones sociales',
    category_coach_messages: 'Mensajes del entrenador',
    category_marketing: 'Marketing y novedades',
    category_security_alerts: 'Alertas de seguridad',
    category_product_updates: 'Novedades de producto',
  },
  integrations: {
    section_title: 'Integraciones',
    section_description:
      'Conecta tus plataformas para sincronizar actividades y métricas automáticamente.',
    loading: 'Cargando integraciones',
    load_error: 'No se pudieron cargar las integraciones. Reintenta en unos segundos.',
    empty: 'No hay integraciones disponibles.',
    status_connected: 'Conectado',
    status_disconnected: 'Sin conectar',
    last_sync_prefix: 'Última sincronización:',
    connected_no_sync: 'Conectado',
    not_connected_hint: 'Vincula tu cuenta para sincronizar.',
    // Se dice que es TrainingView quien todavía no la soporta, y no «no disponible» a
    // secas: lo segundo se lee como que el problema está en la otra plataforma o en la
    // cuenta de quien mira, y no es el caso — el backend sólo reconoce Garmin y Strava.
    unavailable_hint: 'Todavía no la soportamos. Estamos en ello.',
    disconnect: 'Desconectar',
    connect: 'Conectar',
    provider_garmin: 'Garmin Connect',
    provider_strava: 'Strava',
    provider_apple_health: 'Apple Health',
    provider_google_fit: 'Google Fit',
    provider_polar: 'Polar Flow',
    provider_wahoo: 'Wahoo',
  },
  subscription: {
    section_title: 'Suscripción',
    section_description: 'Tu plan actual, método de pago y el historial de facturas.',
    manage: 'Gestionar',
    loading: 'Cargando suscripción',
    load_error: 'No se pudo cargar tu suscripción. Reintenta en unos segundos.',
    renewal_prefix: 'renovación',
    card_default: 'Tarjeta',
    cancel_notice: 'Tu suscripción se cancelará al final del periodo actual.',
    invoices_title: 'Facturas',
    invoices_empty: 'Todavía no tienes facturas.',
    invoice_col_number: 'Número',
    invoice_col_date: 'Fecha',
    invoice_col_amount: 'Importe',
    invoice_col_status: 'Estado',
    plan_free: 'Gratis',
    plan_athlete_basic: 'Atleta Basic',
    plan_athlete_premium: 'Atleta Premium',
    plan_coach_basic: 'Coach Basic',
    plan_coach_pro: 'Coach Pro',
    plan_coach_elite: 'Coach Elite',
    plan_health_pro: 'Health Pro',
    plan_club_basic: 'Club Basic',
    plan_club_premium: 'Club Premium',
    plan_club_elite: 'Club Elite',
    plan_center_basic: 'Center Basic',
    plan_center_premium: 'Center Premium',
    status_active: 'Activa',
    status_trialing: 'Prueba',
    status_past_due: 'Pago pendiente',
    status_canceled: 'Cancelada',
    status_paused: 'Pausada',
    invoice_status_paid: 'Pagada',
    invoice_status_pending: 'Pendiente',
    invoice_status_failed: 'Fallida',
    invoice_status_refunded: 'Reembolsada',
  },
  preferences: {
    section_title: 'Preferencias',
    section_description: 'Idioma, tema, unidades y accesibilidad de tu cuenta.',
    save: 'Guardar',
    loading: 'Cargando preferencias',
    load_error: 'No se pudieron cargar tus preferencias. Reintenta en unos segundos.',
    field_theme: 'Tema',
    field_locale: 'Idioma',
    field_units_distance: 'Unidades de distancia',
    field_units_weight: 'Unidades de peso',
    field_units_temperature: 'Temperatura',
    field_week_start: 'Inicio de semana',
    field_date_format: 'Formato de fecha',
    field_timezone: 'Zona horaria',
    accessibility_title: 'Accesibilidad',
    reduce_motion: 'Reducir animaciones',
    high_contrast: 'Alto contraste',
    field_simplified_vocabulary: 'Vocabulario Simplificado (Modo Atleta)',
    simplified_vocabulary_desc: 'Ocultar jerga técnica (macrociclo, mesociclo, microciclo)',
    theme_tv_default: 'TrainingView (por defecto)',
    theme_executive: 'Executive',
    theme_mountain: 'Mountain',
    theme_studio: 'Studio',
    theme_midnight: 'Midnight',
    theme_paper: 'Paper',
    theme_sport: 'Sport',
    theme_wellness: 'Wellness',
    locale_es: 'Español',
    locale_en: 'English',
    locale_ca: 'Català',
    units_metric: 'Métrico (km)',
    units_imperial: 'Imperial (mi)',
    units_kg: 'Kilogramos (kg)',
    units_lbs: 'Libras (lbs)',
    units_celsius: 'Celsius (°C)',
    units_fahrenheit: 'Fahrenheit (°F)',
    week_monday: 'Lunes',
    week_sunday: 'Domingo',
    date_format_dmy: 'DD/MM/YYYY',
    date_format_mdy: 'MM/DD/YYYY',
    date_format_ymd: 'YYYY-MM-DD',
    timezone_madrid: 'Europe/Madrid',
    timezone_london: 'Europe/London',
    timezone_new_york: 'America/New_York',
    timezone_los_angeles: 'America/Los_Angeles',
  },
  public_profile: {
    load_error: 'No se pudo cargar este perfil.',
    following: 'Siguiendo',
    follow: 'Seguir',
    tab_posts: 'Publicaciones',
    tab_badges: 'Insignias',
    posts_title: 'Últimas salidas',
    posts_empty: 'Todavía no ha publicado nada.',
    posts_more: 'Ver más publicaciones',
    posts_error: 'No se han podido cargar sus publicaciones.',
    badges_more: 'Ver {n}',
    privacy_title: 'Qué se ve de este perfil',
    // EL S4 escribe «Solo ves lo que Laura comparte con sus seguidores». Aquí depende de
    // `visibility`, que SÍ es un campo real del contrato: decirlo siempre igual sería
    // afirmar una restricción que en un perfil público no existe.
    visibility_public: 'Este perfil es público: se ve todo lo que publica.',
    visibility_followers: 'Solo ves lo que comparte con quien le sigue.',
    visibility_private: 'Este perfil es privado: casi nada es visible desde fuera.',
    highlight_personal_record: 'Récord',
    highlight_new_sport: 'Nuevo deporte',
    highlight_group: 'Grupal',
    joined: 'En TrainingView desde {date}',
    stat_followers: 'Seguidores',
    stat_following: 'Siguiendo',
    stat_workouts: 'Entrenos',
    badges_title: 'Logros',
  },
  security: {
    card_title: 'Cambiar contraseña',
    card_description:
      'Tu nueva contraseña cerrará el resto de sesiones activas para mantener la cuenta segura.',
    success_title: 'Contraseña actualizada',
    success_revoked_prefix: 'Hemos cerrado',
    success_revoked_one: 'otra sesión activa',
    success_revoked_many: 'otras sesiones activas',
    success_revoked_suffix: 'en otros dispositivos.',
    success_only_session: 'Esta era la única sesión activa.',
    field_current_password: 'Contraseña actual',
    field_new_password: 'Nueva contraseña',
    field_new_password_hint:
      'Mínimo 8 caracteres. Recomendado: mezcla de mayúsculas, minúsculas, números y símbolos.',
    field_new_password_confirm: 'Repite la nueva contraseña',
    discard: 'Descartar',
    submit: 'Actualizar contraseña',
  },
};

// Fallback honesto: los 6 locales restantes apuntan a `es` (alias) hasta que el
// pipeline TV-559 inyecte las traducciones reales. No se inventan ni se traducen
// a máquina (decisión de Carles). `i18n:audit` los reporta como fallback pendiente.
export const ACCOUNT_DICTIONARIES: Record<Locale, AccountDict> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};
