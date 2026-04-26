'use client';

import { ArrowRight, Briefcase, Building2, Info, Sparkles, User } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { AuthInitialIntent } from '@/lib/api/contracts/auth.contract';
import { useRegisterStore } from '@/lib/auth/register-store';
import { REGISTER_DICTIONARIES } from '@/lib/i18n/dictionaries/register';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { AuthSplitShell } from './auth-split-shell';

// CMP-R002.C008-AUTH-RegisterStep3 — Welcome personalisation. Reemplaza el legacy R01.C06
// "Role Picker" (que confundía con role-assignment); ahora es solo guía de onboarding.
// RN-A-000: TODOS los usuarios nacen athlete; este paso solo persiste users.initial_intent.

const CARDS: ReadonlyArray<{
  intent: AuthInitialIntent;
  icon: typeof User;
  titleKey: 'card_athlete_title' | 'card_pro_title' | 'card_business_title';
  bodyKey: 'card_athlete_body' | 'card_pro_body' | 'card_business_body';
}> = [
  { intent: 'athlete', icon: User, titleKey: 'card_athlete_title', bodyKey: 'card_athlete_body' },
  { intent: 'pro', icon: Briefcase, titleKey: 'card_pro_title', bodyKey: 'card_pro_body' },
  { intent: 'business', icon: Building2, titleKey: 'card_business_title', bodyKey: 'card_business_body' },
];

export function RegisterStep3() {
  const router = useRouter();
  const t = useDict(REGISTER_DICTIONARIES);
  const { email, full_name, initial_intent, setInitialIntent, reset } = useRegisterStore();
  const [selected, setSelected] = useState<AuthInitialIntent>(initial_intent ?? 'athlete');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    // Si llega aquí sin email del store, hubo refresh — vuelve a Step 1.
    if (!email) router.replace('/register');
  }, [email, router]);

  function persistAndContinue(intent: AuthInitialIntent | null) {
    setSubmitting(true);
    if (intent) setInitialIntent(intent);
    // En backend real: PATCH /users/me { initial_intent }. En mock no hace falta.
    // Cookie auth ya seteada en Step 2. R004 onboarding atleta — primer paso obligatorio
    // antes del Dashboard. CRITICO: navegar PRIMERO y luego limpiar el store; si
    // resetamos antes, el useEffect detecta `!email` y dispara router.replace('/register'),
    // que combinado con la cookie auth termina aterrizando en /inicio (bug observado).
    setTimeout(() => {
      router.push('/onboarding/bienvenida');
      router.refresh();
      // Reset diferido tras pintar la nueva ruta para evitar la race condition.
      setTimeout(() => reset(), 600);
    }, 200);
  }

  if (!email) return null;

  const greeting = full_name ? full_name.split(' ')[0] : null;
  const titleSuffix = greeting ? `, ${greeting}` : '';

  return (
    <AuthSplitShell
      pageId="PAGE-R002.C008-register-welcome"
      figmaFrame="R002.C008"
      variant="register"
      step={3}
      cardComponentId="CMP-R002.C008-AUTH-WelcomeCard"
    >
      <div className="mb-6 flex flex-col gap-2 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full" style={{ background: 'color-mix(in oklch, var(--color-accent) 14%, var(--color-surface))' }}>
          <Sparkles size={20} className="text-[color:var(--color-accent)]" aria-hidden="true" />
        </div>
        <h1 className="font-[family-name:var(--font-display)] text-[26px] font-bold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
          {t.step3.title.replace('!', `${titleSuffix}!`)}
        </h1>
        <p className="text-[14px] text-[color:var(--color-text-muted)]">{t.step3.subtitle}</p>
      </div>

      <div className="flex flex-col gap-2.5" data-component-id="CMP-R002.C008-AUTH-PersonaCards">
        {CARDS.map((card) => {
          const Icon = card.icon;
          const active = selected === card.intent;
          return (
            <button
              key={card.intent}
              type="button"
              onClick={() => setSelected(card.intent)}
              aria-pressed={active}
              className={cn(
                'group relative flex items-start gap-3 rounded-[var(--radius-lg)] border p-4 text-left transition',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
                active
                  ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] shadow-[var(--shadow-md)]'
                  : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-soft)]/60',
              )}
              data-component-id={`CMP-R002.C008-AUTH-PersonaCard-${card.intent}`}
            >
              <span
                className={cn(
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] transition',
                  active
                    ? 'bg-[color:var(--color-primary)] text-white shadow-[var(--shadow-sm)]'
                    : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)] group-hover:bg-[color:var(--color-primary)] group-hover:text-white',
                )}
              >
                <Icon size={18} aria-hidden="true" />
              </span>

              <span className="flex flex-1 flex-col gap-0.5">
                <span
                  className={cn(
                    'text-[15px] font-bold transition',
                    active ? 'text-[color:var(--color-primary)]' : 'text-[color:var(--color-text-strong)]',
                  )}
                >
                  {t.step3[card.titleKey]}
                </span>
                <span className="text-[12.5px] leading-[1.45] text-[color:var(--color-text-muted)]">
                  {t.step3[card.bodyKey]}
                </span>
              </span>

              <ArrowRight
                size={16}
                className={cn(
                  'mt-1 shrink-0 transition',
                  active
                    ? 'translate-x-0 text-[color:var(--color-primary)] opacity-100'
                    : 'opacity-0 -translate-x-1 group-hover:translate-x-0 group-hover:opacity-60',
                )}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>

      {/* RN-A-000 explanation */}
      <div className="mt-4 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3">
        <Info size={14} className="mt-0.5 shrink-0 text-[color:var(--color-text-muted)]" aria-hidden="true" />
        <div className="flex flex-col gap-0.5 text-[12px] leading-[1.5]">
          <span className="font-semibold text-[color:var(--color-text-strong)]">
            {t.step3.intent_explanation}
          </span>
          <span className="text-[color:var(--color-text-muted)]">{t.step3.rn_note}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => persistAndContinue(selected)}
        disabled={submitting}
        className={cn(
          'mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[color:var(--color-primary)] text-[15px] font-semibold text-white transition',
          'shadow-[var(--shadow-cta)] hover:bg-[color:var(--color-primary-deep)] hover:-translate-y-px active:translate-y-0',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
          'disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0',
        )}
        data-component-id="CMP-R002.C008-AUTH-ContinueButton"
      >
        {submitting ? t.step3.submit_loading : t.step3.submit}
        {!submitting && <ArrowRight size={16} aria-hidden="true" />}
      </button>

      <button
        type="button"
        onClick={() => persistAndContinue(null)}
        disabled={submitting}
        className="mt-2 text-center text-[13px] text-[color:var(--color-text-muted)] underline-offset-4 hover:text-[color:var(--color-text-strong)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
        data-component-id="CMP-R002.C008-AUTH-SkipButton"
      >
        {t.step3.skip}
      </button>
    </AuthSplitShell>
  );
}
