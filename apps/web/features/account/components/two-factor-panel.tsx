'use client';

// figma-frame: 8960:263 + 8946:2
// two-factor-panel.tsx — configuración 2FA dentro de settings/security (R24.C02 §2).
// Look fiel a Figma "DOBLE SEGURIDAD" (selección de método) + "Backup Recovery Codes",
// pero con COLORES LOCALES (tokens) y dentro del SettingsCard para encajar con el resto
// de ajustes. Flujo: método → setup (QR + verificar) → códigos de respaldo → activo.
// Consume los hooks 2FA (security.contract, transport-mock MSW).

import { SettingsCard } from '@/components/settings/settings-shell';
import { normalizeApiError } from '@/lib/api/api-error';
import { Button, Input, Text } from '@/shared/ui';
import {
  Check,
  Copy,
  Download,
  KeyRound,
  MessageSquare,
  Printer,
  QrCode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  useTwoFaDisable,
  useTwoFaEnrollStart,
  useTwoFaEnrollVerify,
  useTwoFaRegenerateRecoveryCodes,
  useTwoFaStatus,
} from '../api/queries/use-two-fa';

type Method = 'app' | 'sms';
type Stage = 'method' | 'setup' | 'codes' | 'enabled' | 'disable';

function getSetupErrorMessage(error: unknown): string {
  const apiError = error as { code?: unknown } | null;
  switch (apiError?.code) {
    case 'invalid_code':
      return 'Codigo incorrecto. Intentalo de nuevo.';
    case 'invalid_enrollment':
    case 'enrollment_not_pending':
      return 'La configuracion cambio mientras verificabas. Ya generamos un QR nuevo; vuelve a escanearlo y usa el codigo actualizado.';
    default:
      return 'No pudimos verificar el codigo. Intentalo de nuevo.';
  }
}

const METHODS: {
  id: Method;
  icon: typeof QrCode;
  title: string;
  desc: string;
}[] = [
  {
    id: 'app',
    icon: QrCode,
    title: 'App Authenticator',
    desc: 'Genera códigos seguros con Google Authenticator o Authy. Recomendado para máxima precisión.',
  },
  {
    id: 'sms',
    icon: MessageSquare,
    title: 'Mensaje de texto',
    desc: 'Recibe un código de 6 dígitos en tu móvil. Rápido y accesible en cualquier lugar.',
  },
];

export function TwoFactorPanel() {
  const [stage, setStage] = useState<Stage>('method');
  const [method, setMethod] = useState<Method>('app');
  const [enrollmentId, setEnrollmentId] = useState('');
  const [qr, setQr] = useState('');
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [codes, setCodes] = useState<string[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  const [disablePassword, setDisablePassword] = useState('');
  const [disableCode, setDisableCode] = useState('');

  const enrollStart = useTwoFaEnrollStart();
  const enrollVerify = useTwoFaEnrollVerify();
  const regenerate = useTwoFaRegenerateRecoveryCodes();
  const disable = useTwoFaDisable();
  const status = useTwoFaStatus();

  // Estado inicial honesto: si el backend dice que el 2FA ya está activo, abrir
  // directamente en "activo" en vez de la selección de método. Solo una vez,
  // cuando resuelve el estado (no pisar la navegación del usuario por el flujo).
  const initialisedRef = useRef(false);
  const configureRequestIdRef = useRef(0);
  useEffect(() => {
    if (initialisedRef.current || !status.isSuccess) return;
    initialisedRef.current = true;
    if (status.enabled) setStage('enabled');
  }, [status.isSuccess, status.enabled]);

  function resetSetupState() {
    configureRequestIdRef.current += 1;
    setEnrollmentId('');
    setQr('');
    setSecret('');
    setCode('');
    setSetupError(null);
  }

  async function refreshEnrollment(options?: { keepMessage?: string | null }) {
    const requestId = configureRequestIdRef.current + 1;
    configureRequestIdRef.current = requestId;
    const r = await enrollStart.mutateAsync();
    if (configureRequestIdRef.current !== requestId) return false;
    setEnrollmentId(r.enrollment_id);
    setQr(r.qr_code_data_url);
    setSecret(r.secret);
    setCode('');
    setStage('setup');
    setSetupError(options?.keepMessage ?? null);
    return true;
  }

  async function handleConfigure() {
    if (method !== 'app' || enrollStart.isPending) return; // SMS aún no tiene backend; solo App Authenticator
    setSetupError(null);
    try {
      await refreshEnrollment();
    } catch (error) {
      // Este catch estaba VACÍO, y era el peor de los tres de este fichero: si el alta del
      // segundo factor fallaba, el botón «Configurar» no hacía absolutamente nada — ni QR,
      // ni error, ni spinner. Desde fuera es indistinguible de un botón roto.
      setSetupError(getSetupErrorMessage(await normalizeApiError(error)));
    }
  }

  async function handleVerify() {
    setSetupError(null);
    try {
      const r = await enrollVerify.mutateAsync({
        enrollment_id: enrollmentId,
        code,
      });
      setCodes(r.recovery_codes);
      setConfirmed(false);
      setStage('codes');
    } catch (error) {
      const apiError = await normalizeApiError(error);
      const nextMessage = getSetupErrorMessage(apiError);
      if (apiError.code === 'invalid_enrollment' || apiError.code === 'enrollment_not_pending') {
        try {
          await refreshEnrollment({ keepMessage: nextMessage });
          return;
        } catch {
          // Deliberado, y aquí sí: el alta caducó, se ha intentado renovar y la renovación
          // también ha fallado. No se pisa el error con otro; se deja caer al
          // `setSetupError(nextMessage)` de abajo, que es el motivo real que vio el usuario.
        }
      }
      setSetupError(nextMessage);
    }
  }

  async function handleRegenerate() {
    const r = await regenerate.mutateAsync();
    setCodes(r.recovery_codes);
    setConfirmed(false);
    setSetupError(null);
    setStage('codes');
  }

  async function handleDisable() {
    await disable.mutateAsync({
      current_password: disablePassword,
      totp_code: disableCode,
    });
    setDisablePassword('');
    setDisableCode('');
    setStage('method');
  }

  function copyCodes() {
    navigator.clipboard?.writeText(codes.join('\n')).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      },
      () => {
        // El navegador puede denegar el permiso de portapapeles (o no tenerlo en un
        // contexto sin HTTPS). Antes eso dejaba el botón mudo y el usuario se quedaba
        // creyendo que tenía los códigos copiados. Ahora se le dice que los copie a mano:
        // son códigos de recuperación, perderlos es quedarse fuera de la cuenta.
        setSetupError('No se ha podido copiar. Cópialos a mano o descárgalos.');
      },
    );
  }

  function downloadCodes() {
    const blob = new Blob([codes.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'trainingview-codigos-recuperacion.txt';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <SettingsCard
      title="Verificación en dos pasos (2FA)"
      description="Añade una segunda capa de seguridad: doble verificación al iniciar sesión y para acciones sensibles."
    >
      {/* ── PASO 1 · selección de método (Figma DOBLE SEGURIDAD) ── */}
      {stage === 'method' && (
        <div className="flex flex-col gap-5" data-component-id="CMP-R24.C02-2FA-Method">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {METHODS.map((m) => {
              const active = m.id === method;
              const Icon = m.icon;
              return (
                <div
                  key={m.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={active}
                  onClick={() => setMethod(m.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setMethod(m.id);
                    }
                  }}
                  className={`relative flex cursor-pointer flex-col items-center gap-3 rounded-[var(--radius-xl)] border p-6 text-center transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
                    active
                      ? 'border-[var(--color-primary)] bg-[var(--color-accent-soft)]'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)]/40'
                  }`}
                >
                  {active && (
                    <span className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--color-primary)] text-[var(--color-on-primary)]">
                      <Check size={14} strokeWidth={3} aria-hidden="true" />
                    </span>
                  )}
                  <span
                    className={`flex h-14 w-14 items-center justify-center rounded-full ${
                      active
                        ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                        : 'bg-[var(--color-surface-muted)] text-[color:var(--color-text-strong)]'
                    }`}
                  >
                    <Icon size={26} strokeWidth={1.9} aria-hidden="true" />
                  </span>
                  <Text as="span" size="base" weight="bold" tone="strong">
                    {m.title}
                  </Text>
                  <Text as="span" size="sm" tone="muted" className="leading-normal">
                    {m.desc}
                  </Text>
                </div>
              );
            })}
          </div>

          {/* Banda de recomendación (Figma) */}
          <div className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-muted)]/50 p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-[color:var(--color-text-strong)]">
              <Sparkles size={16} strokeWidth={1.9} aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-0.5">
              <Text as="p" size="sm" weight="semibold" tone="strong">
                Recomendación TrainingView
              </Text>
              <Text as="p" size="xs" tone="muted" className="leading-normal">
                La App Authenticator funciona sin conexión a la red móvil, garantizando tu acceso
                siempre — incluso viajando.
              </Text>
            </div>
          </div>

          {/* El alta del segundo factor puede fallar (red caída, sesión expirada, backend).
              Sin este aviso el botón de abajo se quedaba mudo: ver `handleConfigure`. */}
          {setupError && (
            <Text as="p" role="alert" size="xs" weight="medium" tone="danger">
              {setupError}
            </Text>
          )}

          <div className="flex items-center justify-end">
            <Button
              type="button"
              eventId="settings.security.2fa.configure"
              loading={enrollStart.isPending}
              disabled={method !== 'app' || enrollStart.isPending}
              onClick={handleConfigure}
            >
              {method === 'app' ? 'Configurar método' : 'SMS disponible próximamente'}
            </Button>
          </div>
        </div>
      )}

      {/* ── PASO 2 · setup (QR + verificar código) ── */}
      {stage === 'setup' && (
        <div className="flex flex-col gap-5" data-component-id="CMP-R24.C02-2FA-Setup">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <span className="flex h-[140px] w-[140px] shrink-0 items-center justify-center self-center overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {qr ? (
                <img
                  src={qr}
                  alt="Código QR para tu app de autenticación"
                  className="h-full w-full object-contain p-2"
                />
              ) : (
                <QrCode
                  size={48}
                  className="text-[color:var(--color-text-faint)]"
                  aria-hidden="true"
                />
              )}
            </span>
            <div className="flex flex-1 flex-col gap-2">
              <Text as="p" size="sm" tone="strong" weight="semibold">
                Escanea el QR con tu app (Google Authenticator, Authy…)
              </Text>
              <Text as="p" size="xs" tone="muted" className="leading-normal">
                ¿No puedes escanear? Introduce esta clave manualmente:
              </Text>
              <code className="select-all break-all rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3 py-2 font-mono text-sm text-[color:var(--color-text-strong)]">
                {secret}
              </code>
              {process.env.NODE_ENV === 'development' && enrollmentId && (
                <Text as="p" size="xs" tone="muted" className="font-mono">
                  Debug local · enrollmentId …{enrollmentId.slice(-12)}
                </Text>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Text as="label" size="sm" weight="medium" tone="strong">
              Introduce el código de 6 dígitos
            </Text>
            <Input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                if (setupError) setSetupError(null);
              }}
              className="max-w-[200px] tracking-widest"
            />
            {setupError && (
              <Text as="span" role="alert" size="xs" weight="medium" tone="danger">
                {setupError}
              </Text>
            )}
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              eventId="settings.security.2fa.setup.cancel"
              disabled={enrollVerify.isPending}
              onClick={() => {
                resetSetupState();
                setStage('method');
              }}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              eventId="settings.security.2fa.setup.verify"
              loading={enrollVerify.isPending}
              disabled={code.length !== 6 || enrollVerify.isPending}
              onClick={handleVerify}
            >
              Verificar y activar
            </Button>
          </div>
        </div>
      )}

      {/* ── PASO 3 · códigos de respaldo (Figma Backup Recovery Codes) ── */}
      {stage === 'codes' && (
        <div className="flex flex-col gap-5" data-component-id="CMP-R24.C02-2FA-Codes">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-[color:var(--color-text-strong)]">
              <KeyRound size={16} strokeWidth={1.9} aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-0.5">
              <Text as="p" size="base" weight="bold" tone="strong">
                Códigos de recuperación
              </Text>
              <Text as="p" size="xs" tone="muted" className="leading-normal">
                Guárdalos en un lugar seguro. Son de un solo uso y la única forma de entrar si
                pierdes tu dispositivo.
              </Text>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-muted)]/50 p-4">
            {codes.map((c) => (
              <span
                key={c}
                className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-center font-mono text-sm tracking-wider text-[color:var(--color-text-strong)]"
              >
                {`${c.slice(0, 5)}-${c.slice(5)}`}
              </span>
            ))}
          </div>

          {/* Mismo motivo: si el portapapeles se deniega, el usuario tiene que enterarse.
              Son códigos de recuperación — creer que los tienes copiados y no tenerlos es
              quedarse fuera de la cuenta. */}
          {setupError && (
            <Text as="p" role="alert" size="xs" weight="medium" tone="danger">
              {setupError}
            </Text>
          )}

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              eventId="settings.security.2fa.codes.copy"
              onClick={copyCodes}
            >
              {copied ? (
                <Check size={15} strokeWidth={2.4} />
              ) : (
                <Copy size={15} strokeWidth={1.9} />
              )}
              {copied ? 'Copiado' : 'Copiar todos'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              eventId="settings.security.2fa.codes.download"
              onClick={downloadCodes}
            >
              <Download size={15} strokeWidth={1.9} />
              Descargar
            </Button>
            <Button
              type="button"
              variant="secondary"
              eventId="settings.security.2fa.codes.print"
              onClick={() => window.print()}
            >
              <Printer size={15} strokeWidth={1.9} />
              Imprimir
            </Button>
          </div>

          <div
            role="checkbox"
            aria-checked={confirmed}
            tabIndex={0}
            onClick={() => setConfirmed((v) => !v)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setConfirmed((v) => !v);
              }
            }}
            className="flex cursor-pointer items-start gap-2.5 focus-visible:outline-none"
          >
            <span
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border transition-colors ${
                confirmed
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface)]'
              }`}
            >
              {confirmed && <Check size={13} strokeWidth={3} aria-hidden="true" />}
            </span>
            <Text as="span" size="sm" tone="muted" className="leading-normal">
              Confirmo que he guardado estos códigos de forma segura. Entiendo que son de un solo
              uso.
            </Text>
          </div>

          <div className="flex items-center justify-end">
            <Button
              type="button"
              eventId="settings.security.2fa.codes.complete"
              disabled={!confirmed}
              onClick={() => setStage('enabled')}
            >
              Completar y activar
            </Button>
          </div>
        </div>
      )}

      {/* ── ESTADO · 2FA activo ── */}
      {stage === 'enabled' && (
        <div className="flex flex-col gap-5" data-component-id="CMP-R24.C02-2FA-Enabled">
          <div className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-[color:var(--color-success)] bg-[color-mix(in_oklch,var(--color-success)_12%,transparent)] px-4 py-3">
            <ShieldCheck
              size={18}
              className="mt-0.5 text-[color:var(--color-success)]"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-0.5">
              <Text as="p" size="sm" weight="semibold" tone="success">
                Verificación en dos pasos activa
              </Text>
              <Text as="p" size="xs" tone="muted" className="leading-normal">
                Método: App Authenticator. Te pediremos un código al iniciar sesión.
              </Text>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              eventId="settings.security.2fa.regenerate"
              loading={regenerate.isPending}
              onClick={handleRegenerate}
            >
              <KeyRound size={15} strokeWidth={1.9} />
              Regenerar códigos
            </Button>
            <Button
              type="button"
              variant="ghost"
              eventId="settings.security.2fa.disable"
              onClick={() => setStage('disable')}
            >
              Desactivar 2FA
            </Button>
          </div>
        </div>
      )}

      {/* ── DESACTIVAR · requiere contraseña actual + código TOTP ── */}
      {stage === 'disable' && (
        <form
          className="flex flex-col gap-5"
          data-component-id="CMP-R24.C02-2FA-Disable"
          onSubmit={(e) => {
            e.preventDefault();
            void handleDisable();
          }}
        >
          <div className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-[color:var(--color-danger)] bg-[color-mix(in_oklch,var(--color-danger)_10%,transparent)] px-4 py-3">
            <ShieldCheck
              size={18}
              className="mt-0.5 text-[color:var(--color-danger)]"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-0.5">
              <Text as="p" size="sm" weight="semibold" tone="danger">
                Vas a desactivar la verificación en dos pasos
              </Text>
              <Text as="p" size="xs" tone="muted" className="leading-normal">
                Tu cuenta quedará protegida solo por la contraseña. Confírmalo con tu contraseña y
                un código actual de tu app de autenticación.
              </Text>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Text as="label" size="sm" weight="medium" tone="strong">
              Contraseña actual
            </Text>
            <Input
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={disablePassword}
              onChange={(e) => setDisablePassword(e.target.value)}
              className="max-w-[320px]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Text as="label" size="sm" weight="medium" tone="strong">
              Código de 6 dígitos
            </Text>
            <Input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              value={disableCode}
              onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="max-w-[200px] tracking-widest"
            />
            {disable.isError && (
              <Text as="span" role="alert" size="xs" weight="medium" tone="danger">
                No se pudo desactivar. Revisa la contraseña y el código.
              </Text>
            )}
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              eventId="settings.security.2fa.disable.cancel"
              disabled={disable.isPending}
              onClick={() => {
                setDisablePassword('');
                setDisableCode('');
                setStage('enabled');
              }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="secondary"
              eventId="settings.security.2fa.disable.confirm"
              loading={disable.isPending}
              disabled={!disablePassword || disableCode.length !== 6 || disable.isPending}
              className="border-[color:var(--color-danger)] text-[color:var(--color-danger)] hover:bg-[color-mix(in_oklch,var(--color-danger)_8%,transparent)]"
            >
              Desactivar 2FA
            </Button>
          </div>
        </form>
      )}
    </SettingsCard>
  );
}
