// i18n diccionario MESSAGING — copy de la view de mensajería (R010, Figma 11591:2760).
//
// Fallback honesto: en/ca/fr/de/it/pt = es hasta traducción real (TV-559). El
// i18n:audit los marca como deuda pendiente — no se inventan traducciones.

import type { Locale } from '../locales';

export type MessagingDict = {
  loading_aria: string;
  message_aria: string;
  // ── Lista de conversaciones ──
  search_placeholder: string;
  filter_all: string;
  filter_groups: string;
  filter_athletes: string;
  filter_archived: string;
  empty_threads: string;
  empty_search: string;
  muted_aria: string;
  /** Vista previa de un hilo abierto en el que todavía no ha escrito nadie. */
  thread_empty_preview: string;
  // ── Cabecera del hilo ──
  action_mute: string;
  action_unmute: string;
  action_call: string;
  action_search: string;
  action_more: string;
  // ── Mensajes ──
  day_today: string;
  day_yesterday: string;
  read_receipt: string;
  // ── Estado de entrega de MIS mensajes ──
  delivery_sending: string;
  delivery_failed: string;
  delivery_retry: string;
  delivery_discard: string;
  // ── Histórico paginado ──
  load_older: string;
  load_older_loading: string;
  empty_messages: string;
  error_messages: string;
  error_threads: string;
  no_selection: string;
  no_selection_hint: string;
  play_voice_aria: string;
  // ── Composer ──
  composer_placeholder: string;
  composer_disabled: string;
  attach_file: string;
  attach_image: string;
  record_voice: string;
  ask_siku: string;
  send_aria: string;
  // ── Grabación de voz ──
  recording_label: string;
  recording_cancel: string;
  recording_send: string;
  attachment_remove: string;
  // ── Acciones de móvil ──
  back_to_list: string;
};

const es: MessagingDict = {
  loading_aria: 'Cargando mensajes',
  message_aria: 'Mensaje',
  search_placeholder: 'Buscar conversaciones',
  filter_all: 'Todos',
  filter_groups: 'Equipos',
  filter_athletes: 'Atletas',
  filter_archived: 'Archivados',
  empty_threads: 'Aún no tienes conversaciones.',
  empty_search: 'Ninguna conversación coincide con la búsqueda.',
  muted_aria: 'Notificaciones silenciadas',
  thread_empty_preview: 'Sin mensajes todavía',
  action_mute: 'Silenciar conversación',
  action_unmute: 'Reactivar notificaciones',
  action_call: 'Videollamada',
  action_search: 'Buscar en la conversación',
  action_more: 'Más opciones',
  day_today: 'Hoy',
  day_yesterday: 'Ayer',
  read_receipt: 'Leído',
  delivery_sending: 'Enviando…',
  delivery_failed: 'No se ha enviado',
  delivery_retry: 'Reintentar',
  delivery_discard: 'Descartar',
  load_older: 'Cargar mensajes anteriores',
  load_older_loading: 'Cargando…',
  empty_messages: 'No hay mensajes en este hilo todavía. Escribe el primero.',
  error_messages: 'No se pudieron cargar los mensajes. Reintenta en unos segundos.',
  error_threads: 'No se pudieron cargar los hilos. Reintenta en unos segundos.',
  no_selection: 'Selecciona una conversación',
  no_selection_hint: 'Elige un hilo de la izquierda para leer y responder.',
  play_voice_aria: 'Reproducir nota de voz',
  composer_placeholder: 'Escribe un mensaje…',
  composer_disabled: 'Selecciona una conversación para escribir',
  attach_file: 'Adjuntar archivo',
  attach_image: 'Adjuntar imagen',
  record_voice: 'Grabar nota de voz',
  ask_siku: 'Preguntar a SIKU',
  send_aria: 'Enviar mensaje',
  recording_label: 'Grabando',
  recording_cancel: 'Cancelar grabación',
  recording_send: 'Enviar nota de voz',
  attachment_remove: 'Quitar adjunto',
  back_to_list: 'Volver a la lista',
};

// Fallback honesto a `es` (deuda de traducción, ver cabecera + i18n:audit).
export const MESSAGING_DICTIONARIES: Record<Locale, MessagingDict> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};
