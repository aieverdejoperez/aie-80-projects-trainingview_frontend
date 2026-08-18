'use client';

import { backofficeSsoStartRequest } from '@/features/admin/api/contracts/backoffice-auth.contract';
import { logError } from '@/lib/log-error';
import { SocialButton, type SocialProvider } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useState } from 'react';

interface BackofficeSsoEntryProps {
  returnTo: string;
}

const SSO_PROVIDERS = ['google', 'apple', 'microsoft', 'facebook'] as const;

export function BackofficeSsoEntry({ returnTo }: BackofficeSsoEntryProps) {
  const [state, setState] = useState<'idle' | 'submitting' | 'error'>('idle');
  const isSubmitting = state === 'submitting';

  async function handleClick(provider: SocialProvider) {
    if (isSubmitting) return;
    setState('submitting');
    try {
      const callbackUrl = new URL('/auth/login/sso', window.location.origin);
      const target = new URL(returnTo, window.location.origin);
      sessionStorage.setItem('backoffice:sso:continue', `${target.pathname}${target.search}`);

      const { redirectUrl } = await backofficeSsoStartRequest({
        provider,
        returnTo: callbackUrl.toString(),
      });
      window.location.assign(redirectUrl);
    } catch (error) {
      logError('backoffice-sso-start', error);
      setState('error');
    }
  }

  return (
    <div className="flex flex-col gap-[var(--brand-v2-space-input-stack)]">
      <div
        className="flex items-center justify-center gap-[var(--brand-v2-space-oauth-row)]"
        data-component-id="CMP-R-admin.C001-SsoEntry"
      >
        {SSO_PROVIDERS.map((provider) => (
          <SocialButton
            key={provider}
            provider={provider}
            onClick={() => handleClick(provider)}
            disabled={isSubmitting}
            aria-label={`Continuar con ${provider}`}
            className={cn(
              'h-[var(--brand-v2-size-social)] w-[var(--brand-v2-size-social)] rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)]',
              'border-0 p-0 shadow-none [&>span:last-child]:hidden [&_svg]:brightness-0 [&_svg]:transition-[filter] [&_svg]:duration-[var(--motion-duration-fast)]',
              'transition-[background-color,transform] duration-[var(--motion-duration-fast)] ease-[var(--motion-ease)]',
              'hover:bg-[var(--brand-v2-color-primary-soft)] hover:-translate-y-0.5 hover:shadow-none [&:hover_svg]:brightness-100',
              'active:translate-y-0 active:scale-95 motion-reduce:transition-none motion-reduce:hover:translate-y-0',
            )}
          >
            {provider}
          </SocialButton>
        ))}
      </div>
      {state === 'error' && (
        <p
          role="alert"
          className="text-center font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]"
        >
          No hemos podido iniciar el acceso externo. Inténtalo de nuevo.
        </p>
      )}
    </div>
  );
}
