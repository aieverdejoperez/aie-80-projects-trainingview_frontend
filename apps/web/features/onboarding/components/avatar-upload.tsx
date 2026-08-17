'use client';

import { cn } from '@/shared/utils/cn';
import { Camera, X } from 'lucide-react';
import { useRef, useState } from 'react';

// CMP-CORE-AvatarUpload — círculo 96px con overlay de cámara, file picker JPG/PNG max 5MB.
// Mock: no se sube real; usa URL.createObjectURL para preview. Backend real reemplazará a S3.
// Presentacional puro — migrado de components/onboarding/avatar-upload.tsx (TV-526).

interface AvatarUploadProps {
  value: string | null;
  onChange: (next: string | null) => void;
  label: string;
  hint: string;
  changeLabel: string;
  /** 'inline' (default): avatar + textos al lado. 'stacked' (Figma R004.C010):
   *  avatar centrado con badge de cámara + label debajo. */
  layout?: 'inline' | 'stacked';
}

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ['image/jpeg', 'image/png'];

export function AvatarUpload({
  value,
  onChange,
  label,
  hint,
  changeLabel,
  layout = 'inline',
}: AvatarUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  function handleFile(file: File | undefined) {
    setError(null);
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) {
      setError('Formato no soportado (sólo JPG/PNG)');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Imagen demasiado grande (máx 5 MB)');
      return;
    }
    const url = URL.createObjectURL(file);
    onChange(url);
  }

  if (layout === 'stacked') {
    return (
      <div className="flex flex-col items-center gap-2" data-component-id="CMP-CORE-AvatarUpload">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={cn(
            'group relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 transition',
            value
              ? 'border-[color:var(--color-primary)]'
              : 'border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-soft)]/45',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
          )}
          aria-label={value ? changeLabel : label}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="Avatar" className="h-full w-full object-cover" />
          ) : (
            <Camera size={22} className="text-[color:var(--color-text-muted)]" aria-hidden="true" />
          )}
          <span
            className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[color:var(--color-surface)] bg-[color:var(--color-primary)] text-[var(--color-on-primary)]"
            aria-hidden="true"
          >
            <Camera size={13} />
          </span>
        </button>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="rounded-[var(--radius-sm)] text-xs font-medium text-[color:var(--color-text-muted)] underline underline-offset-4 transition hover:text-[color:var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
        >
          {value ? changeLabel : label}
        </button>

        {value && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-1.5 py-0.5 text-2xs font-medium text-[color:var(--color-text-muted)] transition hover:text-[color:var(--color-danger)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
          >
            <X size={11} aria-hidden="true" />
            Quitar
          </button>
        )}
        {error && (
          <p role="alert" className="text-2xs text-[color:var(--color-danger)]">
            {error}
          </p>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png"
          className="sr-only"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </div>
    );
  }

  return (
    <div className="flex items-start gap-4" data-component-id="CMP-CORE-AvatarUpload">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className={cn(
          'group relative flex h-[88px] w-[88px] shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-dashed transition',
          value
            ? 'border-[color:var(--color-primary)]'
            : 'border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-soft)]/45',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
        )}
        aria-label={value ? changeLabel : label}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="Avatar" className="h-full w-full object-cover" />
        ) : (
          <Camera size={22} className="text-[color:var(--color-text-muted)]" aria-hidden="true" />
        )}

        <span
          className={cn(
            'absolute inset-0 flex items-center justify-center bg-[color:var(--color-text-strong)]/55 text-[color:var(--color-surface)] opacity-0 transition group-hover:opacity-100',
            !value && 'hidden',
          )}
        >
          <Camera size={18} aria-hidden="true" />
        </span>
      </button>

      <div className="flex flex-1 flex-col gap-1">
        <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">{label}</span>
        <span className="text-xs text-[color:var(--color-text-muted)]">{hint}</span>
        <div className="mt-1 flex items-center gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="rounded-[var(--radius-sm)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[color:var(--color-text)] transition hover:bg-[color:var(--color-surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
          >
            {changeLabel}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-1.5 py-1 text-xs font-medium text-[color:var(--color-text-muted)] transition hover:text-[color:var(--color-danger)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
            >
              <X size={11} aria-hidden="true" />
              Quitar
            </button>
          )}
        </div>
        {error && (
          <p role="alert" className="mt-1 text-xs text-[color:var(--color-danger)]">
            {error}
          </p>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png"
        className="sr-only"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
    </div>
  );
}
