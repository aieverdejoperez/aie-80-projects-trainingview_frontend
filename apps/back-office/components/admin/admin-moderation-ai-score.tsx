'use client';

import type { ModerationAiScore } from '@/features/admin/api/contracts/moderation.contract';

// CMP-R025.C03-AiScorePanel — 7 dimensiones con barras horizontales + explanation.

interface AdminModerationAiScoreProps {
  score: ModerationAiScore;
}

const DIMENSIONS: Array<{
  key: keyof Omit<ModerationAiScore, 'explanation'>;
  label: string;
}> = [
  { key: 'pii', label: 'PII (datos personales)' },
  { key: 'offensive', label: 'Ofensivo' },
  { key: 'spam', label: 'Spam' },
  { key: 'medical_third_party', label: 'Médico de terceros' },
  { key: 'copyright', label: 'Copyright' },
  { key: 'minor_safety', label: 'Seguridad menores' },
  { key: 'impersonation', label: 'Suplantación' },
];

const FLAG_THRESHOLD = 0.5;

export function AdminModerationAiScore({ score }: AdminModerationAiScoreProps) {
  const flagged = DIMENSIONS.filter((d) => score[d.key] >= FLAG_THRESHOLD);

  return (
    <div
      className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
      data-component-id="CMP-R025.C03-AiScorePanel"
    >
      <div>
        <h3 className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]">
          AI pre-screening
        </h3>
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          AWS Comprehend / Rekognition · 7 dimensiones · flag &gt;= 0.5
        </p>
      </div>

      <div className="flex flex-col gap-2">
        {DIMENSIONS.map((d) => {
          const v = score[d.key];
          const isFlag = v >= FLAG_THRESHOLD;
          return (
            <div key={d.key} className="grid grid-cols-[120px_1fr_40px] items-center gap-2">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
                {d.label}
              </span>
              <div className="relative h-3 overflow-hidden rounded-md bg-[color:var(--color-surface-muted)]">
                <div
                  className="absolute inset-y-0 left-0"
                  style={{
                    width: `${Math.round(v * 100)}%`,
                    background: isFlag
                      ? 'color-mix(in srgb, var(--color-primary-deep) 60%, transparent)'
                      : 'color-mix(in srgb, var(--color-accent) 50%, transparent)',
                  }}
                  aria-label={`${d.label}: ${(v * 100).toFixed(0)}%`}
                />
              </div>
              <span
                className="text-right font-mono text-[10.5px] tabular-nums"
                style={{
                  color: isFlag ? 'var(--color-primary-deep)' : 'var(--color-text-muted)',
                  fontWeight: isFlag ? 700 : 400,
                }}
              >
                {(v * 100).toFixed(0)}%
              </span>
            </div>
          );
        })}
      </div>

      {flagged.length > 0 && (
        <div className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12px] leading-relaxed text-[color:var(--color-text)]">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-primary-deep)]">
            Flag activo ({flagged.length})
          </span>
          <p className="mt-1">{score.explanation}</p>
        </div>
      )}
    </div>
  );
}
