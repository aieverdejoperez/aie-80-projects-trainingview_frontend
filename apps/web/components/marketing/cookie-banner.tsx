'use client';

import { Icon } from '@/components/ui/icon';
import {
  COOKIE_CATEGORIES,
  type ConsentState,
  type CookieKey,
  REJECT_ALL_CONSENT,
} from '@/lib/data/cookies';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { useEffect, useState } from 'react';

// CMP-LND-CookieBanner — réplica fiel del Figma 8454:26 (default) + 8454:30 (expanded modal).
// Banner: 1280×84 fixed bottom-center z-60. Modal: 720×620 centered z-70 con overlay.
// Persistencia: cookie tv_consent + localStorage fallback.

const COOKIE_NAME = 'tv_consent';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

function readConsent(): ConsentState | null {
  if (typeof document === 'undefined') return null;
  const m = document.cookie.match(new RegExp(`(?:^|; )${COOKIE_NAME}=([^;]*)`));
  if (!m || !m[1]) return null;
  try {
    return JSON.parse(decodeURIComponent(m[1])) as ConsentState;
  } catch {
    return null;
  }
}

function writeConsent(c: ConsentState) {
  if (typeof document === 'undefined') return;
  const value = encodeURIComponent(JSON.stringify(c));
  document.cookie = `${COOKIE_NAME}=${value}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`;
  try {
    window.dispatchEvent(new CustomEvent('tv:consent-updated', { detail: c }));
  } catch {
    /* ignore */
  }
}

export function CookieBanner() {
  const [consent, setConsent] = useState<ConsentState | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  // M4 (TV-677, audit 2026-05-21): el draft del modal arranca rechazando todo lo
  // no-esencial (opt-in RGPD). Antes sembraba DEFAULT_CONSENT, que pre-marcaba
  // functional + analytics = consentimiento por defecto (opt-out, no conforme).
  const [draft, setDraft] = useState<ConsentState>(REJECT_ALL_CONSENT);

  useEffect(() => {
    const c = readConsent();
    setConsent(c);
    setDraft(c ?? REJECT_ALL_CONSENT);
    setHydrated(true);
  }, []);

  if (!hydrated || consent !== null) return null;

  function commit(next: ConsentState) {
    const finalState = {
      ...next,
      decidedAt: new Date().toISOString(),
    } as ConsentState;
    writeConsent(finalState);
    setConsent(finalState);
    setModalOpen(false);
  }

  function handleAcceptEssentials() {
    commit(REJECT_ALL_CONSENT);
  }

  function handleSavePreferences() {
    commit(draft);
  }

  return (
    <>
      <div
        className="fixed inset-x-0 bottom-[16px] z-[60] flex justify-center px-4 lg:px-20"
        data-component-id="CMP-LND-CookieBanner"
        data-figma-node="8454:26"
      >
        <section
          aria-label="Aviso de cookies"
          className="flex h-auto w-full max-w-[1280px] flex-col items-start gap-4 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-4 lg:h-[84px] lg:flex-row lg:items-center lg:gap-6 lg:px-6 lg:py-5"
          style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.15)' }}
        >
          {/* Cookie line-glyph — mismo estilo/identidad que SportGlyph: trazo
              monocromo, viewBox 28, stroke 2.21667, caps/joins redondos, color por token. */}
          <svg
            width={28}
            height={28}
            viewBox="0 0 28 28"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.21667}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="shrink-0 text-[color:var(--color-text-strong)]"
          >
            <path d="M14 2.3333a11.6667 11.6667 0 1 0 11.6667 11.6667 4.6667 4.6667 0 0 1-5.8333-5.8333 4.6667 4.6667 0 0 1-5.8333-5.8333" />
            <path d="M9.9167 9.9167v0.01" />
            <path d="M18.6667 18.0833v0.01" />
            <path d="M14 14v0.01" />
            <path d="M12.8333 19.8333v0.01" />
            <path d="M8.1667 16.3333v0.01" />
          </svg>
          <div className="flex flex-1 flex-col gap-0.5">
            <p className="text-base font-bold text-[color:var(--color-text-strong)]">
              Usamos solo cookies esenciales
            </p>
            <p className="text-xs text-[var(--color-text)]">
              Ni tracking, ni analítica con cookies. Plausible Analytics sin cookies.{' '}
              <Link
                href={ROUTES.landing.legal.cookies()}
                className="text-[var(--color-training)] underline underline-offset-2 hover:text-[var(--color-training)]"
              >
                Lee nuestra política
              </Link>
              .
            </p>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto lg:flex-nowrap">
            <button
              type="button"
              onClick={handleAcceptEssentials}
              className="flex h-[40px] w-full items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] lg:w-[160px] text-sm font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
            >
              Aceptar esenciales
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="flex h-[40px] min-w-0 flex-1 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-sm font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:border-[var(--color-primary)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 lg:w-[140px] lg:flex-none"
            >
              Personalizar
            </button>
            <Link
              href={ROUTES.landing.legal.cookies()}
              className="flex h-[40px] min-w-0 flex-1 items-center justify-center rounded-[var(--radius-md)] text-sm lg:w-[120px] lg:flex-none font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[var(--color-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
            >
              Más info →
            </Link>
          </div>
        </section>
      </div>

      {modalOpen && (
        <CookieModal
          draft={draft}
          onChange={(key, value) => setDraft({ ...draft, [key]: value })}
          onClose={() => setModalOpen(false)}
          onRejectAll={() => commit(REJECT_ALL_CONSENT)}
          onSave={handleSavePreferences}
        />
      )}
    </>
  );
}

interface CookieModalProps {
  draft: ConsentState;
  onChange: (key: Exclude<CookieKey, 'necessary'>, value: boolean) => void;
  onClose: () => void;
  onRejectAll: () => void;
  onSave: () => void;
}

function CookieModal({ draft, onChange, onClose, onRejectAll, onSave }: CookieModalProps) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    // biome-ignore lint/a11y/useSemanticElements: migrar a <dialog> exige showModal(),
    // que cambia el manejo de foco y el bloqueo de scroll de la pagina. Fuera del
    // alcance de este cambio, que es de color.
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cookie-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      data-component-id="CMP-LND-CookieModal"
      data-figma-node="8454:30"
    >
      <div
        className="flex w-[720px] max-w-full flex-col rounded-xl bg-[var(--color-surface)] p-8"
        style={{ boxShadow: '0 24px 64px rgba(0,0,0,0.20)' }}
      >
        <div className="flex items-start justify-between">
          <div className="flex flex-col gap-1">
            <h2
              id="cookie-modal-title"
              className="font-[family-name:var(--font-display)] text-xl font-bold text-[color:var(--color-text-strong)]"
            >
              Personaliza tus cookies
            </h2>
            <p className="text-sm text-[var(--color-text-muted)]">
              Actualmente solo usamos cookies esenciales.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-[36px] w-[36px] items-center justify-center rounded-full bg-[var(--color-bg)] text-base text-[var(--color-text)] transition-colors duration-150 ease-out hover:bg-[var(--color-border)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
          >
            <Icon name="x" size={16} />
          </button>
        </div>

        <ul className="mt-6 flex flex-col gap-3">
          {COOKIE_CATEGORIES.map((cat) => {
            const isLocked = cat.locked;
            const isOn = isLocked ? true : draft[cat.key];
            return (
              <li
                key={cat.key}
                className="flex items-center gap-4 rounded-md bg-[var(--color-bg)] p-5"
                data-component-id="CMP-LND-CookieCategoryRow"
              >
                <div className="flex flex-1 flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-[color:var(--color-text-strong)]">
                      {cat.title}
                    </span>
                    <span
                      className={`flex h-[20px] items-center rounded-md px-2 text-2xs font-bold ${cat.badge.tone === 'mint' ? 'bg-[var(--color-accent)] text-[var(--color-on-primary)]' : 'bg-[var(--color-border)] text-[var(--color-text)]'}`}
                    >
                      {cat.badge.label}
                    </span>
                  </div>
                  <p className="text-xs leading-normal text-[var(--color-text)]">
                    {cat.description}
                  </p>
                </div>
                <Toggle
                  state={isLocked ? 'locked' : isOn ? 'on' : 'off'}
                  ariaLabel={`Activar/desactivar ${cat.title}`}
                  onChange={(next) => {
                    if (isLocked) return;
                    onChange(cat.key as Exclude<CookieKey, 'necessary'>, next);
                  }}
                />
              </li>
            );
          })}
        </ul>

        <div className="mt-6 flex items-center justify-between">
          <Link
            href={ROUTES.landing.legal.cookies()}
            className="text-xs font-semibold text-[color:var(--color-text-strong)] hover:underline"
          >
            Política cookies →
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRejectAll}
              className="flex h-[40px] w-[140px] items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-sm font-semibold text-[var(--color-text)] transition-colors duration-150 ease-out hover:border-[var(--color-primary)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
            >
              Rechazar todo
            </button>
            <button
              type="button"
              onClick={onSave}
              className="flex h-[40px] w-[200px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-sm font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
            >
              Guardar preferencias
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Toggle({
  state,
  onChange,
  ariaLabel,
}: {
  state: 'on' | 'off' | 'locked';
  onChange?: (next: boolean) => void;
  ariaLabel: string;
}) {
  const isOn = state === 'on' || state === 'locked';
  const isLocked = state === 'locked';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-disabled={isLocked}
      aria-label={ariaLabel}
      onClick={() => onChange?.(!isOn)}
      disabled={isLocked}
      className={`relative inline-flex h-[24px] w-[44px] shrink-0 items-center rounded-[var(--radius-lg)] p-0.5 transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${isOn ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]'} ${isLocked ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
    >
      <span
        className="block h-[20px] w-[20px] rounded-md bg-[var(--color-surface)] transition-transform duration-150 ease-out"
        style={{ transform: isOn ? 'translateX(20px)' : 'translateX(0)' }}
      />
    </button>
  );
}
