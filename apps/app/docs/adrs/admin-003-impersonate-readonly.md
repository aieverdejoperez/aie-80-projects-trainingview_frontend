# ADR admin-003 · Impersonate read-only 30min + 2FA mandatory + audit trail

**Status:** Accepted · 2026-05-04
**Deciders:** Carles Siles (CTO Frontend), Pedro González (Backend), Compliance pending

## Contexto

PRD §22.3 línea 8382: "Impersonation: solo view-as (lectura)." Q&A old línea 30086: permiso `impersonate_view` solo. Q&A old línea 23086: trazabilidad obligatoria con `actor_user_id` + `target_user_id` separados.

Sin impersonate los admins no pueden diagnosticar bugs reportados ni reproducir flows fallidos. Sin restricciones cae en abuso (admin actúa como usuario sin trazabilidad). Equilibrio: impersonate read-only con audit fuerte.

## Decisión

**Reglas vinculantes:**

1. **Read-only siempre.** Token JWT impersonate scope claim `view_only`. Backend rechaza CUALQUIER mutation con este token → respuesta `403 forbidden_impersonation_writes`.
2. **TTL 30 minutos máximo.** Auto-expira. Renovable con nuevo step-up 2FA.
3. **2FA step-up mandatorio antes de impersonar.** Cookie `tv_admin_step_up_action` TTL 5min necesaria al iniciar impersonate. Sin ella → redirect `/admin/login/2fa?stepUp=action`.
4. **Audit log emitido en 3 eventos:**
   - `admin.impersonate.start` con `{actor_user_id, target_user_id, reason, ip, user_agent, expires_at}`
   - `admin.impersonate.access` cada navegación con `{actor_user_id, target_user_id, path, timestamp}` (rate-limited 1/path/min para no saturar)
   - `admin.impersonate.end` con `{actor_user_id, target_user_id, duration_seconds, end_reason: 'manual'|'expired'|'logout'}`
5. **Banner persistente.** Componente `AdminImpersonateBanner` sticky top, color `var(--color-error)`, texto "Impersonando: {target.email} · ⏱ {countdown 30:00}", botón "Salir".
6. **Bloqueo dual.** Banner + watermark esquina inferior derecha tipo `IMPERSONATING (DEV)` para evitar confusión visual.
7. **Permisos por sub-rol:**
   - `media_ops` → impersonate solo cuentas con `role IN ('advertiser')`
   - `partner_ops` → impersonate solo cuentas con `role IN ('distributor')`
   - `sales_internal` → impersonate solo cuentas en `portal_team_members.managed_account_ids`
   - `platform_admin` / `super_admin` → impersonate cualquier cuenta excepto `super_admin`
8. **Prohibido impersonar super_admin.** Backend hard-block. Si necesario debug super_admin → DB query directa con audit manual.
9. **Motivo obligatorio.** Form modal pide texto libre ≥20 chars antes de iniciar impersonate. Almacenado en `admin.impersonate.start` audit event.

## Frontend implementación (resumen)

```ts
// lib/admin/impersonate-store.ts (Zustand)
type ImpersonateState = {
  active: boolean;
  target: { id: string; email: string; role: string } | null;
  startedAt: number | null;  // epoch ms
  expiresAt: number | null;
  scopedToken: string | null;
  reason: string | null;
  start(target, token, expiresAt, reason): void;
  end(reason: 'manual'|'expired'|'logout'): void;
  remainingSeconds(): number;
};

// components/admin/admin-impersonate-banner.tsx
// - Visible cuando active === true
// - Countdown actualiza cada 1s
// - <30s restantes → cambia a amarillo + flash
// - Expirado → POST /api/v1/admin/impersonate/end + clear store + redirect /admin/users
```

## Consecuencias

**Positivas:**
- Compliance: trazabilidad completa cada acción (audit_log).
- Seguridad: imposible mutation con token impersonate.
- UX admin: debugging real con contexto usuario.
- Legal: cumple RGPD trazabilidad (actor real visible).

**Negativas:**
- Cierta fricción (motivo obligatorio · 2FA step-up · 30min TTL).
- Coste storage audit (cada nav genera entry · mitigado rate-limit + cold storage 7 años).
- Edge case: usuario afectado por bug que solo aparece en mutations → admin no puede reproducir vía impersonate, requiere coordinación con usuario.

## Tests

- E2E: admin impersonate → visita `/inicio` → ve dashboard como target → click en cualquier botón mutate → 403 → toast "Acción no permitida en modo impersonate".
- E2E: impersonate expira (mock TTL 5s) → banner cambia → auto-redirect.
- E2E: salir impersonate → backend recibe end event → store limpio → admin vuelve a `/admin/users`.
- Audit trail: 1 start + N access + 1 end por sesión impersonate.
- Negative: media_ops intenta impersonar coach → 403 forbidden_target_role.
