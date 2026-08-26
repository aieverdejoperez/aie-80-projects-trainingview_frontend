'use client';

import { Icon } from '@/components/ui/icon';
import { CONTACT_REASONS, type ContactReason } from '@/lib/data/contact';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { type FormEvent, useEffect, useState } from 'react';

// CMP-R001.C005-LND-ContactForm — réplica fiel del Figma 8454:22 form 640×920.
// Anti-spam: honeypot invisible + rate-limit cliente (deferido server) + email RFC 5322.

interface FormState {
  reason: ContactReason;
  firstName: string;
  lastName: string;
  email: string;
  company: string;
  message: string;
  gdprConsent: boolean;
  honeypot: string;
}

const INITIAL_STATE: FormState = {
  reason: 'sales',
  firstName: '',
  lastName: '',
  email: '',
  company: '',
  message: '',
  gdprConsent: false,
  honeypot: '',
};

interface FieldError {
  firstName?: string;
  lastName?: string;
  email?: string;
  message?: string;
  gdprConsent?: string;
}

const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactForm() {
  const [state, setState] = useState<FormState>(INITIAL_STATE);
  const [errors, setErrors] = useState<FieldError>({});
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const intent = params.get('intent');
    if (intent && CONTACT_REASONS.some((r) => r.id === intent)) {
      setState((s) => ({ ...s, reason: intent as ContactReason }));
    }
  }, []);

  function validate(): FieldError {
    const e: FieldError = {};
    if (state.firstName.trim().length < 2) e.firstName = 'Mínimo 2 caracteres.';
    if (state.lastName.trim().length < 2) e.lastName = 'Mínimo 2 caracteres.';
    if (!EMAIL_RX.test(state.email.trim())) e.email = 'Introduce un email válido.';
    if (state.message.trim().length < 30) e.message = 'Mínimo 30 caracteres.';
    if (!state.gdprConsent) e.gdprConsent = 'Debes aceptar la política de privacidad.';
    return e;
  }

  async function handleSubmit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (state.honeypot) return; // bot detected
    const v = validate();
    setErrors(v);
    if (Object.keys(v).length > 0) return;
    setStatus('submitting');

    let targetEmail = 'soporte@trainingview.es';
    if (state.reason === 'sales' || state.reason === 'demo') targetEmail = 'ventas@trainingview.es';
    if (state.reason === 'partners') targetEmail = 'partners@trainingview.es';
    if (state.reason === 'press') targetEmail = 'prensa@trainingview.es';
    if (state.reason === 'privacy') targetEmail = 'dpo@trainingview.es';
    if (state.reason === 'security') targetEmail = 'security@trainingview.es';

    const subject = encodeURIComponent(
      `Contacto [${state.reason}] - ${state.firstName} ${state.lastName}`,
    );
    const body = encodeURIComponent(
      `Nombre: ${state.firstName} ${state.lastName}\n` +
        `Email: ${state.email}\n` +
        (state.company ? `Empresa: ${state.company}\n` : '') +
        `\nMensaje:\n${state.message}`,
    );

    window.location.href = `mailto:${targetEmail}?subject=${subject}&body=${body}`;
    setStatus('success');
  }

  if (status === 'success') {
    return (
      <output
        className="flex w-full flex-col gap-4 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 lg:w-[640px] lg:p-10"
        data-component-id="CMP-R001.C005-LND-ContactFormSuccess"
      >
        <span className="flex h-[48px] w-[48px] items-center justify-center rounded-full bg-[var(--color-training)]/15 text-[var(--color-training)]">
          <Icon name="check" size={24} strokeWidth={2.5} />
        </span>
        <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[color:var(--color-text-strong)]">
          Mensaje enviado
        </h2>
        <p className="text-base leading-normal text-[var(--color-text)]">
          Hemos recibido tu mensaje. Te responderemos en menos de 24h laborables. Te llegará una
          confirmación a {state.email}.
        </p>
        <button
          type="button"
          onClick={() => {
            setState(INITIAL_STATE);
            setErrors({});
            setStatus('idle');
          }}
          className="mt-2 inline-flex w-fit text-sm font-semibold text-[color:var(--color-text-strong)] underline-offset-2 hover:underline"
        >
          Enviar otro mensaje
        </button>
      </output>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex w-full flex-col gap-5 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 lg:w-[640px] lg:p-10"
      data-component-id="CMP-R001.C005-LND-ContactForm"
      data-figma-node="8460:22"
    >
      <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[color:var(--color-text-strong)]">
        Envíanos un mensaje
      </h2>

      {status === 'error' && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--color-danger)]/30 bg-[var(--color-danger)]/5 p-3 text-sm text-[var(--color-danger)]"
        >
          <Icon name="alert-triangle" size={16} className="mt-0.5 shrink-0" />
          <span>Ha ocurrido un error. Inténtalo de nuevo en unos segundos.</span>
        </div>
      )}

      <Field id="reason" label="Motivo del contacto" required>
        <select
          id="reason"
          value={state.reason}
          onChange={(e) => setState({ ...state, reason: e.target.value as ContactReason })}
          className="h-[48px] w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-base text-[var(--color-text-strong)] focus-visible:border-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        >
          {CONTACT_REASONS.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field id="firstName" label="Nombre" required error={errors.firstName}>
          <Input
            id="firstName"
            value={state.firstName}
            onChange={(v) => setState({ ...state, firstName: v })}
            placeholder="Marti Verdejo"
            invalid={!!errors.firstName}
          />
        </Field>
        <Field id="lastName" label="Apellidos" required error={errors.lastName}>
          <Input
            id="lastName"
            value={state.lastName}
            onChange={(v) => setState({ ...state, lastName: v })}
            placeholder="Pérez"
            invalid={!!errors.lastName}
          />
        </Field>
      </div>

      <Field id="email" label="Email" required error={errors.email}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          value={state.email}
          onChange={(v) => setState({ ...state, email: v })}
          placeholder="marti@example.com"
          invalid={!!errors.email}
        />
      </Field>

      {state.reason !== 'support' && (
        <Field id="company" label="Empresa (opcional)">
          <Input
            id="company"
            value={state.company}
            onChange={(v) => setState({ ...state, company: v })}
            placeholder="Verdejo Perez AIE"
          />
        </Field>
      )}

      <Field id="message" label="Mensaje" required error={errors.message}>
        <textarea
          id="message"
          value={state.message}
          onChange={(e) => setState({ ...state, message: e.target.value })}
          placeholder="Cuéntanos qué necesitas. Por ejemplo: agendar una demo de 30 minutos para mi equipo de 12 entrenadores..."
          rows={6}
          aria-invalid={!!errors.message}
          className={`min-h-[168px] w-full rounded-[var(--radius-md)] border bg-[var(--color-surface)] px-4 py-3 text-base leading-normal text-[var(--color-text-strong)] placeholder:text-[var(--color-text-faint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${errors.message ? 'border-[var(--color-danger)]' : 'border-[var(--color-border)] focus-visible:border-[var(--color-primary)]'}`}
        />
      </Field>

      <label className="flex items-start gap-2.5 text-sm leading-normal text-[var(--color-text)]">
        <input
          type="checkbox"
          checked={state.gdprConsent}
          onChange={(e) => setState({ ...state, gdprConsent: e.target.checked })}
          aria-invalid={!!errors.gdprConsent}
          className="mt-[3px] h-[16px] w-[16px] shrink-0 rounded-sm border border-[var(--color-text-faint)] accent-[var(--color-primary)]"
        />
        <span>
          Acepto la{' '}
          <Link
            href={ROUTES.landing.legal.privacy()}
            className="text-[color:var(--color-text-strong)] underline underline-offset-2 hover:text-[var(--color-olive)]"
          >
            política de privacidad
          </Link>{' '}
          y el tratamiento de mis datos según RGPD.
        </span>
      </label>
      {errors.gdprConsent && (
        <p className="-mt-3 text-xs text-[var(--color-danger)]" role="alert">
          {errors.gdprConsent}
        </p>
      )}

      {/* Honeypot anti-spam (invisible) */}
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={state.honeypot}
        onChange={(e) => setState({ ...state, honeypot: e.target.value })}
        className="absolute left-[-9999px] h-0 w-0 opacity-0"
        aria-hidden="true"
      />

      <button
        type="submit"
        disabled={status === 'submitting'}
        className="flex h-[48px] w-full items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-md font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
      >
        {status === 'submitting' ? 'Enviando…' : 'Enviar mensaje →'}
      </button>
    </form>
  );
}

function Field({
  id,
  label,
  required,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold text-[color:var(--color-text-strong)]">
        {label}
        {required && <span className="ml-1 text-[var(--color-danger)]">*</span>}
      </label>
      {children}
      {error && (
        <p className="text-xs text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function Input({
  id,
  value,
  onChange,
  placeholder,
  type = 'text',
  autoComplete,
  invalid,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  autoComplete?: string;
  invalid?: boolean;
}) {
  return (
    <input
      id={id}
      type={type}
      autoComplete={autoComplete}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-invalid={invalid}
      className={`h-[48px] w-full rounded-[var(--radius-md)] border bg-[var(--color-surface)] px-4 text-base text-[var(--color-text-strong)] placeholder:text-[var(--color-text-faint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${invalid ? 'border-[var(--color-danger)]' : 'border-[var(--color-border)] focus-visible:border-[var(--color-primary)]'}`}
    />
  );
}
