import { Icon } from '@shared/ui';

type EmailPreviewCardProps = {
  title: string;
  subtitle?: string;
  locale: string;
  subject: string;
  body: string;
};

export function EmailPreviewCard({
  title,
  subtitle,
  locale,
  subject,
  body,
}: EmailPreviewCardProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]">
      {/* Preview Frame Top Bar */}
      <div className="flex items-center justify-between border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[color:var(--color-border)]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[color:var(--color-border)]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[color:var(--color-border)]" />
          </div>
          <span className="ml-2 font-mono text-[11px] font-medium text-[color:var(--color-text-muted)]">
            {title}
          </span>
        </div>
        <span className="inline-flex items-center rounded bg-[color:var(--color-primary)] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[color:var(--color-on-primary)]">
          {locale}
        </span>
      </div>

      {/* Mock Email Metadata Header */}
      <div className="border-b border-[color:var(--color-border-soft)] p-4 space-y-2 text-xs">
        <div className="flex items-center justify-between text-[color:var(--color-text-muted)]">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-[color:var(--color-text-faint)]">De:</span>
            <span className="font-mono text-[11px]">
              TrainingView &lt;no-reply@trainingview.es&gt;
            </span>
          </div>
          <Icon name="mail" size={14} className="text-[color:var(--color-text-faint)]" />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-[color:var(--color-text-faint)]">Asunto:</span>
          <span className="font-medium text-[color:var(--color-text-strong)]">
            {subject || '(Sin asunto)'}
          </span>
        </div>
      </div>

      {/* Rendered HTML Email Body */}
      <div className="p-4 bg-[color:var(--color-surface-muted)] min-h-[220px]">
        {body ? (
          <iframe
            title={`${title} preview`}
            sandbox=""
            srcDoc={`<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:system-ui,-apple-system,sans-serif;font-size:14px;line-height:1.6;color:var(--color-text-strong);padding:16px;margin:0;background:var(--color-surface);}</style></head><body>${body}</body></html>`}
            className="h-[240px] w-full rounded-lg border border-[color:var(--color-border-soft)] bg-white shadow-xs"
          />
        ) : (
          <div className="flex h-[200px] flex-col items-center justify-center rounded-lg border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 text-center text-[12px] text-[color:var(--color-text-faint)]">
            <Icon name="file-text" size={24} className="mb-2 text-[color:var(--color-border)]" />
            <p>Sin contenido para previsualizar.</p>
          </div>
        )}
      </div>
    </div>
  );
}
