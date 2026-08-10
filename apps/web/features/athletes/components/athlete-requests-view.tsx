// figma-frame: /athletes/requests
//
// Atletas · Solicitudes. Diseño de referencia: Figma 11936-2725.
//
// Qué cambia respecto al diseño:
//
// · Aceptar y rechazar TIENEN respuesta. En el Figma son dos botones dibujados: no hay
//   estado de "enviando", ni de error, ni qué pasa con la fila después. Aquí la fila
//   entera se deshabilita mientras se resuelve, el botón pulsado dice qué está pasando,
//   y si el servidor falla se dice y se puede reintentar — en vez de que la solicitud
//   desaparezca y el entrenador no sepa si aceptó a alguien o no.
//
// · Los metadatos van en rejilla. En el diseño el objetivo, el nivel, la ciudad y los
//   conocidos en común flotaban en dos columnas que cambiaban de sitio según el largo
//   del texto, así que "Nivel intermedio" salía a una altura distinta en cada tarjeta.
//
// · La cabecera cuenta lo que hay. El diseño decía "5 solicitudes pendientes de revisar"
//   con la pestaña marcando 3.

'use client';

import { ATHLETES_DICTIONARIES, type AthletesDict } from '@/lib/i18n/dictionaries/athletes';
import { useDict } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import { sportGlyphForCode } from '@/shared/sports-catalog';
import { Spinner, SportGlyph, SportTile, Text } from '@/shared/ui';
import {
  Activity,
  ArrowRight,
  Check,
  Clock,
  Gauge,
  MapPin,
  Target,
  UserPlus,
  X,
} from 'lucide-react';
import Link from 'next/link';
import type { AthleteRequest } from '../api/contracts/athletes.contract';
import { formatRelative } from '../lib/athlete-health';

type RequestsDict = AthletesDict['requests'];

function levelLabel(level: 'beginner' | 'intermediate' | 'advanced', t: RequestsDict): string {
  if (level === 'beginner') return t.level_beginner;
  if (level === 'advanced') return t.level_advanced;
  return t.level_intermediate;
}
import type { AthleteRequestsViewProps } from './athlete-requests-view-props';

function initials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

export function AthleteRequestsView({
  incoming,
  sent,
  isLoading,
  isError,
  decidingId,
  decisionError,
  now,
  onAccept,
  onReject,
  onOpenInvite,
  onRetry,
}: AthleteRequestsViewProps) {
  const t = useDict(ATHLETES_DICTIONARIES).requests;
  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner size="lg" className="text-[color:var(--color-primary)]" />
      </div>
    );
  }
  if (isError) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
        <Text className="text-sm text-[color:var(--color-danger)]">{t.error_body}</Text>
        <button
          type="button"
          data-event-id="athletes.requests.retry"
          onClick={onRetry}
          className="rounded-[10px] border border-[color:var(--color-border)] px-4 py-2.5 text-sm font-semibold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]"
        >
          {t.retry}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-6 py-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[color:var(--color-text-strong)]">
            {t.title}
          </h1>
          <p className="mt-1 text-sm text-[color:var(--color-text-muted)]">
            {incoming.length === 0
              ? t.subtitle_zero
              : `${incoming.length} ${incoming.length === 1 ? t.subtitle_one : t.subtitle_many}`}
          </p>
        </div>
        {/* PENDIENTE — "Invitar" es el alta de un atleta desde el otro lado (yo le
            escribo a él). Falta `POST athletes/invitations` con su forma: destinatario
            (email o handle), a qué se le invita (entrenar conmigo o un grupo) y la
            invitación resultante, que tendría que aparecer en "Enviadas" de esta misma
            pantalla. Mientras no exista, este botón no puede hacer nada real. */}
        <button
          type="button"
          data-event-id="athletes.requests.invite"
          onClick={onOpenInvite}
          className="flex items-center gap-2 rounded-full bg-[color:var(--color-primary)] px-4 py-2.5 text-xs font-bold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90"
        >
          <UserPlus size={15} strokeWidth={2} />
          {t.invite}
        </button>
      </header>

      {decisionError && (
        <p
          role="alert"
          className="rounded-[12px] border border-[color:var(--color-danger)] bg-[color:var(--color-surface)] px-4 py-3 text-xs font-semibold text-[color:var(--color-danger)]"
        >
          {decisionError}
        </p>
      )}

      <section className="flex flex-col gap-3">
        <SectionLabel>{t.section_pending}</SectionLabel>
        {incoming.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-[16px] border border-dashed border-[color:var(--color-border)] px-6 py-12 text-center">
            <Check size={24} strokeWidth={1.8} style={{ color: 'var(--color-success)' }} />
            <Text className="text-sm font-semibold text-[color:var(--color-text-strong)]">
              {t.empty_title}
            </Text>
            <Text tone="muted" className="text-xs">
              {t.empty_body}
            </Text>
          </div>
        ) : (
          incoming.map((r) => (
            <RequestCard
              key={r.id}
              request={r}
              now={now}
              t={t}
              busy={decidingId === r.id}
              blocked={Boolean(decidingId) && decidingId !== r.id}
              onAccept={() => onAccept(r.id)}
              onReject={() => onReject(r.id)}
            />
          ))
        )}
      </section>

      {sent.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionLabel>{t.section_sent}</SectionLabel>
          {sent.map((r) => (
            <div
              key={r.id}
              className="flex items-center gap-3 rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-3"
            >
              <Avatar name={r.name} />
              <div className="min-w-0">
                <span className="flex items-center gap-2">
                  <span className="truncate text-sm font-bold text-[color:var(--color-text-strong)]">
                    {r.name}
                  </span>
                  <SportChip label={r.sportLabel} sport={r.sport} />
                </span>
                <span className="text-2xs text-[color:var(--color-text-muted)]">
                  {/* Qué le ofreciste, no sólo cuándo: con varios grupos abiertos, "hace
                      3 días" a secas no dice a qué invitaste. */}
                  {r.target.kind === 'group' && r.target.groupName
                    ? `${t.sent_to_group} ${r.target.groupName} · `
                    : `${t.sent_to_coaching} · `}
                  {t.sent_at} {formatRelative(r.createdAtUtc, now)}
                </span>
              </div>
              <span className="ml-auto flex items-center gap-1.5 rounded-full bg-[color:var(--color-surface-inset)] px-3 py-1.5 text-2xs font-bold text-[color:var(--color-text-muted)]">
                <Clock size={12} strokeWidth={2} />
                {t.sent_status}
              </span>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-xs font-bold text-[color:var(--color-surface)]">
      {initials(name)}
    </span>
  );
}

function SportChip({ label, sport }: { label: string; sport: string }) {
  return (
    <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-[color:var(--color-surface-inset)] px-2.5 py-1 text-3xs font-bold text-[color:var(--color-text-strong)]">
      <SportGlyph name={sportGlyphForCode(sport)} size={12} />
      {label}
    </span>
  );
}

function RequestCard({
  request,
  now,
  t,
  busy,
  blocked,
  onAccept,
  onReject,
}: {
  request: AthleteRequestsViewProps['incoming'][number];
  now: Date;
  t: RequestsDict;
  busy: boolean;
  blocked: boolean;
  onAccept: () => void;
  onReject: () => void;
}) {
  // Rasgos de la persona: los que existan, en una línea. Un icono sin texto detrás es
  // peor que no poner nada.
  const traits = [
    request.level ? { Icon: Gauge, text: levelLabel(request.level, t) } : null,
    request.city ? { Icon: MapPin, text: request.city } : null,
    request.goal ? { Icon: Target, text: request.goal } : null,
    request.activityLabel ? { Icon: Activity, text: request.activityLabel } : null,
  ].filter((m): m is { Icon: typeof Clock; text: string } => m !== null);

  return (
    <article
      className={cn(
        'flex flex-col gap-4 rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 transition-opacity',
        blocked && 'pointer-events-none opacity-50',
      )}
    >
      {/* Fila 1 — quién es y qué se decide. Las acciones arriba a la derecha: es lo que
          se viene a hacer a esta pantalla, no se esconde al final de la tarjeta. */}
      <div className="flex flex-wrap items-start gap-3">
        <Avatar name={request.name} />

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-base font-bold text-[color:var(--color-text-strong)]">
              {request.name}
            </span>
            <SportChip label={request.sportLabel} sport={request.sport} />
          </span>
          <span className="flex items-center gap-1.5 text-2xs text-[color:var(--color-label)]">
            <Clock size={11} strokeWidth={1.9} />
            {formatRelative(request.createdAtUtc, now)}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            disabled={busy}
            data-event-id="athletes.requests.reject"
            onClick={onReject}
            className="flex items-center gap-1.5 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2.5 text-xs font-bold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={14} strokeWidth={2.2} />
            {t.reject}
          </button>
          <button
            type="button"
            disabled={busy}
            data-event-id="athletes.requests.accept"
            onClick={onAccept}
            className="flex items-center gap-1.5 rounded-full bg-[color:var(--color-primary)] px-4 py-2.5 text-xs font-bold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? (
              <>
                <Spinner size="sm" className="text-[color:var(--color-on-primary)]" />
                {t.accepting}
              </>
            ) : (
              <>
                <Check size={14} strokeWidth={2.2} />
                {t.accept}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Fila 2 — A QUÉ pide entrar. Es lo primero que hay que saber para decidir: no es
          lo mismo meter a alguien en un grupo de 64 que aceptarlo como atleta propio. */}
      <RequestTarget target={request.target} sport={request.sport} t={t} />

      {/* Fila 3 — lo que escribió. Va entrecomillado y con barra lateral porque es voz de
          otra persona, no texto de la interfaz. */}
      {request.message && (
        <blockquote className="border-[color:var(--color-border)] border-l-2 pl-3 text-sm text-[color:var(--color-text-muted)] italic">
          {request.message}
        </blockquote>
      )}

      {traits.length > 0 && (
        <dl className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          {traits.map(({ Icon, text }) => (
            <div key={text} className="flex items-center gap-1.5">
              <Icon
                size={13}
                strokeWidth={1.9}
                className="shrink-0 text-[color:var(--color-label)]"
              />
              <dd className="text-xs text-[color:var(--color-text-muted)]">{text}</dd>
            </div>
          ))}
        </dl>
      )}

      {/* Fila 4 — con QUIÉN coincidís. Un número ("4 en común") no dice nada; ver las
          caras y los nombres es lo que convierte a un desconocido en alguien aceptable. */}
      {request.mutuals.length > 0 && (
        <MutualStrip
          mutuals={request.mutuals}
          total={request.mutualCount}
          groupId={request.target.groupId}
          t={t}
        />
      )}
    </article>
  );
}

/** A qué quiere unirse: un grupo concreto (con salida para ir a verlo) o entrenar contigo. */
function RequestTarget({
  target,
  sport,
  t,
}: {
  target: AthleteRequest['target'];
  sport: string;
  t: RequestsDict;
}) {
  if (target.kind === 'coaching') {
    return (
      <div className="flex items-center gap-3 rounded-[12px] bg-[color:var(--color-surface-inset)] px-3 py-2.5">
        <SportTile sport={sport} size="sm" />
        <span className="text-sm font-semibold text-[color:var(--color-text-strong)]">
          {t.target_coaching}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-[12px] bg-[color:var(--color-surface-inset)] px-3 py-2.5">
      <SportTile sport={sport} size="sm" label={target.groupName ?? undefined} />
      <span className="flex min-w-0 flex-col">
        <span className="font-mono text-3xs font-bold uppercase tracking-widest text-[color:var(--color-label)]">
          {t.target_group}
        </span>
        <span className="truncate text-sm font-bold text-[color:var(--color-text-strong)]">
          {target.groupName}
          {target.memberCount !== null && (
            <span className="ml-1.5 font-normal text-xs text-[color:var(--color-text-muted)]">
              · {target.memberCount} {t.target_members}
            </span>
          )}
        </span>
      </span>
      {target.groupId && (
        <Link
          href={`${ROUTES.app.athletes.groups()}/${target.groupId}`}
          data-event-id="athletes.requests.view_group"
          className="ml-auto flex shrink-0 items-center gap-1 text-xs font-semibold text-[color:var(--color-text-strong)] underline-offset-2 hover:underline"
        >
          {t.view_group}
          <ArrowRight size={13} strokeWidth={2} />
        </Link>
      )}
    </div>
  );
}

/**
 * Gente en común: avatares solapados + nombres. Si el destino es un grupo, el enlace
 * lleva a su lista de miembros — que es "ver quién hay dentro" sin decidir todavía.
 */
function MutualStrip({
  mutuals,
  total,
  groupId,
  t,
}: {
  mutuals: AthleteRequest['mutuals'];
  total: number;
  groupId: string | null;
  t: RequestsDict;
}) {
  const shown = mutuals.slice(0, 4);
  const names = shown.slice(0, 2).map((m) => m.name.split(' ')[0]);
  const rest = total - names.length;
  const summary =
    rest > 0 ? `${names.join(', ')} ${t.mutual_and} ${rest} ${t.mutual_more}` : names.join(', ');

  return (
    <div className="flex flex-wrap items-center gap-2.5 border-[color:var(--color-border)] border-t pt-3">
      <span className="flex items-center -space-x-2">
        {shown.map((m) => (
          <span
            key={m.id}
            title={m.contextLabel ? `${m.name} · ${m.contextLabel}` : m.name}
            className="flex size-7 items-center justify-center rounded-full border-2 border-[color:var(--color-surface)] bg-[color:var(--color-text-strong)] text-3xs font-bold text-[color:var(--color-surface)]"
          >
            {m.initials}
          </span>
        ))}
      </span>
      <span className="text-xs text-[color:var(--color-text-muted)]">
        {summary} {t.mutual}
      </span>
      {groupId && (
        <Link
          href={`${ROUTES.app.athletes.groups()}/${groupId}`}
          data-event-id="athletes.requests.view_mutuals"
          className="ml-auto text-xs font-semibold text-[color:var(--color-text-strong)] underline-offset-2 hover:underline"
        >
          {t.view_members}
        </Link>
      )}
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="font-mono text-3xs font-bold uppercase tracking-widest text-[color:var(--color-label)]">
      {children}
    </span>
  );
}
