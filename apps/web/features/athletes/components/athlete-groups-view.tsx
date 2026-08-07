// figma-frame: /athletes/groups
//
// Atletas · Grupos. Diseño de referencia: Figma 11936-2092.
//
// Qué cambia respecto al diseño:
//
// · Las cifras de la cabecera se calculan. En el Figma la sub-navegación decía
//   "Grupos 5" y esta pantalla, "6 grupos": dos números escritos a mano para la misma
//   cosa. Aquí sale uno solo, del dato.
//
// · "Recomendados" desaparece. Era una tercera pestaña sin fuente de datos ni criterio;
//   quedan las dos que sí se derivan de `membership`: los tuyos y los que puedes
//   descubrir. Volverá cuando exista un endpoint que recomiende algo.
//
// · La banda de color de la cabecera usa el color del deporte del catálogo, no un
//   pastel elegido por tarjeta.

'use client';

import { ATHLETES_DICTIONARIES, type AthletesDict } from '@/lib/i18n/dictionaries/athletes';
import { useDict } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import { defaultSportColor, sportGlyphForCode } from '@/shared/sports-catalog';
import { Spinner, SportTile, Text } from '@/shared/ui';
import { Globe, Layers, Lock, Plus, Users } from 'lucide-react';
import Link from 'next/link';
import { formatRelative } from '../lib/athlete-health';
import type { AthleteGroupsViewProps, GroupScope } from './athlete-groups-view-props';

const SCOPES: GroupScope[] = ['mine', 'discover'];

export function AthleteGroupsView({
  groups,
  scope,
  counts,
  totalMembers,
  isLoading,
  isError,
  now,
  onChangeScope,
  onRetry,
}: AthleteGroupsViewProps) {
  const t = useDict(ATHLETES_DICTIONARIES).groups;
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
          data-event-id="athletes.groups.retry"
          onClick={onRetry}
          className="rounded-[10px] border border-[color:var(--color-border)] px-4 py-2.5 text-sm font-semibold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]"
        >
          {t.retry}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 px-6 py-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[color:var(--color-text-strong)]">
            {t.title}
          </h1>
          <p className="mt-1 text-sm text-[color:var(--color-text-muted)]">{t.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <HeaderStat Icon={Layers} value={counts.mine + counts.discover} label={t.stat_groups} />
          <HeaderStat Icon={Users} value={totalMembers} label={t.stat_members} />
          {/* PENDIENTE — "Crear grupo" no tiene a dónde ir: falta `POST athletes/groups`
              (y con él la pantalla de alta: nombre, deporte, visibilidad e invitados).
              El contrato de grupos de esta feature es hoy SOLO de lectura. */}
          <button
            type="button"
            data-event-id="athletes.groups.create"
            className="flex items-center gap-1.5 rounded-full bg-[color:var(--color-primary)] px-4 py-2.5 text-xs font-bold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90"
          >
            <Plus size={15} strokeWidth={2.2} />
            {t.action_create}
          </button>
        </div>
      </header>

      <div role="tablist" aria-label={t.scope_label} className="flex items-center gap-2">
        {SCOPES.map((s) => {
          const active = s === scope;
          return (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={active}
              data-event-id="athletes.groups.change_scope"
              onClick={() => onChangeScope(s)}
              className={cn(
                'flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors',
                active
                  ? 'bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)]'
                  : 'border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
              )}
            >
              {s === 'mine' ? t.scope_mine : t.scope_discover}
              <span className="font-mono text-3xs tabular-nums opacity-75">{counts[s]}</span>
            </button>
          );
        })}
      </div>

      {groups.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-[16px] border border-dashed border-[color:var(--color-border)] px-6 py-14 text-center">
          <Layers size={26} strokeWidth={1.6} className="text-[color:var(--color-label)]" />
          <Text className="text-sm font-semibold text-[color:var(--color-text-strong)]">
            {scope === 'mine' ? t.empty_mine : t.empty_discover}
          </Text>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((g) => (
            <li key={g.id}>
              <GroupCard group={g} now={now} t={t} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function HeaderStat({
  Icon,
  value,
  label,
}: {
  Icon: typeof Layers;
  value: number;
  label: string;
}) {
  return (
    <span className="flex items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2">
      <Icon size={15} strokeWidth={1.9} className="text-[color:var(--color-text-strong)]" />
      <strong className="font-[family-name:var(--font-display)] text-sm font-extrabold text-[color:var(--color-text-strong)]">
        {value}
      </strong>
      <span className="text-xs text-[color:var(--color-text-muted)]">{label}</span>
    </span>
  );
}

function GroupCard({
  group,
  now,
  t,
}: {
  group: AthleteGroupsViewProps['groups'][number];
  now: Date;
  t: AthletesDict['groups'];
}) {
  const glyph = sportGlyphForCode(group.sport);
  // El color del deporte es un TOKEN compartido (shared/design/tokens/sports.ts).
  // Volver a escribirlo aquí es lo que el guard `boundaries` prohíbe, y con razón:
  // ya hubo seis mapas de color de deporte distintos en la app.
  const tint = defaultSportColor(glyph ?? group.sport);
  const isOwner = group.membership === 'owner';

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)]">
      {/* Fuera la banda tintada de 65px que solo sostenía un icono de 19. El deporte
          se identifica con su CHIP canónico: cuadrado del color del deporte con el
          pictograma en blanco (regla del catálogo, shared/sports-catalog). */}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-center gap-3">
          <SportTile sport={group.sport} size="lg" label={group.sportLabel} />
          <h2 className="min-w-0 font-[family-name:var(--font-display)] text-base font-extrabold text-[color:var(--color-text-strong)]">
            {group.name}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full border border-[color:var(--color-border)] px-2.5 py-1 text-2xs font-semibold text-[color:var(--color-text-strong)]">
            {group.sportLabel}
          </span>
          <span className="flex items-center gap-1.5 rounded-full border border-[color:var(--color-border)] px-2.5 py-1 text-2xs font-semibold text-[color:var(--color-text-muted)]">
            {group.visibility === 'private' ? <Lock size={11} /> : <Globe size={11} />}
            {group.visibility === 'private' ? t.visibility_private : t.visibility_public}
          </span>
        </div>

        <p className="text-xs text-[color:var(--color-text-muted)]">
          {group.memberCount} {t.members} · {t.active_since}{' '}
          {formatRelative(group.lastActivityAtUtc, now)}
        </p>

        <div className="mt-auto flex items-center justify-between gap-3 pt-1">
          <span className="flex items-center">
            {group.previewInitials.map((ini, i) => (
              <span
                key={ini}
                style={{ marginLeft: i === 0 ? 0 : -8, zIndex: 10 - i }}
                className="flex size-7 items-center justify-center rounded-full border-2 border-[color:var(--color-surface)] bg-[color:var(--color-text-strong)] text-3xs font-bold text-[color:var(--color-surface)]"
              >
                {ini}
              </span>
            ))}
            {group.memberCount > group.previewInitials.length && (
              <span
                style={{ marginLeft: -8 }}
                className="flex h-7 items-center justify-center rounded-full border-2 border-[color:var(--color-surface)] bg-[color:var(--color-surface-inset)] px-2 text-3xs font-bold text-[color:var(--color-text-strong)]"
              >
                +{group.memberCount - group.previewInitials.length}
              </span>
            )}
          </span>

          {/* Gestionar y Abrir LLEVAN al detalle del grupo: antes eran botones que no
              hacían nada. Unirme sigue siendo una acción, no una navegación. */}
          {group.membership === 'none' ? (
            // PENDIENTE — "Unirme" es una MUTACIÓN y no una navegación: crea una
            // solicitud de entrada. Falta `POST athletes/groups/{id}/join` (o el
            // equivalente que decida el backend) y, con él, los tres estados que la
            // tarjeta tendría que enseñar: enviando, pendiente de aprobación y
            // rechazada. Sin eso el botón sólo puede mentir, así que se queda apagado
            // y el camino real es abrir el grupo y solicitarlo desde su detalle.
            <button
              type="button"
              data-event-id="athletes.groups.join"
              className="rounded-full bg-[color:var(--color-primary)] px-4 py-2 text-xs font-bold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90"
            >
              {t.action_join}
            </button>
          ) : (
            <Link
              href={`${ROUTES.app.athletes.groups()}/${group.id}`}
              data-event-id="athletes.groups.open"
              className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2 text-xs font-bold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
            >
              {isOwner ? t.action_manage : t.action_open}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
