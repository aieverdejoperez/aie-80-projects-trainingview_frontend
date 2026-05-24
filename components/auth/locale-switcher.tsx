'use client';

import { AUTH_DICTIONARIES } from '@/lib/i18n/dictionaries/auth';
import { LOCALE_LABELS, type Locale, SUPPORTED_LOCALES } from '@/lib/i18n/locales';
import { useLocale } from '@/lib/i18n/provider';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Check, ChevronDown, Globe } from 'lucide-react';

// CMP-AUTH-LocaleSwitcher — dropdown 7 idiomas. Persiste cookie tv_locale.
export function LocaleSwitcher() {
  const { locale, setLocale } = useLocale();
  const t = AUTH_DICTIONARIES[locale];
  const current = LOCALE_LABELS[locale];

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] bg-[color:var(--color-surface)] px-3 text-[13px] font-medium text-[color:var(--color-text-strong)] transition hover:bg-[color:var(--color-surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
          aria-label={t.topbar.locale_label}
          data-component-id="CMP-AUTH-LocaleSwitcher"
        >
          <Globe size={14} aria-hidden="true" />
          {current.code}
          <ChevronDown size={12} aria-hidden="true" />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 min-w-[180px] rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1 shadow-[var(--shadow-lg)] tv-fade-up"
        >
          {SUPPORTED_LOCALES.map((code) => {
            const meta = LOCALE_LABELS[code];
            const active = code === locale;
            return (
              <DropdownMenu.Item
                key={code}
                className="flex cursor-pointer items-center justify-between rounded-[var(--radius-sm)] px-2.5 py-1.5 text-[13px] text-[color:var(--color-text-strong)] outline-none data-[highlighted]:bg-[color:var(--color-surface-muted)]"
                onSelect={() => setLocale(code as Locale)}
              >
                <span className="flex items-center gap-2">
                  <span aria-hidden="true">{meta.flag}</span>
                  {meta.native}
                  <span className="text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
                    {meta.code}
                  </span>
                </span>
                {active && (
                  <Check
                    size={14}
                    className="text-[color:var(--color-primary)]"
                    aria-hidden="true"
                  />
                )}
              </DropdownMenu.Item>
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
