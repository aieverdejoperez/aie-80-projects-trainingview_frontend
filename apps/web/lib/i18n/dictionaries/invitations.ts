// i18n diccionario INVITACIONES — la bandeja de invitaciones recibidas (`inbox`), la
// tarjeta que las dos pantallas comparten (`card`) y la landing del enlace de correo
// (`landing`).
//
// Estructura calcada de `planning.ts`: tipo + objeto `es` + `Record<Locale, …>` con los
// demás locales apuntando a `es`. Mantener el orden y la forma idénticos entre locales para
// que el typecheck detecte huecos.
//
// NOTA: los locales en/ca/fr/de/it/pt son por ahora COPIA del español (fallback hasta la
// traducción real, TV-559). No se inventan traducciones.
//
// CRITERIO DE COPY DE ESTA PANTALLA: nada de etiquetas sueltas. Cada bloque escribe la
// CONSECUENCIA de lo que enseña —«te verá el plan, las actividades y la salud»— porque
// aceptar una invitación es un acto de consentimiento y un consentimiento que no dice a qué
// se consiente es un botón.

import type { Locale } from '../locales';

type ProfessionalKindKey =
  | 'head_coach'
  | 'assistant_coach'
  | 'strength_coach'
  | 'physio'
  | 'nutritionist'
  | 'psychologist'
  | 'physician'
  | 'other';

export type InvitationsDict = {
  inbox: {
    eyebrow: string;
    title: string;
    /** Qué es esta bandeja y por qué NO vive dentro de una temporada. */
    subtitle: string;
    summary_one: string;
    summary_other: string;
    error: string;
    retry: string;
    empty_title: string;
    empty_hint: string;
    /** El fallo se dice EN la tarjeta que falló, no en un banner que obliga a adivinar. */
    decide_error: string;
  };
  card: {
    /** Qué te está pidiendo cada tipo de invitación, en una frase. */
    kind_coach_invitation: string;
    kind_athlete_invitation: string;
    kind_team_invitation: string;
    kind_group_invitation: string;
    /** A QUÉ te invitan, y qué significa. */
    target_label: string;
    target_all: string;
    target_all_hint_in: string;
    target_all_hint_out: string;
    target_season_hint_in: string;
    target_season_hint_out: string;
    target_group_hint_in: string;
    target_group_hint_out: string;
    /** QUÉ te dan / QUÉ le das. Los dos títulos, nunca uno solo. */
    scopes_in: string;
    scopes_out: string;
    scopes_none_in: string;
    scopes_none_out: string;
    scope_plan: string;
    scope_activities: string;
    scope_metrics: string;
    scope_health: string;
    /** La salud es categoría especial (RGPD art. 9): se marca, no se enumera y ya. */
    scope_health_warning: string;
    role_label: string;
    role_none: string;
    role_options: Record<ProfessionalKindKey, string>;
    sent_on: string;
    expires_in: string;
    expires_today: string;
    expires_never: string;
    expired: string;
    accept: string;
    reject: string;
  };
  landing: {
    eyebrow: string;
    loading: string;
    /** Cabecera con el nombre de quien invita interpolado (`{name}`). */
    title: string;
    intro: string;
    not_found_title: string;
    not_found_hint: string;
    expired_title: string;
    expired_hint: string;
    error_title: string;
    error_hint: string;
    retry: string;
    /** Con sesión: se acepta y punto. */
    accept: string;
    /** Sin sesión: primero cuenta. El orden importa y se dice. */
    register_and_accept: string;
    have_account: string;
    no_session_hint: string;
    accepted_title: string;
    accepted_hint: string;
    continue: string;
    /** Qué pasa si no haces nada. Una landing sin salida es una trampa. */
    decline_hint: string;
  };
};

const es: InvitationsDict = {
  inbox: {
    eyebrow: 'Invitaciones',
    title: 'Lo que te han mandado',
    subtitle:
      'Todo lo que alguien te ha enviado, venga de donde venga. Vive fuera de las temporadas porque una invitación llega antes de que exista ninguna temporada compartida.',
    summary_one: '{count} invitación esperando tu decisión',
    summary_other: '{count} invitaciones esperando tu decisión',
    error: 'No se pudieron cargar tus invitaciones. Reintenta en unos segundos.',
    retry: 'Reintentar',
    empty_title: 'No tienes invitaciones pendientes',
    empty_hint:
      'Cuando alguien te invite a entrenarle, a su equipo o a un grupo, aparecerá aquí antes de que se conceda ningún acceso.',
    decide_error: 'No se pudo guardar tu decisión. Vuelve a intentarlo.',
  },
  card: {
    kind_coach_invitation: 'quiere que le entrenes',
    kind_athlete_invitation: 'te invita a su lista de atletas',
    kind_team_invitation: 'te invita a su equipo técnico',
    kind_group_invitation: 'te invita a su grupo',
    target_label: 'Alcance',
    target_all: 'Todo el entrenamiento',
    target_all_hint_in: 'Verás todas sus temporadas, las de ahora y las que vengan.',
    target_all_hint_out: 'Te verá en todas tus temporadas, las de ahora y las que vengan.',
    target_season_hint_in: 'Sólo esta temporada. Fuera de ella no verás nada.',
    target_season_hint_out: 'Sólo esta temporada. Fuera de ella no verá nada.',
    target_group_hint_in: 'Sólo lo que se comparte dentro del grupo.',
    target_group_hint_out: 'Sólo lo que se comparte dentro del grupo.',
    scopes_in: 'Lo que verás',
    scopes_out: 'Lo que verá de ti',
    scopes_none_in: 'No te dan acceso a ningún dato.',
    scopes_none_out: 'No verá ninguno de tus datos.',
    scope_plan: 'Plan',
    scope_activities: 'Actividades',
    scope_metrics: 'Métricas',
    scope_health: 'Salud',
    scope_health_warning: 'Salud incluye peso, sueño, fatiga y lesiones.',
    role_label: 'Como',
    role_none: 'Sin papel declarado',
    role_options: {
      head_coach: 'Entrenador principal',
      assistant_coach: 'Entrenador asistente',
      strength_coach: 'Preparador de fuerza',
      physio: 'Fisioterapeuta',
      nutritionist: 'Nutricionista',
      psychologist: 'Psicólogo/a',
      physician: 'Médico/a',
      other: 'Otro',
    },
    sent_on: 'Enviada {when}',
    expires_in: 'Caduca en {days} d',
    expires_today: 'Caduca hoy',
    expires_never: 'Sin fecha de caducidad',
    expired: 'Caducada',
    accept: 'Aceptar',
    reject: 'Rechazar',
  },
  landing: {
    eyebrow: 'Invitación',
    loading: 'Buscando la invitación…',
    title: '{name} te ha invitado',
    intro: 'Esto es lo que se te concede, y lo que concedes tú. Léelo antes de aceptar.',
    not_found_title: 'Esta invitación ya no existe',
    not_found_hint:
      'El enlace se ha usado, se ha cancelado o nunca fue válido. Pide a quien te invitó que te mande otro.',
    expired_title: 'La invitación ha caducado',
    expired_hint: 'Sigue siendo válida la persona, no la fecha. Pídele que te la reenvíe.',
    error_title: 'No se pudo abrir la invitación',
    error_hint: 'Puede ser un problema momentáneo de conexión.',
    retry: 'Reintentar',
    accept: 'Aceptar la invitación',
    register_and_accept: 'Crear cuenta y aceptar',
    have_account: 'Ya tengo cuenta',
    no_session_hint:
      'Primero creas la cuenta y después se aplica esta invitación. No se concede ningún acceso hasta que la aceptes.',
    accepted_title: 'Invitación aceptada',
    accepted_hint: 'Ya está creado el vínculo y con él los permisos que acabas de ver.',
    continue: 'Continuar',
    decline_hint: 'Si no haces nada, la invitación caduca sola y no se concede ningún acceso.',
  },
};

// Fallback: en/ca/fr/de/it/pt replican `es` (alias) hasta la traducción real (TV-559).
// El alias en el objeto export es el patrón canónico que `npm run i18n:audit` reconoce como
// DEUDA de traducción (no como locale "real"). No se inventan traducciones.
export const INVITATIONS_DICTIONARIES: Record<Locale, InvitationsDict> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};
