'use client';

import {
  type SportsCatalogCsvEntity,
  exportCatalogCsv,
  exportCatalogTranslationsCsv,
  importCatalogCsv,
  importCatalogTranslationsCsv,
} from '@/features/admin/api/contracts/sports-catalog-csv.contract';
import { logError } from '@/lib/log-error';
import { Icon } from '@shared/ui';
import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';

interface SportsCatalogCsvActionsProps {
  entity: SportsCatalogCsvEntity;
  mode: 'catalog' | 'translations';
  localeCodes?: string[];
  onCompleted?: () => void;
  compact?: boolean;
}

type ActionKind = 'export' | 'import';

export function SportsCatalogCsvActions({
  entity,
  mode,
  localeCodes,
  onCompleted,
  compact = false,
}: SportsCatalogCsvActionsProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState<ActionKind | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function downloadFile(action: ActionKind) {
    setBusy(action);
    setMessage(null);
    try {
      const result =
        mode === 'translations'
          ? await exportCatalogTranslationsCsv(entity, localeCodes)
          : await exportCatalogCsv(entity);

      const url = URL.createObjectURL(result.blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = result.fileName;
      anchor.click();
      URL.revokeObjectURL(url);
      setMessage('Archivo descargado.');
    } catch (err) {
      logError('sports-catalog-csv-actions-download', err);
      setMessage(err instanceof Error ? err.message : 'No se pudo descargar el CSV.');
    } finally {
      setBusy(null);
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';
    if (!file) return;

    setBusy('import');
    setMessage(null);
    try {
      const workbook =
        mode === 'translations'
          ? await importCatalogTranslationsCsv(entity, file)
          : await importCatalogCsv(entity, file);

      const totals = workbook.sheets.reduce(
        (acc, sheet) => {
          acc.totalRows += sheet.totalRows;
          acc.createdRows += sheet.createdRows;
          acc.updatedRows += sheet.updatedRows;
          acc.failedRows += sheet.failedRows;
          return acc;
        },
        { totalRows: 0, createdRows: 0, updatedRows: 0, failedRows: 0 },
      );
      setMessage(
        `Importación completada: ${totals.createdRows} creadas, ${totals.updatedRows} actualizadas, ${totals.failedRows} con errores.`,
      );
      await onCompleted?.();
    } catch (err) {
      logError('sports-catalog-csv-actions-import', err);
      setMessage(err instanceof Error ? err.message : 'No se pudo importar el CSV.');
    } finally {
      setBusy(null);
    }
  }

  const buttonBase =
    'inline-flex h-8 items-center gap-1.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[11px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-50';

  return (
    <div className={compact ? 'flex flex-col gap-2' : 'flex flex-col gap-2'}>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void downloadFile('export')}
          disabled={busy !== null}
          className={buttonBase}
        >
          <Icon name="download" size={11} strokeWidth={2.25} />
          {mode === 'translations' ? 'Exportar traducciones' : 'Exportar CSV'}
        </button>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy !== null}
          className={buttonBase}
        >
          <Icon name="plus" size={11} strokeWidth={2.25} />
          {busy === 'import'
            ? 'Importando...'
            : mode === 'translations'
              ? 'Importar traducciones'
              : 'Importar CSV'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(event) => void handleFileChange(event)}
        />
      </div>
      {message && (
        <div className="text-[11.5px] text-[color:var(--color-text-muted)]">{message}</div>
      )}
    </div>
  );
}
