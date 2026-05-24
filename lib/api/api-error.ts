export type ApiErrorKind = 'business' | 'validation' | 'problem' | 'network';

export type ApiFieldErrors = Record<string, string[]>;

export type NormalizedApiError = Error & {
  code: string;
  status?: number;
  kind: ApiErrorKind;
  fieldErrors?: ApiFieldErrors;
  details?: unknown;
  title?: string;
  retryAfterSeconds?: number;
};

function isHttpError(error: unknown): error is { response: Response } {
  return typeof error === 'object' && error !== null && 'response' in error;
}

async function readResponseJson(response: Response): Promise<unknown> {
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('json')) {
    return undefined;
  }

  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

function toStringArray(value: unknown): string[] {
  if (typeof value === 'string') {
    return [value];
  }

  if (Array.isArray(value)) {
    return value.flatMap((item) => (typeof item === 'string' ? [item] : []));
  }

  return [];
}

function extractFieldErrors(value: unknown): ApiFieldErrors | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return undefined;
  }

  const entries = Object.entries(value as Record<string, unknown>);
  const fieldErrors: ApiFieldErrors = {};

  for (const [key, raw] of entries) {
    const messages = toStringArray(raw);
    if (messages.length > 0) {
      fieldErrors[key] = messages;
    }
  }

  return Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined;
}

function firstString(...values: Array<unknown>): string | undefined {
  for (const value of values) {
    if (typeof value === 'string' && value.trim().length > 0) {
      return value;
    }
  }

  return undefined;
}

function createError(message: string): NormalizedApiError {
  const error = new Error(message) as NormalizedApiError;
  error.code = 'request_failed';
  error.kind = 'network';
  return error;
}

export async function normalizeApiError(
  error: unknown,
  fallbackMessage = 'No hemos podido completar la operación.',
): Promise<NormalizedApiError> {
  if (!isHttpError(error)) {
    if (error instanceof Error) {
      const normalized = error as NormalizedApiError;
      normalized.code ??= 'request_failed';
      normalized.kind ??= 'network';
      return normalized;
    }

    return createError(fallbackMessage);
  }

  const response = error.response;
  const body = await readResponseJson(response);
  const parsedBody =
    body && typeof body === 'object' ? (body as Record<string, unknown>) : undefined;
  const status = response.status;
  const rawStatus = parsedBody?.status;
  const bodyStatus =
    typeof rawStatus === 'number' && Number.isFinite(rawStatus) ? rawStatus : undefined;
  const fieldErrors = extractFieldErrors(parsedBody?.errors);
  const hasProblemDetails = Boolean(parsedBody?.title || parsedBody?.detail || parsedBody?.errors);
  const rawRetryAfterSeconds = parsedBody?.retry_after_seconds ?? parsedBody?.retryAfterSeconds;
  const retryAfterSeconds =
    typeof rawRetryAfterSeconds === 'number' && Number.isFinite(rawRetryAfterSeconds)
      ? rawRetryAfterSeconds
      : undefined;
  const code =
    firstString(
      parsedBody?.errorCode,
      parsedBody?.error_code,
      parsedBody?.error,
      parsedBody?.code,
      parsedBody?.reason,
    ) ??
    (fieldErrors ? 'validation_error' : hasProblemDetails ? `problem_${status}` : `http_${status}`);
  const title = firstString(parsedBody?.title, parsedBody?.message, parsedBody?.errorMessage);
  const detail = firstString(parsedBody?.detail);

  const normalized = new Error(
    fieldErrors ? (title ?? 'Hay errores de validación.') : (detail ?? title ?? fallbackMessage),
  ) as NormalizedApiError;

  normalized.code = code;
  normalized.status = bodyStatus ?? status;
  normalized.kind = fieldErrors ? 'validation' : hasProblemDetails ? 'problem' : 'business';
  normalized.fieldErrors = fieldErrors;
  normalized.details = parsedBody;
  normalized.title = title;
  normalized.retryAfterSeconds = retryAfterSeconds;
  return normalized;
}
