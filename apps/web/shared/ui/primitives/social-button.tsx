'use client';

// SocialButton — botón SSO con icono provider integrado.
//
// Brand identity (Google, Apple, Microsoft) — los hex de los iconos son colores
// oficiales del logo, no theme tokens.

import type { ButtonHTMLAttributes, ReactNode } from 'react';

import { cn } from '@/shared/utils/cn';

export type SocialProvider = 'google' | 'apple' | 'microsoft' | 'facebook';

export interface SocialButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  provider: SocialProvider;
}

export function SocialButton({ provider, className, children, ...props }: SocialButtonProps) {
  const Icon = ICONS[provider];
  return (
    <button
      type="button"
      className={cn(
        'group relative inline-flex h-12 w-full items-center justify-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-base font-medium text-[var(--color-text-strong)] shadow-[var(--shadow-sm)] transition',
        'hover:-translate-y-px hover:bg-[var(--color-surface-muted)] hover:shadow-[var(--shadow-md)] active:translate-y-0',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
        'disabled:cursor-not-allowed disabled:opacity-60',
        className,
      )}
      data-provider={provider}
      {...props}
    >
      <Icon />
      <span className="truncate">{children}</span>
    </button>
  );
}

const ICONS: Record<SocialProvider, () => ReactNode> = {
  google: GoogleIcon,
  apple: AppleIcon,
  microsoft: MicrosoftIcon,
  facebook: FacebookIcon,
};

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <title>Google</title>
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.24 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A10.99 10.99 0 0012 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.11A6.6 6.6 0 015.5 12c0-.73.13-1.44.34-2.11V7.05H2.18A10.99 10.99 0 001 12c0 1.77.42 3.45 1.18 4.95l3.66-2.84z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
        fill="#EA4335"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 26 26" aria-hidden="true">
      <title>Apple</title>
      <path
        d="M13.1644 7.47067C12.1374 7.47067 10.5482 6.30283 8.87442 6.344C6.66442 6.37325 4.63859 7.62558 3.5 9.60917C1.20659 13.5904 2.9085 19.4707 5.14559 22.7067C6.243 24.2818 7.53759 26.0542 9.25359 25.9989C10.9003 25.9285 11.5178 24.9297 13.5165 24.9297C15.5001 24.9297 16.0623 25.9989 17.8065 25.9567C19.5799 25.9285 20.7055 24.3533 21.7888 22.763C23.0412 20.9343 23.5612 19.1609 23.5893 19.0634C23.5471 19.0493 20.1422 17.7407 20.101 13.8017C20.0728 10.5083 22.7877 8.93317 22.9144 8.86275C21.3663 6.59858 18.9895 6.34508 18.1586 6.28875C15.9919 6.11975 14.1773 7.47067 13.1644 7.47067ZM16.8239 4.14917C17.7372 3.05283 18.3406 1.51992 18.1727 0C16.8651 0.0563333 15.2888 0.872083 14.3463 1.9695C13.5013 2.94017 12.7712 4.50233 12.9673 5.993C14.4168 6.10567 15.9085 5.24767 16.8228 4.15025"
        fill="currentColor"
      />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <title>Microsoft</title>
      <rect x="1" y="1" width="10" height="10" fill="#F25022" />
      <rect x="13" y="1" width="10" height="10" fill="#7FBA00" />
      <rect x="1" y="13" width="10" height="10" fill="#00A4EF" />
      <rect x="13" y="13" width="10" height="10" fill="#FFB900" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <title>Facebook</title>
      <path
        d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.25h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z"
        fill="#1877F2"
      />
    </svg>
  );
}
