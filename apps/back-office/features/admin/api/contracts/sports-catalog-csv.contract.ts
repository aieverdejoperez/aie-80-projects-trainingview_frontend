import { apiClient } from '@shared/api';
import { z } from 'zod';

const GROUP = 'backoffice/sports-catalog';

export type SportsCatalogCsvEntity =
  | 'sport'
  | 'discipline'
  | 'exercise'
  | 'metric'
  | 'factor'
  | 'category';

const CATALOG_TYPE_BY_ENTITY: Record<SportsCatalogCsvEntity, string> = {
  sport: 'sports',
  discipline: 'disciplines',
  exercise: 'exercises',
  metric: 'metrics',
  factor: 'factors',
  category: 'training-factor-categories',
};

const TRANSLATION_TYPE_BY_ENTITY: Record<SportsCatalogCsvEntity, string> = {
  sport: 'sports',
  discipline: 'disciplines',
  exercise: 'exercises',
  metric: 'metrics',
  factor: 'factors',
  category: 'training-factor-categories',
};

export const CatalogRowErrorSchema = z
  .object({
    sheetName: z.string(),
    rowNumber: z.number().int(),
    columnName: z.string(),
    message: z.string(),
    value: z.string().nullable().optional(),
  })
  .passthrough();

export const CatalogImportSheetSchema = z
  .object({
    sheetName: z.string(),
    totalRows: z.number().int(),
    createdRows: z.number().int(),
    updatedRows: z.number().int(),
    failedRows: z.number().int(),
    errors: z.array(CatalogRowErrorSchema),
  })
  .passthrough();

export const CatalogWorkbookImportResultSchema = z
  .object({
    sheets: z.array(CatalogImportSheetSchema),
  })
  .passthrough();

export type CatalogWorkbookImportResult = z.infer<typeof CatalogWorkbookImportResultSchema>;

export const TranslationCsvImportErrorSchema = z
  .object({
    errorCode: z.string(),
    errorMessage: z.string(),
    missingLocales: z.array(z.string()).nullable().optional(),
  })
  .passthrough();

export const TranslationCsvExportErrorSchema = TranslationCsvImportErrorSchema;

interface FileDownload {
  fileName: string;
  blob: Blob;
}

function entityPath(entity: SportsCatalogCsvEntity): string {
  return CATALOG_TYPE_BY_ENTITY[entity];
}

function translationEntityPath(entity: SportsCatalogCsvEntity): string {
  return TRANSLATION_TYPE_BY_ENTITY[entity];
}

function extractFileName(contentDisposition: string | null, fallback: string): string {
  if (!contentDisposition) return fallback;
  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    return decodeURIComponent(utf8Match[1]);
  }
  const plainMatch = contentDisposition.match(/filename="?([^";]+)"?/i);
  return plainMatch?.[1] ?? fallback;
}

async function readDownload(response: Response, fallbackFileName: string): Promise<FileDownload> {
  if (!response.ok) {
    throw await readJsonError(response);
  }
  return {
    blob: await response.blob(),
    fileName: extractFileName(response.headers.get('content-disposition'), fallbackFileName),
  };
}

async function readJsonError(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return { status: response.status, statusText: response.statusText };
  }
}

export async function downloadCatalogTemplate(
  entity: SportsCatalogCsvEntity,
): Promise<FileDownload> {
  const response = await apiClient.get(`${GROUP}/catalog-templates/${entityPath(entity)}`, {
    throwHttpErrors: false,
  });
  return readDownload(response, `${entityPath(entity)}.csv`);
}

export async function exportCatalogCsv(entity: SportsCatalogCsvEntity): Promise<FileDownload> {
  const response = await apiClient.get(`${GROUP}/catalog-exports/${entityPath(entity)}`, {
    throwHttpErrors: false,
  });
  return readDownload(response, `${entityPath(entity)}.csv`);
}

export async function importCatalogCsv(
  entity: SportsCatalogCsvEntity,
  file: File,
): Promise<CatalogWorkbookImportResult> {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post(`${GROUP}/catalog-imports/${entityPath(entity)}`, {
    body: formData,
    throwHttpErrors: false,
  });
  if (!response.ok) {
    throw await readJsonError(response);
  }
  return CatalogWorkbookImportResultSchema.parse(await response.json());
}

export async function exportCatalogTranslationsCsv(
  entity: SportsCatalogCsvEntity,
  locales?: string[],
): Promise<FileDownload> {
  const search = new URLSearchParams();
  if (locales) {
    for (const locale of locales) {
      search.append('locales', locale);
    }
  }
  const suffix = search.toString() ? `?${search.toString()}` : '';
  const response = await apiClient.get(
    `${GROUP}/${translationEntityPath(entity)}/translations/export${suffix}`,
    { throwHttpErrors: false },
  );
  return readDownload(response, `${translationEntityPath(entity)}_translations.csv`);
}

export async function importCatalogTranslationsCsv(
  entity: SportsCatalogCsvEntity,
  file: File,
): Promise<CatalogWorkbookImportResult> {
  const formData = new FormData();
  formData.append('file', file);
  const route = `${GROUP}/${translationEntityPath(entity)}/translations/import`;
  const response = await apiClient.post(route, {
    body: formData,
    throwHttpErrors: false,
  });
  if (!response.ok) {
    throw await readJsonError(response);
  }
  return CatalogWorkbookImportResultSchema.parse(await response.json());
}
