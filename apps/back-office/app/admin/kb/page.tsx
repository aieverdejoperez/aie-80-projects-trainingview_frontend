'use client';

import { AdminShell } from '@/components/admin/admin-shell';
import {
  type KbAdmin,
  type KbArticle,
  type KbCategory,
  fetchKbAdmin,
  patchKbArticle,
} from '@/features/admin/api/contracts/kb-tickets.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { cn } from '@shared/utils/cn';
import { useEffect, useMemo, useState } from 'react';

// PAGE-R025.C16-kb — Editor MDX + categorías + métricas + publish/unpublish.

const CATEGORY_LABEL: Record<KbCategory, string> = {
  getting_started: 'Empezar',
  planning: 'Planificación',
  siku_ai: 'SIKU AI',
  billing: 'Facturación',
  integrations: 'Integraciones',
  social: 'Social',
  troubleshooting: 'Solución problemas',
  admin_partner: 'Partners',
};

const STATUS_TONE: Record<KbArticle['status'], { bg: string; label: string }> = {
  draft: { bg: 'var(--color-text-muted)', label: 'DRAFT' },
  published: { bg: 'var(--color-accent)', label: 'PUBLISHED' },
  archived: { bg: 'var(--color-text-faint)', label: 'ARCHIVED' },
};

export default function AdminKbPage() {
  useRequirePermission('kb.read');
  const [data, setData] = useState<KbAdmin | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterCategory, setFilterCategory] = useState<'all' | KbCategory>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | KbArticle['status']>('all');
  const [filterText, setFilterText] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<{
    title: string;
    body: string;
    metaDescription: string;
  } | null>(null);

  async function reload() {
    setLoading(true);
    try {
      const res = await fetchKbAdmin();
      setData(res);
      if (!selectedId && res.articles.length > 0) setSelectedId(res.articles[0]!.id);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredArticles = useMemo(() => {
    if (!data) return [];
    return data.articles.filter((a) => {
      if (filterCategory !== 'all' && a.category !== filterCategory) return false;
      if (filterStatus !== 'all' && a.status !== filterStatus) return false;
      if (
        filterText &&
        !a.title.toLowerCase().includes(filterText.toLowerCase()) &&
        !a.slug.toLowerCase().includes(filterText.toLowerCase())
      )
        return false;
      return true;
    });
  }, [data, filterCategory, filterStatus, filterText]);

  const selected = data?.articles.find((a) => a.id === selectedId) ?? null;

  async function handleSave() {
    if (!selected || !editing) return;
    await patchKbArticle(selected.id, {
      title: editing.title,
      body: editing.body,
      metaDescription: editing.metaDescription,
    });
    await emitAudit({
      action: 'admin.kb.update',
      entity: { type: 'kb_article', id: selected.id },
      severity: 'INFO',
      reason: `KB ${selected.slug} actualizado`,
    });
    setEditing(null);
    void reload();
  }

  async function handleStatusChange(article: KbArticle, status: KbArticle['status']) {
    await patchKbArticle(article.id, { status });
    await emitAudit({
      action:
        status === 'published'
          ? 'admin.kb.publish'
          : status === 'archived'
            ? 'admin.kb.archive'
            : 'admin.kb.unpublish',
      entity: { type: 'kb_article', id: article.id },
      severity: 'INFO',
      reason: `KB ${article.slug} → ${status}`,
    });
    void reload();
  }

  if (loading || !data) {
    return (
      <AdminShell pageTitle="Knowledge Base" crumb="R025 · C16">
        <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          Cargando…
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell pageTitle="Knowledge Base" crumb="R025 · C16">
      <div className="flex flex-col gap-4">
        {/* Métricas */}
        <div className="grid grid-cols-5 gap-3" data-component-id="CMP-R025.C16-Metrics">
          <Metric label="Total" value={`${data.metrics.totalArticles}`} />
          <Metric label="Published" value={`${data.metrics.publishedCount}`} />
          <Metric label="Draft" value={`${data.metrics.draftCount}`} />
          <Metric label="Reads 30d" value={data.metrics.totalReads30d.toLocaleString('es-ES')} />
          <Metric
            label="Avg deflection"
            value={`${(data.metrics.avgDeflectionRate * 100).toFixed(0)}%`}
          />
        </div>

        {/* Toolbar */}
        <div
          className="flex flex-wrap items-center gap-2 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-2"
          data-component-id="CMP-R025.C16-Toolbar"
        >
          <input
            type="search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Buscar título/slug…"
            className="flex-1 min-w-[180px] rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12.5px] outline-none focus-visible:border-[color:var(--color-primary)]"
            data-component-id="CMP-R025.C16-Search"
          />
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value as 'all' | KbCategory)}
            className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 font-mono text-[10.5px] uppercase tracking-[0.06em] outline-none focus-visible:border-[color:var(--color-primary)]"
            data-component-id="CMP-R025.C16-CategoryFilter"
          >
            <option value="all">Todas categorías</option>
            {(Object.keys(CATEGORY_LABEL) as KbCategory[]).map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABEL[c]} ({data.categoryCounts[c] ?? 0})
              </option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as 'all' | KbArticle['status'])}
            className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 font-mono text-[10.5px] uppercase tracking-[0.06em] outline-none focus-visible:border-[color:var(--color-primary)]"
            data-component-id="CMP-R025.C16-StatusFilter"
          >
            <option value="all">Todos status</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
            {filteredArticles.length} / {data.articles.length}
          </span>
        </div>

        <div className="grid grid-cols-[360px_1fr] gap-4">
          {/* Lista artículos */}
          <ul
            className="flex flex-col gap-1 overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-1.5 shadow-[var(--shadow-sm)]"
            data-component-id="CMP-R025.C16-ArticleList"
          >
            {filteredArticles.length === 0 && (
              <li className="px-3 py-4 text-center font-mono text-[10.5px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
                Sin artículos
              </li>
            )}
            {filteredArticles.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(a.id);
                    setEditing(null);
                  }}
                  className={cn(
                    'flex w-full flex-col gap-1 rounded-md border px-2.5 py-2 text-left transition-colors',
                    selectedId === a.id
                      ? 'border-[color:var(--color-primary)] bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)]'
                      : 'border-transparent hover:border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-muted)]',
                  )}
                  data-component-id={`CMP-R025.C16-ArticleItem-${a.id}`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded-sm px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em]"
                      style={{
                        background: STATUS_TONE[a.status].bg,
                        color: 'rgb(255 255 255)',
                      }}
                    >
                      {STATUS_TONE[a.status].label}
                    </span>
                    <code className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
                      v{a.version}
                    </code>
                  </div>
                  <div className="text-[12.5px] font-semibold leading-tight text-[color:var(--color-text-strong)]">
                    {a.title}
                  </div>
                  <code className="font-mono text-[10px] text-[color:var(--color-text-muted)]">
                    /{a.slug}
                  </code>
                  <div className="flex items-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.06em] text-[color:var(--color-text-faint)]">
                    <span>{CATEGORY_LABEL[a.category]}</span>
                    <span>·</span>
                    <span>{a.reads.toLocaleString('es-ES')} reads</span>
                    {a.helpfulVotes > 0 && (
                      <>
                        <span>·</span>
                        <span>👍 {a.helpfulVotes}</span>
                      </>
                    )}
                  </div>
                </button>
              </li>
            ))}
          </ul>

          {/* Editor + preview */}
          <div
            className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
            data-component-id="CMP-R025.C16-Editor"
          >
            {selected ? (
              <>
                <header className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="rounded-sm px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em]"
                        style={{
                          background: STATUS_TONE[selected.status].bg,
                          color: 'rgb(255 255 255)',
                        }}
                      >
                        {STATUS_TONE[selected.status].label}
                      </span>
                      <code className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
                        v{selected.version} · {CATEGORY_LABEL[selected.category]}
                      </code>
                    </div>
                    <h3 className="mt-1 font-[family-name:var(--font-display)] text-[16px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                      {selected.title}
                    </h3>
                    <code className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                      /{selected.slug}
                    </code>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    {selected.status === 'draft' && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(selected, 'published')}
                        className="rounded-md bg-[color:var(--color-accent)] px-2.5 py-1 text-[11px] font-semibold transition-opacity hover:opacity-90"
                        style={{ color: 'rgb(255 255 255)' }}
                        data-component-id="CMP-R025.C16-PublishBtn"
                      >
                        ✓ Publish
                      </button>
                    )}
                    {selected.status === 'published' && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(selected, 'draft')}
                        className="rounded-md border border-[color:var(--color-border)] px-2.5 py-1 text-[11px] font-semibold transition-colors hover:bg-[color:var(--color-surface-muted)]"
                        data-component-id="CMP-R025.C16-UnpublishBtn"
                      >
                        ↶ Unpublish
                      </button>
                    )}
                    {!editing ? (
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            title: selected.title,
                            body: selected.body,
                            metaDescription: selected.metaDescription,
                          })
                        }
                        className="rounded-md bg-[color:var(--color-primary)] px-2.5 py-1 text-[11px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)]"
                        style={{ color: 'rgb(255 255 255)' }}
                        data-component-id="CMP-R025.C16-EditBtn"
                      >
                        ✎ Editar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setEditing(null)}
                        className="rounded-md border border-[color:var(--color-border)] px-2.5 py-1 text-[11px] font-semibold transition-colors hover:bg-[color:var(--color-surface-muted)]"
                        data-component-id="CMP-R025.C16-CancelEditBtn"
                      >
                        Cancelar
                      </button>
                    )}
                  </div>
                </header>

                {/* Métricas artículo */}
                <div
                  className="grid grid-cols-4 gap-2"
                  data-component-id="CMP-R025.C16-ArticleStats"
                >
                  <Stat label="Reads" value={selected.reads.toLocaleString('es-ES')} />
                  <Stat label="👍" value={`${selected.helpfulVotes}`} />
                  <Stat label="👎" value={`${selected.notHelpfulVotes}`} />
                  <Stat
                    label="Deflection"
                    value={`${(selected.ticketDeflectionRate * 100).toFixed(0)}%`}
                  />
                </div>

                {editing ? (
                  <>
                    <Field label="Título">
                      <input
                        type="text"
                        value={editing.title}
                        onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                        className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[13px] outline-none focus-visible:border-[color:var(--color-primary)]"
                        data-component-id="CMP-R025.C16-TitleInput"
                      />
                    </Field>
                    <Field label="Meta description (SEO)">
                      <input
                        type="text"
                        value={editing.metaDescription}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            metaDescription: e.target.value,
                          })
                        }
                        maxLength={160}
                        className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12.5px] outline-none focus-visible:border-[color:var(--color-primary)]"
                        data-component-id="CMP-R025.C16-MetaInput"
                      />
                      <span className="text-right font-mono text-[9.5px] text-[color:var(--color-text-faint)]">
                        {editing.metaDescription.length}/160
                      </span>
                    </Field>
                    <div className="grid grid-cols-2 gap-2">
                      <Field label="Body MDX">
                        <textarea
                          value={editing.body}
                          onChange={(e) => setEditing({ ...editing, body: e.target.value })}
                          className="min-h-[260px] resize-y rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 font-mono text-[11.5px] leading-relaxed outline-none focus-visible:border-[color:var(--color-primary)]"
                          data-component-id="CMP-R025.C16-BodyTextarea"
                        />
                      </Field>
                      <Field label="Preview">
                        <div
                          className="prose prose-sm min-h-[260px] overflow-auto rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-3 text-[12.5px] leading-relaxed text-[color:var(--color-text)]"
                          data-component-id="CMP-R025.C16-Preview"
                        >
                          <MdxPreview src={editing.body} />
                        </div>
                      </Field>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => void handleSave()}
                        className="rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)]"
                        style={{ color: 'rgb(255 255 255)' }}
                        data-component-id="CMP-R025.C16-SaveBtn"
                      >
                        Guardar cambios
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <pre
                      className="min-h-[200px] overflow-auto rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3 font-mono text-[11px] leading-relaxed text-[color:var(--color-text)]"
                      data-component-id="CMP-R025.C16-BodyView"
                    >
                      {selected.body}
                    </pre>
                    <div
                      className="prose prose-sm min-h-[200px] overflow-auto rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3 text-[12.5px] leading-relaxed text-[color:var(--color-text)]"
                      data-component-id="CMP-R025.C16-PreviewStatic"
                    >
                      <MdxPreview src={selected.body} />
                    </div>
                  </div>
                )}
              </>
            ) : (
              <span className="text-[12px] text-[color:var(--color-text-muted)]">
                Sin artículo seleccionado
              </span>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

// Mini renderer MDX (subset · h1/h2/h3, ul, ol, p, strong, code).
function MdxPreview({ src }: { src: string }) {
  const lines = src.split('\n');
  const elements: React.ReactNode[] = [];
  let listBuffer: string[] = [];
  let listType: 'ul' | 'ol' | null = null;

  function flushList(idx: number) {
    if (listBuffer.length === 0) return;
    if (listType === 'ul') {
      elements.push(
        <ul key={`ul-${idx}`} className="my-2 list-disc pl-5">
          {listBuffer.map((it, i) => (
            <li key={i}>{renderInline(it)}</li>
          ))}
        </ul>,
      );
    } else {
      elements.push(
        <ol key={`ol-${idx}`} className="my-2 list-decimal pl-5">
          {listBuffer.map((it, i) => (
            <li key={i}>{renderInline(it)}</li>
          ))}
        </ol>,
      );
    }
    listBuffer = [];
    listType = null;
  }

  lines.forEach((line, idx) => {
    if (line.startsWith('# ')) {
      flushList(idx);
      elements.push(
        <h1
          key={idx}
          className="mt-3 text-[16px] font-bold tracking-[-0.015em] text-[color:var(--color-text-strong)]"
        >
          {line.slice(2)}
        </h1>,
      );
    } else if (line.startsWith('## ')) {
      flushList(idx);
      elements.push(
        <h2
          key={idx}
          className="mt-3 text-[14px] font-semibold tracking-[-0.01em] text-[color:var(--color-text-strong)]"
        >
          {line.slice(3)}
        </h2>,
      );
    } else if (line.startsWith('### ')) {
      flushList(idx);
      elements.push(
        <h3
          key={idx}
          className="mt-2 text-[12.5px] font-semibold text-[color:var(--color-text-strong)]"
        >
          {line.slice(4)}
        </h3>,
      );
    } else if (/^\s*-\s/.test(line)) {
      if (listType !== 'ul') flushList(idx);
      listType = 'ul';
      listBuffer.push(line.replace(/^\s*-\s/, ''));
    } else if (/^\s*\d+\.\s/.test(line)) {
      if (listType !== 'ol') flushList(idx);
      listType = 'ol';
      listBuffer.push(line.replace(/^\s*\d+\.\s/, ''));
    } else if (line.trim().length > 0) {
      flushList(idx);
      elements.push(
        <p key={idx} className="my-1.5 leading-relaxed">
          {renderInline(line)}
        </p>,
      );
    } else {
      flushList(idx);
    }
  });
  flushList(lines.length);

  return <>{elements}</>;
}

function renderInline(text: string): React.ReactNode {
  // **bold** y `code` simples.
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/);
  return parts.map((p, i) => {
    if (p.startsWith('**') && p.endsWith('**')) {
      return <strong key={i}>{p.slice(2, -2)}</strong>;
    }
    if (p.startsWith('`') && p.endsWith('`')) {
      return (
        <code
          key={i}
          className="rounded bg-[color:var(--color-surface-muted)] px-1 font-mono text-[10.5px]"
        >
          {p.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{p}</span>;
  });
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        {label}
      </span>
      {children}
    </label>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-[color:var(--color-surface-muted)] p-2 text-center">
      <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      <div className="mt-0.5 font-mono text-[13px] font-semibold tabular-nums text-[color:var(--color-text-strong)]">
        {value}
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3 shadow-[var(--shadow-sm)]">
      <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      <div
        className="mt-1 font-[family-name:var(--font-display)] text-[18px] font-semibold leading-none tracking-[-0.015em] tabular-nums"
        style={{ color: 'var(--color-text-strong)' }}
      >
        {value}
      </div>
    </div>
  );
}
