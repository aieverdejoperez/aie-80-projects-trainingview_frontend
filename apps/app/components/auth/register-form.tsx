'use client';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Divider } from '@/components/ui/divider';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { PasswordField } from '@/components/ui/password-field';
import { SocialButton } from '@/components/ui/social-button';
import {
  type AuthRegisterRequest,
  AuthRegisterRequestSchema,
  registerRequest,
  ssoStartRequest,
} from '@/features/auth/api/contracts';
import { normalizeApiError } from '@/lib/api/api-error';
import { useRegisterStore } from '@/lib/auth/register-store';
import { Link } from '@/lib/i18n/link';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { ROUTES } from '@/lib/routes/gen';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

// CMP-R01.C07-AUTH-RegisterForm — email + password + role (from previous step) + T&C.
// Handles R01.C12 (cupón) and R01.C13 (license KYC) inline with optional fields.

export function RegisterForm() {
  const router = useLocalizedRouter();
  const { role, setAfterRegister } = useRegisterStore();
  const [submitting, setSubmitting] = useState(false);
  const [ssoLoading, setSsoLoading] = useState<'google' | 'apple' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showCoupon, setShowCoupon] = useState(false);
  const [showLicense, setShowLicense] = useState(false);

  useEffect(() => {
    // If user lands on /register/form without selecting a role, redirect back.
    if (!role) router.replace(ROUTES.auth.signUp());
  }, [role, router]);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<AuthRegisterRequest>({
    resolver: zodResolver(AuthRegisterRequestSchema),
    defaultValues: {
      email: '',
      password: '',
      password_confirm: '',
      role: role ?? 'atleta',
      accepted_terms: false as unknown as true,
      accepted_privacy: false as unknown as true,
      marketing_opt_in: false,
    },
  });

  async function onSubmit(values: AuthRegisterRequest) {
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const response = await registerRequest({ ...values, role: role ?? values.role });
      setAfterRegister({
        email: response.email,
        user_id: response.user_id,
        verification_code: response.verification_code,
      });
      router.push(ROUTES.auth.signUp.verify());
    } catch (error) {
      const apiError = await normalizeApiError(error);

      if (apiError.fieldErrors) {
        for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
          const message = messages[0];
          if (!message) continue;

          if (
            field === 'email' ||
            field === 'password' ||
            field === 'password_confirm' ||
            field === 'username' ||
            field === 'full_name' ||
            field === 'accepted_terms' ||
            field === 'accepted_privacy' ||
            field === 'coupon_code' ||
            field === 'license_code'
          ) {
            setError(field as keyof AuthRegisterRequest, { type: 'server', message });
          }
        }
      }

      if (
        apiError.code === 'duplicate_email' ||
        apiError.code === 'email_already_registered' ||
        apiError.status === 409
      ) {
        setErrorMessage('Ya existe una cuenta con este email. Inicia sesión.');
        return;
      }

      setErrorMessage(
        apiError.message ?? 'No hemos podido completar el registro. Inténtalo de nuevo.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSso(provider: 'google' | 'apple') {
    setSsoLoading(provider);
    try {
      const { redirect_url } = await ssoStartRequest({ provider, intent: 'register' });
      window.location.href = redirect_url;
    } catch (error) {
      const apiError = await normalizeApiError(error);
      setErrorMessage(apiError.message || `No hemos podido iniciar el acceso con ${provider}.`);
      setSsoLoading(null);
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
      noValidate
      data-component-id="CMP-R01.C07-AUTH-RegisterForm"
    >
      {errorMessage && (
        <Alert tone="danger" title="Registro no completado">
          {errorMessage}
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <SocialButton
          provider="google"
          onClick={() => handleSso('google')}
          disabled={ssoLoading !== null}
          data-component-id="CMP-R01.C09-AUTH-SsoGoogle"
        >
          Regístrate con Google
        </SocialButton>
        <SocialButton
          provider="apple"
          onClick={() => handleSso('apple')}
          disabled={ssoLoading !== null}
          data-component-id="CMP-R01.C09-AUTH-SsoApple"
        >
          Regístrate con Apple
        </SocialButton>
      </div>

      <Divider>o con email</Divider>

      <FormField
        label="Email"
        htmlFor="reg-email"
        required
        error={errors.email && 'Introduce un email válido.'}
      >
        <Input
          id="reg-email"
          type="email"
          autoComplete="email"
          invalid={!!errors.email}
          {...register('email')}
        />
      </FormField>

      <FormField
        label="Contraseña"
        htmlFor="reg-password"
        required
        hint="Mínimo 8 caracteres."
        error={errors.password && 'La contraseña debe tener al menos 8 caracteres.'}
      >
        <PasswordField
          id="reg-password"
          autoComplete="new-password"
          invalid={!!errors.password}
          {...register('password')}
        />
      </FormField>

      <FormField
        label="Confirma la contraseña"
        htmlFor="reg-password-confirm"
        required
        error={errors.password_confirm && 'Las contraseñas no coinciden.'}
      >
        <PasswordField
          id="reg-password-confirm"
          autoComplete="new-password"
          invalid={!!errors.password_confirm}
          {...register('password_confirm')}
        />
      </FormField>

      <div className="flex flex-wrap gap-3 text-xs">
        <button
          type="button"
          onClick={() => setShowCoupon((v) => !v)}
          className="text-[color:var(--color-text-strong)] hover:underline"
        >
          {showCoupon ? '− Ocultar cupón' : '+ Tengo un cupón'}
        </button>
        <button
          type="button"
          onClick={() => setShowLicense((v) => !v)}
          className="text-[color:var(--color-text-strong)] hover:underline"
        >
          {showLicense ? '− Ocultar licencia' : '+ Tengo una licencia gratuita'}
        </button>
      </div>

      {showCoupon && (
        <FormField
          label="Código de cupón"
          htmlFor="reg-coupon"
          hint="Se aplicará al primer periodo facturado."
        >
          <Input id="reg-coupon" {...register('coupon_code')} />
        </FormField>
      )}

      {showLicense && (
        <FormField
          label="Código de licencia (KYC)"
          htmlFor="reg-license"
          hint="Licencia emitida por federación, club u organización afiliada."
        >
          <Input id="reg-license" {...register('license_code')} />
        </FormField>
      )}

      <div className="flex flex-col gap-2.5 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3">
        <Checkbox
          label={
            <>
              Acepto los{' '}
              <Link
                href={ROUTES.landing.legal.terms()}
                className="font-medium text-[color:var(--color-text-strong)] hover:underline"
                target="_blank"
              >
                Términos y Condiciones
              </Link>
            </>
          }
          {...register('accepted_terms')}
        />
        <Checkbox
          label={
            <>
              He leído la{' '}
              <Link
                href={ROUTES.landing.legal.privacy()}
                className="font-medium text-[color:var(--color-text-strong)] hover:underline"
                target="_blank"
              >
                Política de Privacidad
              </Link>
            </>
          }
          {...register('accepted_privacy')}
        />
        <Checkbox
          label="Quiero recibir novedades por email (opcional)"
          {...register('marketing_opt_in')}
        />
      </div>

      {(errors.accepted_terms || errors.accepted_privacy) && (
        <p role="alert" className="text-xs text-[color:var(--color-danger)]">
          Debes aceptar los Términos y la Política de Privacidad.
        </p>
      )}

      <Button type="submit" full disabled={submitting}>
        {submitting ? 'Creando cuenta…' : 'Crear cuenta'}
      </Button>

      <p className="text-center text-sm text-[color:var(--color-text-muted)]">
        ¿Ya tienes cuenta?{' '}
        <Link
          href={ROUTES.auth.login()}
          className="font-semibold text-[color:var(--color-text-strong)]"
        >
          Inicia sesión
        </Link>
      </p>
    </form>
  );
}
