// Del reto y el club de social a la tarjeta «Comunidad» del inicio.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTA PIEZA EXISTE
//
// Mismo caso que `proxima-quedada-del-home.ts` y que los mensajes: la tarjeta está
// construida y el mapper del dashboard escribe `community: null` a pelo, porque
// `HomeDashboardDto` no manda ni retos ni clubes. Los dos existen con endpoint propio
// (`GET social-training/challenges` y `GET social-training/groups`) y ya se pintan en la
// barra derecha del muro.
//
// Vive en `components/` por el guard B1: `features/home` no puede importar de
// `features/social-training`.

import type { HomeCommunity } from '@/features/home';
import type { TrainingChallenge } from '@/features/social-training/challenges';
import type { TrainingGroup } from '@/features/social-training/groups';

/**
 * El reto en el que participo con más avance, y mi club.
 *
 * Se elige entre los que TENGO UNIDOS (`joined`), no entre todos: la tarjeta del inicio
 * cuenta lo mío, no el catálogo. Si no participo en ninguno no hay tarjeta — la vista de
 * retos ya está para descubrirlos.
 */
export function comunidadDelInicio(
  retos: readonly TrainingChallenge[] | undefined,
  grupos: readonly TrainingGroup[] | undefined,
): HomeCommunity | undefined {
  const mios = (retos ?? []).filter((r) => r.joined);
  if (mios.length === 0) return undefined;

  // El más avanzado primero: es el que está a punto de conseguirse, y por tanto el que
  // mueve a hacer algo hoy.
  const reto = [...mios].sort((a, b) => avance(b) - avance(a))[0];
  if (!reto) return undefined;

  const hecho = reto.progress ?? 0;
  const pct = Math.min(100, Math.round(avance(reto)));

  // MI club, no el primero de la lista. Sin `isMember` la tarjeta diría «tu club» señalando
  // a uno cualquiera del catálogo.
  const club = (grupos ?? []).find((g) => g.isMember);

  return {
    challengeTitle: reto.name,
    challengeStatus: estadoDelReto(reto),
    progressPct: pct,
    progressLabel: `${formatea(hecho)} / ${formatea(reto.goal)} ${reto.unit}`,
    participantsLabel: rotuloDeParticipantes(reto.participantCount),
    // El esquema pide dos cadenas y admite vacías. Sin club se dejan vacías y la tarjeta no
    // pinta esa fila: es preferible a rotular «Tu club: —».
    clubLabel: club ? 'Tu club' : '',
    clubValue: club ? `${club.name} · ${rotuloDeMiembros(club.memberCount)}` : '',
  };
}

/** Tanto por ciento del reto, acotado — un objetivo superado no pinta una barra del 130 %. */
function avance(reto: TrainingChallenge): number {
  if (reto.goal <= 0) return 0;
  return ((reto.progress ?? 0) / reto.goal) * 100;
}

/** «Quedan 3 días» · «Termina hoy» · «Terminado». La urgencia es lo que informa. */
function estadoDelReto(reto: TrainingChallenge, ahora: Date = new Date()): string {
  const fin = new Date(reto.endAtUtc).getTime();
  if (Number.isNaN(fin)) return '';
  const dias = Math.ceil((fin - ahora.getTime()) / 86_400_000);
  if (dias < 0) return 'Terminado';
  if (dias === 0) return 'Termina hoy';
  if (dias === 1) return 'Queda 1 día';
  return `Quedan ${dias} días`;
}

function rotuloDeParticipantes(n: number): string {
  if (n <= 0) return 'Todavía no hay nadie';
  if (n === 1) return '1 participante';
  return `${n.toLocaleString('es-ES')} participantes`;
}

function rotuloDeMiembros(n: number): string {
  return n === 1 ? '1 miembro' : `${n.toLocaleString('es-ES')} miembros`;
}

/** Sin decimales cuando no hacen falta: «356» y no «356,0». */
function formatea(n: number): string {
  return Number.isInteger(n)
    ? n.toLocaleString('es-ES')
    : n.toLocaleString('es-ES', { maximumFractionDigits: 1 });
}
