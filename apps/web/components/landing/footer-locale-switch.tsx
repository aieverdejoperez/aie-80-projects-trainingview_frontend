'use client';

import { LOCALE_LABELS, type Locale } from '@/lib/i18n/locales';
import { useLocale } from '@/lib/i18n/provider';

// CMP-R001.C001-LND-Footer · selector de idioma funcional (client island).
// Reusa el mecanismo canónico useLocale().setLocale() — cambia el prefijo de
// locale en la URL (/{locale}/...) + cookie tv_locale. El locale activo se
// resalta (text-strong + semibold); los demás muted. Separador `·`.

const FOOTER_LOCALES: Locale[] = ['es', 'en', 'ca'];

export function FooterLocaleSwitch() {
  const { locale, setLocale } = useLocale();

  return (
    <div className="flex items-center gap-2 text-xs" aria-label="Selector de idioma">
      {FOOTER_LOCALES.map((code, i) => {
        const active = code === locale;
        return (
          <span key={code} className="flex items-center gap-2">
            {i > 0 && (
              <span aria-hidden="true" className="text-[var(--color-text-muted)]">
                ·
              </span>
            )}
            <button
              type="button"
              onClick={() => setLocale(code)}
              aria-current={active ? 'true' : undefined}
              className={
                active
                  ? 'font-semibold text-[var(--color-text-strong)]'
                  : 'text-[var(--color-text-muted)] transition-colors duration-150 ease-out hover:text-[var(--color-text-strong)] focus-visible:underline focus-visible:outline-none'
              }
            >
              {LOCALE_LABELS[code].code}
            </button>
          </span>
        );
      })}
    </div>
  );
}
