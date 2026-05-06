'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { PasswordStrengthMeter, evaluatePassword } from '@/components/auth/password-strength';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { PasswordField } from '@/components/ui/password-field';
import {
  ChangePasswordRequestSchema,
  changePasswordRequest,
  revokeOtherSessions,
} from '@/lib/api/contracts/account.contract';
import { SettingsCard } from './settings-shell';

// CMP-R24.C02-PASSWORD-ChangeForm — cambio contraseña dentro del panel.
// Compromiso Daily 2026-05-05 §2.23 (Martí entrega para 2026-05-06).
//
// Reglas (CLAUDE.md §6 + SINTESIS §5.3):
//   · Validación local front (front compara antigua + 2× nueva sin llamar back).
//   · Force differ from current_password.
//   · Strength meter ligero ≥3 (good) recomendado · backend real hará zxcvbn ≥60.
//   · Tras OK → toast + sesiones-otras revocadas (devuelve `sessions_invalidated`).
//   · Error 401 invalid_credentials = antigua incorrecta.
//
// Doctrina API-ready: contrato Zod en account.contract.ts · MSW en account-handlers.ts.
// Cambio front↔back = `NEXT_PUBLIC_MOCK_API=false`, nada más (CLAUDE.md §7).

type FormValues = z.infer<typeof ChangePasswordRequestSchema>;

type ErrorKind = 'invalid_credentials' | 'weak' | 'mismatch' | 'must_differ' | 'generic';

function errorCopy(kind: ErrorKind): { title: string; body: string } {
  switch (kind) {
    case 'invalid_credentials':
      return {
        title: 'Contraseña actual incorrecta',
        body: 'No coincide con tu contraseña activa. Vuelve a intentarlo.',
      };
    case 'weak':
      return {
        title: 'Contraseña demasiado débil',
        body: 'Usa al menos 8 caracteres y mezcla mayúsculas, minúsculas, números o símbolos.',
      };
    case 'mismatch':
      return {
        title: 'Las contraseñas no coinciden',
        body: 'La nueva contraseña y su confirmación deben ser idénticas.',
      };
    case 'must_differ':
      return {
        title: 'Elige una contraseña nueva',
        body: 'No puedes reutilizar tu contraseña actual.',
      };
    default:
      return {
        title: 'No hemos podido cambiar la contraseña',
        body: 'Inténtalo de nuevo en unos segundos.',
      };
  }
}

export function PasswordChangeForm() {
  const [submitting, setSubmitting] = useState(false);
  const [errorKind, setErrorKind] = useState<ErrorKind | null>(null);
  const [success, setSuccess] = useState<{ revoked: number } | null>(null);
  const [revokeOthers, setRevokeOthers] = useState(true);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isDirty, isValid },
  } = useForm<FormValues>({
    resolver: zodResolver(ChangePasswordRequestSchema),
    mode: 'onChange',
    defaultValues: {
      current_password: '',
      new_password: '',
      new_password_confirm: '',
    },
  });

  const newPwd = watch('new_password');
  const currentPwd = watch('current_password');

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    setErrorKind(null);
    setSuccess(null);

    // Validación local extra (defensa en profundidad — Zod ya cubre esto).
    if (values.new_password === values.current_password) {
      setErrorKind('must_differ');
      setSubmitting(false);
      return;
    }
    if (evaluatePassword(values.new_password) < 2) {
      setErrorKind('weak');
      setSubmitting(false);
      return;
    }

    try {
      const response = await changePasswordRequest(values);
      let totalRevoked = response.sessions_invalidated;

      // Si el usuario marcó la opción → llamar revoke-others para cubrir el resto.
      // (El endpoint change-password ya invalida sesiones por defecto en el backend real;
      // aquí lo replicamos explícitamente desde MSW para dar feedback exacto.)
      if (revokeOthers) {
        try {
          const r = await revokeOtherSessions();
          totalRevoked = Math.max(totalRevoked, r.revoked);
        } catch {
          /* opcional, no bloquea */
        }
      }

      setSuccess({ revoked: totalRevoked });
      reset({ current_password: '', new_password: '', new_password_confirm: '' });
      // Auto-ocultar el banner success tras 6s.
      setTimeout(() => setSuccess(null), 6000);
    } catch (error) {
      const message = (error as { message?: string })?.message ?? '';
      if (message.includes('401')) setErrorKind('invalid_credentials');
      else if (message.includes('400')) setErrorKind('weak');
      else setErrorKind('generic');
    } finally {
      setSubmitting(false);
    }
  }

  const errorInfo = errorKind ? errorCopy(errorKind) : null;

  return (
    <SettingsCard
      title="Cambiar contraseña"
      description="Tu nueva contraseña cerrará el resto de sesiones activas para mantener la cuenta segura."
    >
      {success && (
        <div
          role="status"
          aria-live="polite"
          className="mb-5 flex items-start gap-3 rounded-lg border border-[color:var(--color-success)] bg-[color-mix(in_oklch,var(--color-success)_12%,transparent)] px-4 py-3"
          data-component-id="CMP-R24.C02-PASSWORD-Success"
        >
          <ShieldCheck size={18} className="mt-0.5 text-[color:var(--color-success)]" />
          <div className="flex-1">
            <p className="text-[13.5px] font-semibold text-[color:var(--color-success)]">
              Contraseña actualizada
            </p>
            <p className="mt-0.5 text-[12.5px] leading-[1.5] text-[color:var(--color-text-muted)]">
              {success.revoked > 0
                ? `Hemos cerrado ${success.revoked} ${success.revoked === 1 ? 'otra sesión activa' : 'otras sesiones activas'} en otros dispositivos.`
                : 'Esta era la única sesión activa.'}
            </p>
          </div>
        </div>
      )}

      {errorInfo && (
        <Alert tone="danger" title={errorInfo.title} className="mb-5">
          {errorInfo.body}
        </Alert>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-5"
        data-component-id="CMP-R24.C02-PASSWORD-ChangeForm"
        noValidate
      >
        <FormField
          label="Contraseña actual"
          htmlFor="current_password"
          required
          error={errors.current_password ? 'Indica tu contraseña actual.' : undefined}
        >
          <PasswordField
            id="current_password"
            autoComplete="current-password"
            leadingIcon={<Lock size={16} />}
            invalid={!!errors.current_password || errorKind === 'invalid_credentials'}
            {...register('current_password')}
          />
        </FormField>

        <FormField
          label="Nueva contraseña"
          htmlFor="new_password"
          required
          hint="Mínimo 8 caracteres. Recomendado: mezcla de mayúsculas, minúsculas, números y símbolos."
          error={
            errors.new_password
              ? errors.new_password.message === 'must_be_different'
                ? 'No puede coincidir con tu contraseña actual.'
                : 'Mínimo 8 caracteres, máximo 128.'
              : undefined
          }
        >
          <PasswordField
            id="new_password"
            autoComplete="new-password"
            leadingIcon={<Lock size={16} />}
            invalid={!!errors.new_password || errorKind === 'weak' || errorKind === 'must_differ'}
            {...register('new_password')}
          />
          <div className="mt-2">
            <PasswordStrengthMeter password={newPwd ?? ''} />
          </div>
        </FormField>

        <FormField
          label="Repite la nueva contraseña"
          htmlFor="new_password_confirm"
          required
          error={
            errors.new_password_confirm
              ? errors.new_password_confirm.message === 'mismatch'
                ? 'Las contraseñas no coinciden.'
                : 'Mínimo 8 caracteres, máximo 128.'
              : undefined
          }
        >
          <PasswordField
            id="new_password_confirm"
            autoComplete="new-password"
            leadingIcon={<Lock size={16} />}
            invalid={!!errors.new_password_confirm}
            {...register('new_password_confirm')}
          />
        </FormField>

        <label className="-mt-1 flex items-start gap-2.5 text-[12.5px] leading-[1.5] text-[color:var(--color-text-muted)]">
          <input
            type="checkbox"
            checked={revokeOthers}
            onChange={(e) => setRevokeOthers(e.target.checked)}
            className="mt-0.5 h-4 w-4 cursor-pointer accent-[color:var(--color-primary)]"
          />
          <span>
            <strong className="text-[color:var(--color-text)]">Cerrar sesión en otros dispositivos.</strong> Recomendado.
            Tendrás que iniciar sesión de nuevo donde estés conectado.
          </span>
        </label>

        <div className="-mt-1 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            disabled={!isDirty || submitting}
            onClick={() =>
              reset({ current_password: '', new_password: '', new_password_confirm: '' })
            }
          >
            Descartar
          </Button>
          <Button
            type="submit"
            disabled={
              !isDirty ||
              !isValid ||
              submitting ||
              !currentPwd ||
              !newPwd ||
              evaluatePassword(newPwd) < 2
            }
          >
            {submitting ? 'Actualizando…' : 'Actualizar contraseña'}
          </Button>
        </div>
      </form>
    </SettingsCard>
  );
}
