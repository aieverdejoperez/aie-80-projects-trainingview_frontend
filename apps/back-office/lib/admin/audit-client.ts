'use client';

import {
  type AdminAuditEmitRequest,
  type AdminAuditSeverity,
  adminAuditEmitRequest,
} from '@/features/admin/api/contracts/audit.contract';

// Audit emitter cliente · best-effort fire-and-forget.
// Cada mutation admin debe llamar a emitAudit(...) tras success.
// SERVER-SIDE replica (no se confía en cliente); este client solo:
//  - Da trace UX (toast con ID)
//  - Permite test E2E verificar que el llamado se hace
//  - Captura timing client-side para debugging
//
// Detalle: R025_BACKOFFICE_SPEC.md §5 · §6.3 patterns interacción.

interface EmitAuditParams {
  action: string;
  entity: { type: string; id: string };
  severity?: AdminAuditSeverity;
  before?: unknown;
  after?: unknown;
  reason?: string;
}

/** Emite evento de auditoría. Best-effort: errores NO rompen el flow del caller. */
export async function emitAudit(params: EmitAuditParams): Promise<string | null> {
  const body: AdminAuditEmitRequest = {
    action: params.action,
    entity: params.entity,
    severity: params.severity ?? 'INFO',
    before: params.before,
    after: params.after,
    reason: params.reason,
  };
  try {
    const response = await adminAuditEmitRequest(body);
    // M2 (TV-675, audit 2026-05-21): no se loguea response.audit_id a consola
    // (identificador sensible de pista de auditoría). Antes había un console.info aquí.
    return response.audit_id;
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[audit] failed', body.action, err);
    }
    return null;
  }
}
