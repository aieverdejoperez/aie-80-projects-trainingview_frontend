'use client';
// figma-frame: /season/[seasonSlug]/plan/[planId]

// seasons-view.tsx — visual PURO del LISTADO de temporadas (board de coach).
//
// Fiel a Figma 16111:8313 (tabla), 16148:8901 (estado vacío) y 16121:8766 (menú de
// fila). Recibe SeasonsViewProps y emite eventos; NO importa store ni api/ runtime
// (guard B8) — sólo tipos del contrato vía seasons-view-props. Copy 100% useDict,
// color 100% tokens var(--*), interactivos vía Button/Input canónicos.
//
// El chrome de app (TopBar / SubMenu de navegación que aparece en el frame de Figma)
// lo aporta el layout de la ruta — aquí sólo se construye el área de contenido
// (cabecera + buscador/filtro + "Nueva temporada" + tabla / vacío).

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { Button, Icon, Input, Skeleton, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { useState } from 'react';
import type { PeriodizationModel, PlanningStatus } from '../api/contracts/_shared';
import type { SeasonRow, SeasonsViewProps } from './seasons-view-props';

type SeasonsDict = (typeof PLANNING_DICTIONARIES)['es']['seasons'];

function interpolate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_match, key) =>
    key in values ? String(values[key]) : `{${key}}`,
  );
}

function statusLabel(t: SeasonsDict, status: PlanningStatus): string {
  switch (status) {
    case 'activa':
      return t.status_activa;
    case 'borrador':
      return t.status_borrador;
    case 'completada':
      return t.status_completada;
    case 'archivada':
      return t.status_archivada;
  }
}

function modelLabel(t: SeasonsDict, model: PeriodizationModel): string {
  switch (model) {
    case '3:1':
      return t.model_3_1;
    case '4:1':
      return t.model_4_1;
    case 'atr':
      return t.model_atr;
    case 'lineal':
      return t.model_lineal;
    case 'ondulante':
      return t.model_ondulante;
  }
}

export function SeasonsView(props: SeasonsViewProps) {
  const {
    rows,
    totalCount,
    activeCount,
    loading,
    error,
    actionPending,
    hasActionError,
    query,
    athleteFilter,
    athleteOptions,
    onQueryChange,
    onAthleteFilterChange,
    onNew,
    onOpen,
    onEdit,
    onDuplicate,
    onArchive,
    onActivate,
    onExportPdf,
    onPrivacy,
    onDelete,
  } = props;

  const t = useDict(PLANNING_DICTIONARIES).seasons;

  const countSummary =
    activeCount > 0
      ? interpolate(t.count_summary, { count: totalCount, active: activeCount })
      : interpolate(t.count_summary_no_active, { count: totalCount });

  const isFiltering = query.trim().length > 0 || athleteFilter.length > 0;

  return (
    <div className="-mx-4 -my-5 min-h-full bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6">
      <div className="tv-fade-up flex flex-col gap-5" data-page-id="PAGE-R013-Seasons">
        {/* Toolbar: título + conteo · buscador · filtro de atletas · Nueva temporada */}
        <header className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-1">
            <Text as="h1" family="display" size="2xl" weight="bold" tone="strong">
              {t.title}
            </Text>
            <Text as="p" size="xs" tone="muted">
              {countSummary}
            </Text>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-full sm:w-64">
              <Input
                type="search"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder={t.search_placeholder}
                aria-label={t.search_label}
                iconLeft={<Icon name="search" size={16} />}
              />
            </div>

            <AthleteFilter
              options={athleteOptions}
              value={athleteFilter}
              label={t.filter_athlete_label}
              allLabel={t.filter_all_athletes}
              onChange={onAthleteFilterChange}
            />

            <Button
              eventId="planning.season.create"
              variant="primary"
              size="md"
              iconLeft={<Icon name="plus" size={16} />}
              onClick={onNew}
            >
              {t.new_season}
            </Button>
          </div>
        </header>

        {hasActionError ? (
          <div
            role="alert"
            className="rounded-[var(--radius-md)] border border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)] px-4 py-3"
          >
            <Text as="p" size="sm" tone="danger">
              {t.action_error}
            </Text>
          </div>
        ) : null}

        {loading ? (
          <SeasonsTableSkeleton />
        ) : error ? (
          <ErrorPanel message={t.load_error} />
        ) : rows.length === 0 ? (
          <EmptyState
            title={isFiltering ? t.empty_search_title : t.empty_title}
            body={isFiltering ? t.empty_search_body : t.empty_body}
            showCta={!isFiltering}
            ctaLabel={t.new_season}
            onNew={onNew}
          />
        ) : (
          <SeasonsTable
            t={t}
            rows={rows}
            totalCount={totalCount}
            actionPending={actionPending}
            onOpen={onOpen}
            onEdit={onEdit}
            onDuplicate={onDuplicate}
            onArchive={onArchive}
            onActivate={onActivate}
            onExportPdf={onExportPdf}
            onPrivacy={onPrivacy}
            onDelete={onDelete}
          />
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Tabla de temporadas (Figma 16114:8422)
// ─────────────────────────────────────────────────────────────────────────────

function SeasonsTable({
  t,
  rows,
  totalCount,
  actionPending,
  onOpen,
  onEdit,
  onDuplicate,
  onArchive,
  onActivate,
  onExportPdf,
  onPrivacy,
  onDelete,
}: {
  t: SeasonsDict;
  rows: ReadonlyArray<SeasonRow>;
  totalCount: number;
  actionPending: boolean;
  onOpen: (id: string) => void;
  onEdit: (id: string) => void;
  onDuplicate: (id: string) => void;
  onArchive: (id: string) => void;
  onActivate: (id: string) => void;
  onExportPdf?: (id: string) => void;
  onPrivacy: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const headClass =
    'font-semibold uppercase text-2xs tracking-[0.5px] text-[color:var(--color-text-muted)]';

  return (
    <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]">
      {/* Scroll horizontal en pantallas estrechas: la tabla mantiene su grid. */}
      <div className="overflow-x-auto">
        {/* 1120px, no 840: las columnas fijas suman 744 + 96 de gaps + 40 de
				    padding = 880, así que con 840 la columna TEMPORADA (flex-1
				    min-w-0) se quedaba en 0 px y su texto se montaba encima de
				    ATLETA. Medido a 360 px: ancho 0. Con 1120 le quedan 240. */}
        <div className="min-w-[1120px]">
          {/* Cabecera de columnas */}
          <div className="flex h-10 items-center gap-4 px-5">
            <div className={cn('flex-1 min-w-0', headClass)}>{t.col_season}</div>
            <div className={cn('w-[200px] shrink-0', headClass)}>{t.col_athlete}</div>
            <div className={cn('w-[180px] shrink-0', headClass)}>{t.col_dates}</div>
            <div className={cn('w-[80px] shrink-0', headClass)}>{t.col_duration}</div>
            <div className={cn('w-[120px] shrink-0', headClass)}>{t.col_model}</div>
            <div className={cn('w-[120px] shrink-0', headClass)}>{t.col_status}</div>
            <div className="w-[44px] shrink-0" />
          </div>

          <Divider />

          {rows.map((row, index) => (
            <div key={row.id}>
              <SeasonsRow
                t={t}
                row={row}
                actionPending={actionPending}
                onOpen={onOpen}
                onEdit={onEdit}
                onDuplicate={onDuplicate}
                onArchive={onArchive}
                onActivate={onActivate}
                onExportPdf={onExportPdf}
                onPrivacy={onPrivacy}
                onDelete={onDelete}
              />
              {index < rows.length - 1 ? <Divider /> : null}
            </div>
          ))}
        </div>
      </div>

      <Divider />

      {/* Footer: paginación. El listado es de una página por ahora (sin server-paging). */}
      <div className="flex h-10 items-center justify-between px-5">
        <Text as="span" size="xs" tone="muted">
          {interpolate(t.pagination_showing, {
            shown: rows.length,
            total: totalCount,
          })}
        </Text>
        <div className="flex items-center gap-1">
          <Button
            eventId="planning.season.row_menu.open"
            variant="ghost"
            size="sm"
            aria-label={t.page_prev}
            disabled
            className="h-7 w-7 px-0"
          >
            <Icon name="chevron-right" size={16} className="rotate-180" />
          </Button>
          <Text as="span" size="xs" tone="strong" className="tabular-nums">
            1
          </Text>
          <Button
            eventId="planning.season.row_menu.open"
            variant="ghost"
            size="sm"
            aria-label={t.page_next}
            disabled
            className="h-7 w-7 px-0"
          >
            <Icon name="chevron-right" size={16} />
          </Button>
        </div>
      </div>
    </div>
  );
}

function SeasonsRow({
  t,
  row,
  actionPending,
  onOpen,
  onEdit,
  onDuplicate,
  onArchive,
  onActivate,
  onExportPdf,
  onPrivacy,
  onDelete,
}: {
  t: SeasonsDict;
  row: SeasonRow;
  actionPending: boolean;
  onOpen: (id: string) => void;
  onEdit: (id: string) => void;
  onDuplicate: (id: string) => void;
  onArchive: (id: string) => void;
  onActivate: (id: string) => void;
  onExportPdf?: (id: string) => void;
  onPrivacy: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const cellText = 'text-sm text-[color:var(--color-text)]';
  const cellMuted = 'text-sm text-[color:var(--color-text-muted)]';

  return (
    <div className="group/row flex h-[68px] items-center gap-4 px-5 transition-colors hover:bg-[color:var(--color-surface-muted)]">
      {/* TEMPORADA — clicable: abre el detalle */}
      <button
        type="button"
        onClick={() => onOpen(row.id)}
        className="flex min-w-0 flex-1 flex-col items-start gap-0.5 rounded-[var(--radius-sm)] py-1 text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
      >
        <span className="truncate text-sm font-semibold text-[color:var(--color-text-strong)] group-hover/row:underline">
          {row.name}
        </span>
        {row.subtitle ? (
          <span className="truncate text-xs text-[color:var(--color-text-muted)]">
            {row.subtitle}
          </span>
        ) : null}
      </button>

      {/* ATLETA */}
      <div className="flex w-[200px] shrink-0 items-center gap-2">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]">
          <Icon name={row.athleteName ? 'profile' : 'users'} size={13} />
        </span>
        <span className={cn('truncate', row.athleteName ? cellText : cellMuted)}>
          {row.athleteName ?? t.no_athlete}
        </span>
      </div>

      {/* FECHAS */}
      <div className="w-[180px] shrink-0">
        <span className={cn('truncate', cellMuted)}>{row.dateRange}</span>
      </div>

      {/* DURACIÓN */}
      <div className="w-[80px] shrink-0">
        <span className={cellText}>
          {typeof row.durationWeeks === 'number'
            ? `${row.durationWeeks} ${t.duration_weeks_suffix}`
            : '—'}
        </span>
      </div>

      {/* MODELO */}
      <div className="w-[120px] shrink-0">
        <span className={cn('truncate', cellMuted)}>
          {row.model ? modelLabel(t, row.model) : '—'}
        </span>
      </div>

      {/* ESTADO */}
      <div className="w-[120px] shrink-0">
        {row.status ? <StatusBadge status={row.status} label={statusLabel(t, row.status)} /> : null}
      </div>

      {/* MENÚ DE FILA */}
      <div className="flex w-[44px] shrink-0 items-center justify-end">
        <RowMenu
          t={t}
          id={row.id}
          status={row.status}
          disabled={actionPending}
          onEdit={onEdit}
          onDuplicate={onDuplicate}
          onArchive={onArchive}
          onActivate={onActivate}
          onExportPdf={onExportPdf}
          onPrivacy={onPrivacy}
          onDelete={onDelete}
        />
      </div>
    </div>
  );
}

// Badge de estado por color de token (no Pill: el diseño es sentence-case, no uppercase).
function StatusBadge({ status, label }: { status: PlanningStatus; label: string }) {
  const base =
    'inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border px-2.5 py-1 text-2xs font-semibold leading-none whitespace-nowrap';

  if (status === 'activa') {
    return (
      <span
        role="status"
        className={cn(
          base,
          'border-[color:var(--color-primary)] bg-[color:var(--color-accent-soft)] text-[color:var(--color-text-strong)]',
        )}
      >
        <span className="size-1.5 rounded-full bg-[color:var(--color-primary)]" aria-hidden />
        {label}
      </span>
    );
  }
  if (status === 'completada') {
    return (
      <span
        role="status"
        className={cn(base, 'border-transparent bg-[color:var(--color-text-strong)] text-white')}
      >
        {label}
      </span>
    );
  }
  if (status === 'archivada') {
    return (
      <span
        role="status"
        className={cn(
          base,
          'border-[color:var(--color-border)] bg-transparent text-[color:var(--color-text-muted)]',
        )}
      >
        {label}
      </span>
    );
  }
  // borrador
  return (
    <span
      role="status"
      className={cn(
        base,
        'border-transparent bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]',
      )}
    >
      {label}
    </span>
  );
}

// Menú contextual de fila (Figma 16121:8766): Activar (solo borradores) ·
// Editar · Duplicar · Archivar · Exportar PDF · Privacidad · (sep) · Eliminar.
function RowMenu({
  t,
  id,
  status,
  disabled,
  onEdit,
  onDuplicate,
  onArchive,
  onActivate,
  onExportPdf,
  onPrivacy,
  onDelete,
}: {
  t: SeasonsDict;
  id: string;
  status?: PlanningStatus;
  disabled: boolean;
  onEdit: (id: string) => void;
  onDuplicate: (id: string) => void;
  onArchive: (id: string) => void;
  onActivate: (id: string) => void;
  onExportPdf?: (id: string) => void;
  onPrivacy: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  // `const` para que el estrechamiento del opcional sobreviva dentro del onClick
  // (TypeScript no conserva el narrowing de un PARÁMETRO dentro de un closure).
  const exportPdf = onExportPdf;

  const run = (fn: (id: string) => void) => {
    setOpen(false);
    fn(id);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          eventId="planning.season.row_menu.open"
          variant="ghost"
          size="sm"
          aria-label={t.row_actions_label}
          aria-haspopup="menu"
          disabled={disabled}
          className="h-8 w-8 px-0 text-[color:var(--color-text-muted)]"
        >
          <Icon name="more" size={16} />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={4} className="w-[200px] p-1.5">
        <div role="menu" className="flex flex-col">
          {/* Una temporada NACE en borrador y el inicio solo pinta la que esté
					    en activa. Esta es la única entrada del producto que la activa. */}
          {status === 'borrador' ? (
            <MenuItem icon="play" onClick={() => run(onActivate)}>
              {t.action_activate}
            </MenuItem>
          ) : null}
          <MenuItem icon="profile" onClick={() => run(onEdit)}>
            {t.action_edit}
          </MenuItem>
          <MenuItem icon="library" onClick={() => run(onDuplicate)}>
            {t.action_duplicate}
          </MenuItem>
          <MenuItem icon="download" onClick={() => run(onArchive)}>
            {t.action_archive}
          </MenuItem>
          {/* Sin handler no hay entrada: no existe endpoint de exportación y un
					    botón que no exporta nada es peor que no tenerlo. */}
          {exportPdf ? (
            <MenuItem icon="report" onClick={() => run(exportPdf)}>
              {t.action_export_pdf}
            </MenuItem>
          ) : null}
          {/* Privacidad: propiedad de la temporada, no un sitio donde se trabaja. Estaba
              en el sub-nav de arriba, ocupando un hueco del camino diario. */}
          <MenuItem icon="privacy" onClick={() => run(onPrivacy)}>
            {t.action_privacy}
          </MenuItem>
          <div className="my-1 h-px bg-[color:var(--color-border-soft)]" />
          <MenuItem icon="x" danger onClick={() => run(onDelete)}>
            {t.action_delete}
          </MenuItem>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function MenuItem({
  icon,
  danger,
  onClick,
  children,
}: {
  icon: string;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cn(
        'flex items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 py-2 text-left text-sm outline-none transition-colors',
        'hover:bg-[color:var(--color-surface-muted)] focus-visible:bg-[color:var(--color-surface-muted)]',
        danger ? 'text-[color:var(--color-danger-strong)]' : 'text-[color:var(--color-text)]',
      )}
    >
      <Icon name={icon} size={15} className="shrink-0" />
      <span className="truncate">{children}</span>
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Filtro de atletas (popover) — Figma "Todos los atletas" ▾
// ─────────────────────────────────────────────────────────────────────────────

function AthleteFilter({
  options,
  value,
  label,
  allLabel,
  onChange,
}: {
  options: ReadonlyArray<{ id: string; label: string }>;
  value: string;
  label: string;
  allLabel: string;
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.id === value)?.label ?? allLabel;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          eventId="planning.season.filter_athlete"
          variant="secondary"
          size="md"
          iconLeft={<Icon name="users" size={15} />}
          iconRight={<Icon name="chevron-right" size={13} className="rotate-90" />}
          aria-label={label}
          aria-haspopup="listbox"
          className="normal-case tracking-normal"
        >
          <span className="truncate">{current}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={4} className="w-[220px] p-1.5">
        <ul aria-label={label} className="flex flex-col">
          {[{ id: '', label: allLabel }, ...options].map((option) => {
            const selected = option.id === value;
            return (
              <li key={option.id || '__all'} aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(option.id);
                    setOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 text-left text-sm outline-none transition-colors',
                    'hover:bg-[color:var(--color-surface-muted)] focus-visible:bg-[color:var(--color-surface-muted)]',
                    selected
                      ? 'font-semibold text-[color:var(--color-text-strong)]'
                      : 'text-[color:var(--color-text)]',
                  )}
                >
                  <Icon
                    name="check"
                    size={14}
                    className={cn('shrink-0', selected ? 'opacity-100' : 'opacity-0')}
                  />
                  <span className="truncate">{option.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Estados auxiliares: vacío, error, skeleton
// ─────────────────────────────────────────────────────────────────────────────

function EmptyState({
  title,
  body,
  showCta,
  ctaLabel,
  onNew,
}: {
  title: string;
  body: string;
  showCta: boolean;
  ctaLabel: string;
  onNew: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-6 pb-20 pt-[72px] text-center">
      <span className="flex size-24 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]">
        <Icon name="seasons" size={38} />
      </span>
      <Text as="h2" family="display" size="lg" weight="bold" tone="strong">
        {title}
      </Text>
      <Text as="p" size="sm" tone="muted" className="max-w-md">
        {body}
      </Text>
      {showCta ? (
        <Button
          eventId="planning.season.create"
          variant="primary"
          size="md"
          iconLeft={<Icon name="plus" size={16} />}
          onClick={onNew}
          className="mt-1"
        >
          {ctaLabel}
        </Button>
      ) : null}
    </div>
  );
}

function ErrorPanel({ message }: { message: string }) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-6 py-12 text-center">
      <Text as="p" size="sm" tone="danger">
        {message}
      </Text>
    </div>
  );
}

function SeasonsTableSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]"
    >
      <div className="h-10 border-b border-[color:var(--color-border-soft)]" />
      {[0, 1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className="flex h-[68px] items-center gap-4 border-b border-[color:var(--color-border-soft)] px-5 last:border-b-0"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="h-4 w-[180px]" />
          <Skeleton className="h-4 w-[160px]" />
          <Skeleton className="h-4 w-12" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-6 w-20 rounded-[var(--radius-pill)]" />
          <Skeleton className="size-6 rounded-full" />
        </div>
      ))}
    </div>
  );
}

function Divider() {
  return <div className="h-px w-full bg-[color:var(--color-border-soft)]" aria-hidden />;
}
