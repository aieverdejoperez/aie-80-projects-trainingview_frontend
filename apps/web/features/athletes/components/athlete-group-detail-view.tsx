// figma-frame: /athletes/groups/[groupId]
//
// Detalle de grupo: quiénes son, cómo van y qué puedes hacer con ellos.
// Referencia visual: Figma 19087-7466 (`5k · Muro del club`), de donde salen la tabla
// del club a la derecha y el bloque de cabecera.
//
// Por qué esta pantalla existe: en la rejilla de grupos el botón "Gestionar" no llevaba
// a ningún sitio. Un grupo de 42 miembros del que solo se ven tres iniciales y un
// recuento no se puede gestionar — no sabes quién ha dejado de entrenar.
//
// La tabla de miembros usa los MISMOS umbrales de cumplimiento que el roster
// (`lib/athlete-health.ts`), así que un 88 % significa lo mismo en las dos pantallas.

'use client';

import { ATHLETES_DICTIONARIES, type AthletesDict } from '@/lib/i18n/dictionaries/athletes';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { defaultSportColor, sportGlyphForCode } from '@/shared/sports-catalog';
import { Spinner, SportGlyph, Text } from '@/shared/ui';
import { ArrowLeft, Globe, Lock, MessageCircle, Search, Settings, UserPlus } from 'lucide-react';
import Link from 'next/link';
import type { GroupMember, GroupMemberRole } from '../api/contracts/athletes.contract';
import {
  HEALTH_COLOR,
  complianceLevel,
  compliancePct,
  formatRelative,
} from '../lib/athlete-health';
import type { AthleteGroupDetailViewProps, MemberSort } from './athlete-group-detail-view-props';

type GDict = AthletesDict['group_detail'];

const SORTS: MemberSort[] = ['volume', 'compliance', 'name', 'recent'];

function sortLabel(s: MemberSort, t: GDict): string {
  if (s === 'compliance') return t.sort_compliance;
  if (s === 'name') return t.sort_name;
  if (s === 'recent') return t.sort_recent;
  return t.sort_volume;
}

function roleLabel(role: GroupMemberRole, t: GDict): string {
  if (role === 'owner') return t.role_owner;
  if (role === 'coach') return t.role_coach;
  return t.role_member;
}

function initials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

function Avatar({ name, size = 34 }: { name: string; size?: number }) {
  return (
    <span
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      className="flex shrink-0 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] font-bold text-[color:var(--color-surface)]"
    >
      {initials(name)}
    </span>
  );
}

export function AthleteGroupDetailView({
  group,
  members,
  leaderboard,
  sort,
  query,
  isLoading,
  isError,
  isNotFound,
  now,
  backHref,
  onChangeSort,
  onChangeQuery,
  onRetry,
}: AthleteGroupDetailViewProps) {
  const dict = useDict(ATHLETES_DICTIONARIES);
  const t = dict.group_detail;
  const g = dict.groups;

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner size="lg" className="text-[color:var(--color-primary)]" />
      </div>
    );
  }

  // 404 y error de red son cosas distintas y se dicen distinto: en el primero no hay
  // nada que reintentar, así que no se ofrece un botón que no va a arreglar nada.
  if (isNotFound || (!group && !isError)) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
        <Text className="text-sm font-bold text-[color:var(--color-text-strong)]">
          {t.not_found_title}
        </Text>
        <Text tone="muted" className="text-xs">
          {t.not_found_body}
        </Text>
        <BackLink href={backHref} label={t.back} />
      </div>
    );
  }

  if (isError || !group) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
        <Text className="text-sm text-[color:var(--color-danger)]">{t.error_body}</Text>
        <button
          type="button"
          data-event-id="athletes.group.retry"
          onClick={onRetry}
          className="rounded-[10px] border border-[color:var(--color-border)] px-4 py-2.5 text-sm font-semibold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]"
        >
          {t.retry}
        </button>
      </div>
    );
  }

  const glyph = sportGlyphForCode(group.sport);
  const tint = defaultSportColor(glyph ?? group.sport);
  const avgCompliance = members.length
    ? Math.round(
        members.reduce((acc, m) => acc + compliancePct(m.completedSessions, m.plannedSessions), 0) /
          members.length,
      )
    : 0;

  return (
    <div className="flex flex-col gap-5 px-6 py-6">
      <BackLink href={backHref} label={t.back} />

      {/* Cabecera del grupo: identidad + acciones. */}
      <header className="flex flex-wrap items-start gap-4 rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5">
        <span
          className="flex size-14 shrink-0 items-center justify-center rounded-[16px]"
          style={{ background: `color-mix(in oklch, ${tint} 14%, transparent)` }}
        >
          <SportGlyph name={glyph} size={26} style={{ color: tint }} />
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[color:var(--color-text-strong)]">
            {group.name}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="flex items-center gap-1.5 rounded-full bg-[color:var(--color-surface-inset)] px-2.5 py-1 text-2xs font-bold"
              style={{ color: tint }}
            >
              <span aria-hidden className="size-1.5 rounded-full" style={{ background: tint }} />
              {group.sportLabel}
            </span>
            <span className="flex items-center gap-1.5 rounded-full bg-[color:var(--color-surface-inset)] px-2.5 py-1 text-2xs font-semibold text-[color:var(--color-text-muted)]">
              {group.visibility === 'private' ? <Lock size={11} /> : <Globe size={11} />}
              {group.visibility === 'private' ? g.visibility_private : g.visibility_public}
            </span>
          </div>
          {group.description && (
            <p className="text-sm text-[color:var(--color-text-muted)]">{group.description}</p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <HeaderAction
            Icon={MessageCircle}
            label={t.message_all}
            eventId="athletes.group.message_all"
          />
          <HeaderAction Icon={Settings} label={t.settings} eventId="athletes.group.settings" />
          <button
            type="button"
            data-event-id="athletes.group.invite"
            className="flex items-center gap-1.5 rounded-full bg-[color:var(--color-primary)] px-4 py-2.5 text-xs font-bold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90"
          >
            <UserPlus size={15} strokeWidth={2} />
            {t.invite}
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* Tres cifras del grupo, no doce. */}
          <div className="grid grid-cols-3 gap-px overflow-hidden rounded-[14px] border border-[color:var(--color-border)] bg-[color:var(--color-border)]">
            <GroupStat label={t.stat_members} value={String(group.memberCount)} />
            <GroupStat label={t.stat_activities} value={String(group.weeklyActivityCount)} />
            <GroupStat
              label={t.stat_compliance}
              value={`${avgCompliance} %`}
              tone={HEALTH_COLOR[complianceLevel(avgCompliance)]}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[color:var(--color-text-strong)]">
              {t.members_title}
            </h2>
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-2 rounded-[10px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 focus-within:border-[color:var(--color-primary)]">
                <Search size={14} strokeWidth={2} className="text-[color:var(--color-label)]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => onChangeQuery(e.target.value)}
                  placeholder={t.search_placeholder}
                  aria-label={t.search_placeholder}
                  data-event-id="athletes.group.search_members"
                  className="w-40 bg-transparent text-xs text-[color:var(--color-text-strong)] outline-none placeholder:text-[color:var(--color-label)]"
                />
              </span>
              <label className="flex items-center gap-2 text-xs font-semibold text-[color:var(--color-text-muted)]">
                {t.sort_label}
                <select
                  value={sort}
                  onChange={(e) => onChangeSort(e.target.value as MemberSort)}
                  data-event-id="athletes.group.sort_members"
                  className="rounded-[10px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-xs font-bold text-[color:var(--color-text-strong)] outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
                >
                  {SORTS.map((s) => (
                    <option key={s} value={s}>
                      {sortLabel(s, t)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {members.length === 0 ? (
            <div className="rounded-[14px] border border-dashed border-[color:var(--color-border)] px-6 py-12 text-center">
              <Text tone="muted" className="text-xs">
                {t.empty_search}
              </Text>
            </div>
          ) : (
            <MembersTable members={members} unit={group.volumeUnit} now={now} t={t} />
          )}
        </div>

        <Leaderboard rows={leaderboard} unit={group.volumeUnit} t={t} />
      </div>
    </div>
  );
}

function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      data-event-id="athletes.groups.open"
      className="flex w-fit items-center gap-1.5 text-xs font-bold text-[color:var(--color-text-muted)] transition-colors hover:text-[color:var(--color-text-strong)]"
    >
      <ArrowLeft size={14} strokeWidth={2.2} />
      {label}
    </Link>
  );
}

function HeaderAction({
  Icon,
  label,
  eventId,
}: {
  Icon: typeof Settings;
  label: string;
  eventId: string;
}) {
  return (
    <button
      type="button"
      data-event-id={eventId}
      className="flex items-center gap-1.5 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2.5 text-xs font-semibold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
    >
      <Icon size={14} strokeWidth={1.9} />
      {label}
    </button>
  );
}

function GroupStat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex flex-col gap-1 bg-[color:var(--color-surface)] px-4 py-3">
      <span className="font-mono text-3xs font-bold uppercase tracking-widest text-[color:var(--color-label)]">
        {label}
      </span>
      <span
        className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[color:var(--color-text-strong)]"
        style={tone ? { color: tone } : undefined}
      >
        {value}
      </span>
    </div>
  );
}

/** Tabla real: cabecera de columnas una vez y una fila por miembro. */
function MembersTable({
  members,
  unit,
  now,
  t,
}: {
  members: GroupMember[];
  unit: string;
  now: Date;
  t: GDict;
}) {
  return (
    <div className="overflow-hidden rounded-[14px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)]">
      <div className="hidden grid-cols-[minmax(0,1fr)_120px_140px_140px] gap-4 border-b border-[color:var(--color-border)] px-4 py-2.5 font-mono text-3xs font-bold uppercase tracking-widest text-[color:var(--color-label)] md:grid">
        <span>{t.col_member}</span>
        <span>{t.col_compliance}</span>
        <span>{t.col_volume}</span>
        <span>{t.col_last}</span>
      </div>
      <ul>
        {members.map((m) => {
          const pct = compliancePct(m.completedSessions, m.plannedSessions);
          return (
            <li
              key={m.id}
              className="grid grid-cols-1 gap-2 border-b border-[color:var(--color-border-soft)] px-4 py-3 last:border-b-0 md:grid-cols-[minmax(0,1fr)_120px_140px_140px] md:items-center md:gap-4"
            >
              <span className="flex min-w-0 items-center gap-3">
                <Avatar name={m.name} />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-bold text-[color:var(--color-text-strong)]">
                    {m.name}
                  </span>
                  <span className="text-2xs text-[color:var(--color-text-muted)]">
                    {roleLabel(m.role, t)} · {t.since} {formatRelative(m.joinedAtUtc, now)}
                  </span>
                </span>
              </span>

              <span className="flex items-center gap-2">
                <span
                  className="font-[family-name:var(--font-display)] text-sm font-extrabold"
                  style={{ color: HEALTH_COLOR[complianceLevel(pct)] }}
                >
                  {pct} %
                </span>
                <span className="relative hidden h-1 w-12 overflow-hidden rounded-full bg-[color:var(--color-surface-inset)] md:block">
                  <span
                    className="absolute inset-y-0 left-0 rounded-full"
                    style={{
                      width: `${Math.min(100, pct)}%`,
                      background: HEALTH_COLOR[complianceLevel(pct)],
                    }}
                  />
                </span>
              </span>

              <span className="text-sm font-bold text-[color:var(--color-text-strong)]">
                {m.weeklyVolume} {unit}
              </span>

              {/* Sin actividad se dice con palabras, no con un guion. */}
              <span className="text-xs text-[color:var(--color-text-muted)]">
                {m.lastActivityAtUtc ? formatRelative(m.lastActivityAtUtc, now) : t.never}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Leaderboard({ rows, unit, t }: { rows: GroupMember[]; unit: string; t: GDict }) {
  return (
    <aside className="h-fit rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 xl:sticky xl:top-6">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <span className="font-mono text-3xs font-bold uppercase tracking-widest text-[color:var(--color-label)]">
          {t.leaderboard_title}
        </span>
        <span className="text-3xs text-[color:var(--color-label)]">{unit}</span>
      </div>
      <ol className="flex flex-col">
        {rows.map((m, i) => (
          <li
            key={m.id}
            className={cn(
              'flex items-center gap-3 rounded-[10px] px-2 py-2',
              i === 0 && 'bg-[color:var(--color-primary-soft)]',
            )}
          >
            <span className="w-4 text-center font-mono text-2xs font-bold text-[color:var(--color-label)]">
              {i + 1}
            </span>
            <Avatar name={m.name} size={28} />
            <span className="min-w-0 flex-1 truncate text-xs font-semibold text-[color:var(--color-text-strong)]">
              {m.name}
            </span>
            <span className="font-[family-name:var(--font-display)] text-sm font-extrabold tabular-nums text-[color:var(--color-text-strong)]">
              {m.weeklyVolume}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-2xs text-[color:var(--color-text-muted)]">{t.leaderboard_hint}</p>
    </aside>
  );
}
