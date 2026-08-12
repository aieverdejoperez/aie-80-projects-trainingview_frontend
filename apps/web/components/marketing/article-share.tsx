'use client';

import { Icon } from '@/components/ui/icon';
import { useState } from 'react';

interface ArticleShareProps {
  /** Título del artículo, usado en el texto del intent de compartir. */
  title: string;
}

// CMP-LND-ArticleShare — fila de compartir del artículo de blog (TV-202).
// Copiar enlace + compartir en X / LinkedIn vía URL de intent. Tokenizado y accesible.
export function ArticleShare({ title }: ArticleShareProps) {
  const [copied, setCopied] = useState(false);

  const getUrl = () => (typeof window !== 'undefined' ? window.location.href : '');

  const handleCopy = async () => {
    const url = getUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const shareUrl = getUrl();
  const xIntent = `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(shareUrl)}`;
  const linkedInIntent = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;

  const linkClass =
    'flex h-[40px] items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-sm font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40';

  return (
    <div className="flex flex-wrap items-center gap-3" data-component-id="CMP-LND-ArticleShare">
      <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-text-muted)]">
        Compartir
      </span>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? 'Enlace copiado al portapapeles' : 'Copiar enlace del artículo'}
        className={linkClass}
      >
        <Icon name={copied ? 'check' : 'link'} size={16} />
        {copied ? 'Copiado' : 'Copiar enlace'}
      </button>
      <a
        href={xIntent}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Compartir en X"
        className={linkClass}
      >
        <Icon name="globe" size={16} />X
      </a>
      <a
        href={linkedInIntent}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Compartir en LinkedIn"
        className={linkClass}
      >
        <Icon name="network" size={16} />
        LinkedIn
      </a>
    </div>
  );
}
