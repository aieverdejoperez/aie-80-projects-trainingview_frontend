'use client';

import { Button, Input } from '@/shared/ui';
import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useMemo, useState } from 'react';

export interface TemplateApplyTarget {
  id: string;
  name: string;
  durationDays: number;
}

export interface TemplateSeasonOption {
  id: string;
  name: string;
  startDate: string;
  /** `null` = temporada ABIERTA (sin fin). Cualquier plantilla cabe en ella. */
  endDate: string | null;
}

/**
 * Días que dura la temporada, o `Infinity` si está abierta: una temporada sin fin no puede
 * quedarse corta para ninguna plantilla.
 */
function seasonCapacityDays(season: TemplateSeasonOption): number {
  return season.endDate === null
    ? Number.POSITIVE_INFINITY
    : inclusiveDays(season.startDate, season.endDate);
}

interface TemplateApplyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template: TemplateApplyTarget | null;
  seasons: TemplateSeasonOption[];
  pending: boolean;
  onApply: (templateId: string, seasonId: string, startDate: string, planName: string) => void;
}

function addDays(value: string, days: number) {
  const date = new Date(`${value}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function inclusiveDays(start: string, end: string) {
  const from = new Date(`${start}T12:00:00Z`).getTime();
  const to = new Date(`${end}T12:00:00Z`).getTime();
  return Math.floor((to - from) / 86400000) + 1;
}

export function TemplateApplyDialog({
  open,
  onOpenChange,
  template,
  seasons,
  pending,
  onApply,
}: TemplateApplyDialogProps) {
  const [seasonId, setSeasonId] = useState('');
  const selectedSeason = seasons.find((season) => season.id === seasonId) ?? null;
  const compatibleSeasons = useMemo(
    () => seasons.filter((season) => seasonCapacityDays(season) >= (template?.durationDays ?? 0)),
    [seasons, template?.durationDays],
  );
  const [startDate, setStartDate] = useState('');
  const [planName, setPlanName] = useState('');
  // Último día en que puede arrancar la plantilla sin salirse de la temporada. En una
  // temporada ABIERTA no hay tope: la plantilla puede empezar cuando sea.
  const latestStart =
    selectedSeason && template && selectedSeason.endDate !== null
      ? addDays(selectedSeason.endDate, -(template.durationDays - 1))
      : '';

  useEffect(() => {
    if (!open) return;
    const firstCompatible = compatibleSeasons[0] ?? null;
    setSeasonId(firstCompatible?.id ?? '');
    setStartDate(firstCompatible?.startDate ?? '');
    setPlanName(template?.name ?? '');
  }, [compatibleSeasons, open, template?.name]);

  useEffect(() => {
    if (!selectedSeason || !template) return;
    setStartDate((current) =>
      current && current >= selectedSeason.startDate && (!latestStart || current <= latestStart)
        ? current
        : selectedSeason.startDate,
    );
  }, [latestStart, selectedSeason, template]);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/45 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,560px)] -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-lg)]">
          <Dialog.Title className="text-xl font-semibold text-[color:var(--color-text-strong)]">
            Aplicar plantilla
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-[color:var(--color-text-muted)]">
            {template
              ? `${template.name} · ${template.durationDays} días`
              : 'Selecciona una plantilla'}
          </Dialog.Description>

          <div className="mt-5 space-y-4">
            <label className="block text-sm font-medium text-[color:var(--color-text)]">
              Temporada destino
              <select
                value={seasonId}
                onChange={(event) => setSeasonId(event.target.value)}
                className="mt-1.5 w-full rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-sm"
              >
                <option value="">Selecciona una temporada</option>
                {seasons.map((season) => {
                  const compatible = seasonCapacityDays(season) >= (template?.durationDays ?? 0);
                  return (
                    <option key={season.id} value={season.id} disabled={!compatible}>
                      {compatible ? '' : 'No compatible · '}
                      {season.name} ({season.startDate} → {season.endDate ?? 'sin fin'})
                    </option>
                  );
                })}
              </select>
            </label>

            {selectedSeason && template ? (
              <label className="block text-sm font-medium text-[color:var(--color-text)]">
                Nombre de la planificación
                <Input
                  value={planName}
                  onChange={(event) => setPlanName(event.target.value)}
                  placeholder={template.name}
                  className="mt-1.5 rounded-[var(--radius-md)] bg-[color:var(--color-surface)] px-3 py-2 text-sm"
                />
              </label>
            ) : null}

            {selectedSeason && template ? (
              <label className="block text-sm font-medium text-[color:var(--color-text)]">
                Día de inicio
                <Input
                  type="date"
                  value={startDate}
                  min={selectedSeason.startDate}
                  max={latestStart}
                  onChange={(event) => setStartDate(event.target.value)}
                  className="mt-1.5 rounded-[var(--radius-md)] bg-[color:var(--color-surface)] px-3 py-2 text-sm"
                />
                <span className="mt-1 block text-xs font-normal text-[color:var(--color-text-muted)]">
                  {selectedSeason.endDate
                    ? `La plantilla terminará como máximo el ${selectedSeason.endDate}.`
                    : 'La temporada no tiene fecha de fin: la plantilla cabe entera.'}
                </span>
              </label>
            ) : null}
          </div>

          <div className="mt-6 flex justify-end gap-2">
            <Dialog.Close asChild>
              <Button eventId="planning.library.open" variant="secondary" size="sm">
                Cancelar
              </Button>
            </Dialog.Close>
            <Button
              eventId="planning.library.open"
              variant="primary"
              size="sm"
              disabled={!template || !selectedSeason || !startDate || !planName.trim() || pending}
              onClick={() =>
                template &&
                selectedSeason &&
                onApply(template.id, selectedSeason.id, startDate, planName.trim())
              }
            >
              {pending ? 'Aplicando...' : 'Aplicar plantilla'}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
