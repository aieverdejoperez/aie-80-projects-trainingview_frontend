export class BackofficeApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'BackofficeApiError';
    this.status = status;
  }
}

export function isBackofficeApiError(error: unknown): error is BackofficeApiError {
  return error instanceof BackofficeApiError;
}

export async function readBackofficeJson<T>(
  response: Response,
  fallbackMessage: string,
  forbiddenMessage?: string,
): Promise<T> {
  const body = await response.json().catch(() => null);

  if (response.status >= 400) {
    throw new BackofficeApiError(
      response.status === 403 && forbiddenMessage ? forbiddenMessage : fallbackMessage,
      response.status,
    );
  }

  return body as T;
}
