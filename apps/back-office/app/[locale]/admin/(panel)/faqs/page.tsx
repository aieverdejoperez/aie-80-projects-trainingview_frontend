'use client';

import {
  type CreateFaqInput,
  FAQ_CATEGORIES,
  type FaqItem,
  type UpdateFaqInput,
  createFaq,
  deleteFaq,
  fetchFaqs,
  setFaqActive,
  updateFaq,
} from '@/features/admin/api/contracts/faqs.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useEffect, useMemo, useState } from 'react';

// PAGE-R025.C20-faqs — Gestión centralizada de FAQs del centro de ayuda y soporte.

export default function AdminFaqsPage() {
  useRequirePermission('faqs.read');

  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filtros
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [filterLocale, setFilterLocale] = useState<string>('all');
  const [filterSearch, setFilterSearch] = useState<string>('');

  // Modales / Drawers
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingFaq, setEditingFaq] = useState<FaqItem | null>(null);
  const [deletingFaq, setDeletingFaq] = useState<FaqItem | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Form State
  const [formCategory, setFormCategory] = useState<string>('cuenta');
  const [formQuestion, setFormQuestion] = useState<string>('');
  const [formAnswer, setFormAnswer] = useState<string>('');
  const [formLocale, setFormLocale] = useState<string>('es');
  const [formSortOrder, setFormSortOrder] = useState<number>(1);
  const [formIsActive, setFormIsActive] = useState<boolean>(true);
  const [formTab, setFormTab] = useState<'edit' | 'preview'>('edit');
  const [formError, setFormError] = useState<string | null>(null);

  // Vista expandida de filas
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchFaqs();
      setFaqs(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar las preguntas frecuentes');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const filteredFaqs = useMemo(() => {
    return faqs.filter((faq) => {
      if (filterCategory !== 'all' && faq.category !== filterCategory) return false;
      if (filterStatus === 'active' && !faq.isActive) return false;
      if (filterStatus === 'inactive' && faq.isActive) return false;
      if (filterLocale !== 'all' && faq.locale !== filterLocale) return false;
      if (filterSearch) {
        const query = filterSearch.toLowerCase();
        const matchQ = faq.question.toLowerCase().includes(query);
        const matchA = faq.answer.toLowerCase().includes(query);
        const matchC = faq.category.toLowerCase().includes(query);
        if (!matchQ && !matchA && !matchC) return false;
      }
      return true;
    });
  }, [faqs, filterCategory, filterStatus, filterLocale, filterSearch]);

  // Métricas
  const totalFaqs = faqs.length;
  const activeFaqs = faqs.filter((f) => f.isActive).length;
  const totalViews = faqs.reduce((acc, f) => acc + f.views, 0);
  const totalHelpful = faqs.reduce((acc, f) => acc + f.helpfulVotes, 0);
  const totalNotHelpful = faqs.reduce((acc, f) => acc + f.notHelpfulVotes, 0);
  const satisfactionRate =
    totalHelpful + totalNotHelpful > 0
      ? Math.round((totalHelpful / (totalHelpful + totalNotHelpful)) * 100)
      : 100;

  function toggleExpand(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function handleOpenCreate() {
    setEditingFaq(null);
    setFormCategory('cuenta');
    setFormQuestion('');
    setFormAnswer('');
    setFormLocale('es');
    setFormSortOrder(faqs.length + 1);
    setFormIsActive(true);
    setFormTab('edit');
    setFormError(null);
    setIsEditorOpen(true);
  }

  function handleOpenEdit(faq: FaqItem) {
    setEditingFaq(faq);
    setFormCategory(faq.category);
    setFormQuestion(faq.question);
    setFormAnswer(faq.answer);
    setFormLocale(faq.locale);
    setFormSortOrder(faq.sortOrder);
    setFormIsActive(faq.isActive);
    setFormTab('edit');
    setFormError(null);
    setIsEditorOpen(true);
  }

  async function handleToggleActive(faq: FaqItem) {
    const nextActive = !faq.isActive;
    try {
      await setFaqActive(faq.id, nextActive);
      setFaqs((prev) =>
        prev.map((item) => (item.id === faq.id ? { ...item, isActive: nextActive } : item)),
      );
      await emitAudit({
        action: 'admin.faqs.toggle_active',
        entity: { type: 'faq_item', id: faq.id },
        severity: 'INFO',
        reason: `FAQ '${faq.question.slice(0, 40)}...' ${nextActive ? 'activada' : 'desactivada'}`,
      });
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al cambiar estado');
    }
  }

  async function handleSaveFaq(e: React.FormEvent) {
    e.preventDefault();
    if (!formQuestion.trim()) {
      setFormError('La pregunta no puede estar vacía.');
      return;
    }
    if (!formAnswer.trim()) {
      setFormError('La respuesta no puede estar vacía.');
      return;
    }

    setIsSaving(true);
    setFormError(null);

    try {
      if (editingFaq) {
        const payload: UpdateFaqInput = {
          category: formCategory,
          question: formQuestion.trim(),
          answer: formAnswer.trim(),
          locale: formLocale,
          sortOrder: formSortOrder,
          isActive: formIsActive,
        };
        const updated = await updateFaq(editingFaq.id, payload);
        setFaqs((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
        await emitAudit({
          action: 'admin.faqs.update',
          entity: { type: 'faq_item', id: updated.id },
          severity: 'INFO',
          reason: `FAQ editada: ${updated.question.slice(0, 40)}...`,
        });
      } else {
        const payload: CreateFaqInput = {
          category: formCategory,
          question: formQuestion.trim(),
          answer: formAnswer.trim(),
          locale: formLocale,
          sortOrder: formSortOrder,
          isActive: formIsActive,
        };
        const created = await createFaq(payload);
        setFaqs((prev) => [created, ...prev]);
        await emitAudit({
          action: 'admin.faqs.create',
          entity: { type: 'faq_item', id: created.id },
          severity: 'INFO',
          reason: `FAQ creada: ${created.question.slice(0, 40)}...`,
        });
      }

      setIsEditorOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Error al guardar la FAQ');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteConfirm() {
    if (!deletingFaq) return;
    setIsDeleting(true);
    try {
      await deleteFaq(deletingFaq.id);
      setFaqs((prev) => prev.filter((f) => f.id !== deletingFaq.id));
      await emitAudit({
        action: 'admin.faqs.delete',
        entity: { type: 'faq_item', id: deletingFaq.id },
        severity: 'WARN',
        reason: `FAQ eliminada: ${deletingFaq.question.slice(0, 40)}...`,
      });
      setDeletingFaq(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al eliminar');
    } finally {
      setIsDeleting(false);
    }
  }

  const categoryLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of FAQ_CATEGORIES) {
      map.set(c.id, c.label);
    }
    return map;
  }, []);

  return (
    <div className="flex flex-col gap-6" data-component-id="CMP-R025.C20-FaqsPage">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[color:var(--color-text)]">
            Preguntas Frecuentes (FAQ)
          </h1>
          <p className="text-xs text-[color:var(--color-text-muted)] mt-1">
            Gestión y edición del Centro de Ayuda para autoservicio de soporte técnico, planes y
            sincronización.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-xs font-semibold text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-hover)] disabled:opacity-50 transition-colors"
          >
            <Icon name="refresh" className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            Refrescar
          </button>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="flex items-center gap-1.5 rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-xs font-semibold text-[color:var(--color-on-primary)] hover:bg-[color:var(--color-primary-deep)] transition-colors shadow-sm"
          >
            <Icon name="plus" className="h-3.5 w-3.5" />
            Nueva Pregunta
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3">
          <span className="text-[11px] font-semibold text-[color:var(--color-text-muted)] uppercase tracking-wider">
            Total FAQs
          </span>
          <div className="text-2xl font-bold text-[color:var(--color-text)] mt-1">{totalFaqs}</div>
          <div className="text-[11px] text-[color:var(--color-text-muted)] mt-0.5">
            {activeFaqs} activas ({totalFaqs - activeFaqs} inactivas)
          </div>
        </div>

        <div className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3">
          <span className="text-[11px] font-semibold text-[color:var(--color-text-muted)] uppercase tracking-wider">
            Categorías
          </span>
          <div className="text-2xl font-bold text-[color:var(--color-text)] mt-1">
            {FAQ_CATEGORIES.length}
          </div>
          <div className="text-[11px] text-[color:var(--color-text-muted)] mt-0.5">
            Estructura temática activa
          </div>
        </div>

        <div className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3">
          <span className="text-[11px] font-semibold text-[color:var(--color-text-muted)] uppercase tracking-wider">
            Lecturas Totales
          </span>
          <div className="text-2xl font-bold text-[color:var(--color-text)] mt-1">
            {totalViews.toLocaleString()}
          </div>
          <div className="text-[11px] text-[color:var(--color-text-muted)] mt-0.5">
            Consultas resueltas
          </div>
        </div>

        <div className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3">
          <span className="text-[11px] font-semibold text-[color:var(--color-text-muted)] uppercase tracking-wider">
            Satisfacción
          </span>
          <div className="text-2xl font-bold text-[color:var(--color-olive)] mt-1">
            {satisfactionRate}%
          </div>
          <div className="text-[11px] text-[color:var(--color-text-muted)] mt-0.5">
            {totalHelpful} útiles / {totalNotHelpful} no útiles
          </div>
        </div>
      </div>

      {/* Toolbar & Filters */}
      <div className="flex flex-col sm:flex-row gap-3 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3">
        <div className="flex-1 relative">
          <Icon
            name="search"
            className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[color:var(--color-text-muted)]"
          />
          <input
            type="text"
            placeholder="Buscar por pregunta, respuesta o categoría..."
            value={filterSearch}
            onChange={(e) => setFilterSearch(e.target.value)}
            className="w-full rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-bg)] py-1.5 pl-8 pr-3 text-xs text-[color:var(--color-text)] placeholder-[color:var(--color-text-muted)] focus:outline-none focus:ring-1 focus:ring-[color:var(--color-primary)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Categoría */}
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            aria-label="Filtrar por categoría"
            className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-bg)] px-2.5 py-1.5 text-xs text-[color:var(--color-text)] focus:outline-none focus:ring-1 focus:ring-[color:var(--color-primary)]"
          >
            <option value="all">Todas las categorías</option>
            {FAQ_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          {/* Estado */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as 'all' | 'active' | 'inactive')}
            aria-label="Filtrar por estado"
            className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-bg)] px-2.5 py-1.5 text-xs text-[color:var(--color-text)] focus:outline-none focus:ring-1 focus:ring-[color:var(--color-primary)]"
          >
            <option value="all">Todos los estados</option>
            <option value="active">Activas</option>
            <option value="inactive">Inactivas</option>
          </select>

          {/* Idioma */}
          <select
            value={filterLocale}
            onChange={(e) => setFilterLocale(e.target.value)}
            aria-label="Filtrar por idioma"
            className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-bg)] px-2.5 py-1.5 text-xs text-[color:var(--color-text)] focus:outline-none focus:ring-1 focus:ring-[color:var(--color-primary)]"
          >
            <option value="all">Todos los idiomas</option>
            <option value="es">Español (es)</option>
            <option value="en">English (en)</option>
            <option value="ca">Català (ca)</option>
          </select>
        </div>
      </div>

      {/* Content Table / Cards */}
      <div className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-[color:var(--color-text-muted)]">
            Cargando preguntas frecuentes...
          </div>
        ) : error ? (
          <div className="p-8 text-center text-xs text-[color:var(--color-danger)]">{error}</div>
        ) : filteredFaqs.length === 0 ? (
          <div className="p-8 text-center text-xs text-[color:var(--color-text-muted)]">
            No se encontraron preguntas frecuentes con los filtros actuales.
          </div>
        ) : (
          <div className="divide-y divide-[color:var(--color-border-soft)]">
            {filteredFaqs.map((faq) => {
              const isExpanded = expandedIds.has(faq.id);
              const categoryLabel = categoryLabelMap.get(faq.category) ?? faq.category;

              return (
                <div
                  key={faq.id}
                  className="p-4 transition-colors hover:bg-[color:var(--color-surface-hover)]"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="inline-flex items-center gap-1 rounded bg-[color:var(--color-primary-light)] px-2 py-0.5 text-[10.5px] font-semibold text-[color:var(--color-olive)]">
                          {categoryLabel}
                        </span>
                        <span className="rounded bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 text-[10px] uppercase font-mono text-[color:var(--color-text-muted)]">
                          {faq.locale}
                        </span>
                        <span className="text-[11px] text-[color:var(--color-text-muted)]">
                          Orden: #{faq.sortOrder}
                        </span>
                        {!faq.isActive && (
                          <span className="rounded bg-[color:var(--color-danger-light)] px-1.5 py-0.5 text-[10px] font-semibold text-[color:var(--color-danger)]">
                            Inactiva
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleExpand(faq.id)}
                        className="text-left font-semibold text-sm text-[color:var(--color-text)] hover:text-[color:var(--color-olive)] transition-colors flex items-center gap-2 group"
                      >
                        <span>{faq.question}</span>
                        <Icon
                          name={isExpanded ? 'chevron-up' : 'chevron-down'}
                          className="h-3.5 w-3.5 text-[color:var(--color-text-muted)] group-hover:text-[color:var(--color-olive)] shrink-0 transition-transform"
                        />
                      </button>

                      {isExpanded ? (
                        <div className="mt-3 rounded-md bg-[color:var(--color-bg)] p-3 text-xs leading-relaxed text-[color:var(--color-text)] whitespace-pre-wrap border border-[color:var(--color-border-soft)]">
                          {faq.answer}
                        </div>
                      ) : (
                        <p className="mt-1 text-xs text-[color:var(--color-text-muted)] line-clamp-1">
                          {faq.answer}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3 shrink-0 pt-1">
                      {/* Stats */}
                      <div className="hidden md:flex flex-col items-end text-[11px] text-[color:var(--color-text-muted)]">
                        <span>{faq.views} vistas</span>
                        <span>
                          👍 {faq.helpfulVotes} · 👎 {faq.notHelpfulVotes}
                        </span>
                      </div>

                      {/* Active toggle */}
                      <button
                        type="button"
                        onClick={() => void handleToggleActive(faq)}
                        title={faq.isActive ? 'Desactivar FAQ' : 'Activar FAQ'}
                        className={cn(
                          'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none',
                          faq.isActive
                            ? 'bg-[color:var(--color-accent)]'
                            : 'bg-[color:var(--color-border-soft)]',
                        )}
                      >
                        <span
                          className={cn(
                            'pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out',
                            faq.isActive ? 'translate-x-4' : 'translate-x-0',
                          )}
                        />
                      </button>

                      {/* Edit & Delete actions */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(faq)}
                          className="flex h-7 w-7 items-center justify-center rounded text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)] transition-colors"
                          title="Editar"
                        >
                          <Icon name="edit" className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingFaq(faq)}
                          className="flex h-7 w-7 items-center justify-center rounded text-[color:var(--color-danger)] hover:bg-[color:var(--color-danger-light)] transition-colors"
                          title="Eliminar"
                        >
                          <Icon name="trash" className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Editor Drawer / Modal */}
      {isEditorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="relative w-full max-w-2xl rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-6 shadow-2xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between border-b border-[color:var(--color-border-soft)] pb-4">
              <h2 className="text-base font-bold text-[color:var(--color-text)]">
                {editingFaq ? 'Editar Pregunta Frecuente' : 'Nueva Pregunta Frecuente'}
              </h2>
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                className="text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]"
              >
                <Icon name="close" className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveFaq}
              className="flex flex-col gap-4 overflow-y-auto pt-4 flex-1 pr-1"
            >
              {formError && (
                <div className="rounded bg-[color:var(--color-danger-light)] p-2.5 text-xs text-[color:var(--color-danger)]">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[color:var(--color-text-muted)] uppercase mb-1">
                    Categoría
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-bg)] px-2.5 py-1.5 text-xs text-[color:var(--color-text)] focus:outline-none focus:ring-1 focus:ring-[color:var(--color-primary)]"
                  >
                    {FAQ_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[color:var(--color-text-muted)] uppercase mb-1">
                    Idioma
                  </label>
                  <select
                    value={formLocale}
                    onChange={(e) => setFormLocale(e.target.value)}
                    className="w-full rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-bg)] px-2.5 py-1.5 text-xs text-[color:var(--color-text)] focus:outline-none focus:ring-1 focus:ring-[color:var(--color-primary)]"
                  >
                    <option value="es">Español (es)</option>
                    <option value="en">English (en)</option>
                    <option value="ca">Català (ca)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[color:var(--color-text-muted)] uppercase mb-1">
                    Orden de Clasificación
                  </label>
                  <input
                    type="number"
                    value={formSortOrder}
                    onChange={(e) => setFormSortOrder(Number(e.target.value))}
                    min={0}
                    className="w-full rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-bg)] px-2.5 py-1.5 text-xs text-[color:var(--color-text)] focus:outline-none focus:ring-1 focus:ring-[color:var(--color-primary)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[color:var(--color-text-muted)] uppercase mb-1">
                  Pregunta
                </label>
                <input
                  type="text"
                  placeholder="¿Cómo sincronizo mis actividades desde Garmin?"
                  value={formQuestion}
                  onChange={(e) => setFormQuestion(e.target.value)}
                  className="w-full rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-bg)] px-3 py-2 text-xs text-[color:var(--color-text)] focus:outline-none focus:ring-1 focus:ring-[color:var(--color-primary)]"
                />
              </div>

              <div className="flex flex-col flex-1">
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-semibold text-[color:var(--color-text-muted)] uppercase">
                    Respuesta
                  </label>
                  <div className="flex items-center gap-1 rounded bg-[color:var(--color-bg)] p-0.5 border border-[color:var(--color-border-soft)]">
                    <button
                      type="button"
                      onClick={() => setFormTab('edit')}
                      className={cn(
                        'rounded px-2 py-0.5 text-[10.5px] font-semibold transition-colors',
                        formTab === 'edit'
                          ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text)]'
                          : 'text-[color:var(--color-text-muted)]',
                      )}
                    >
                      Editor
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormTab('preview')}
                      className={cn(
                        'rounded px-2 py-0.5 text-[10.5px] font-semibold transition-colors',
                        formTab === 'preview'
                          ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text)]'
                          : 'text-[color:var(--color-text-muted)]',
                      )}
                    >
                      Vista Previa
                    </button>
                  </div>
                </div>

                {formTab === 'edit' ? (
                  <textarea
                    rows={6}
                    placeholder="Escribe la respuesta detallada. Puedes usar saltos de línea y explicaciones claras..."
                    value={formAnswer}
                    onChange={(e) => setFormAnswer(e.target.value)}
                    className="w-full rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-bg)] p-3 text-xs leading-relaxed text-[color:var(--color-text)] focus:outline-none focus:ring-1 focus:ring-[color:var(--color-primary)] resize-none"
                  />
                ) : (
                  <div className="h-36 overflow-y-auto rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-bg)] p-3 text-xs leading-relaxed text-[color:var(--color-text)] whitespace-pre-wrap">
                    {formAnswer || (
                      <span className="text-[color:var(--color-text-muted)] italic">
                        La vista previa aparecerá aquí al escribir la respuesta.
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="formIsActive"
                  checked={formIsActive}
                  onChange={(e) => setFormIsActive(e.target.checked)}
                  className="rounded border-[color:var(--color-border-soft)] text-[color:var(--color-olive)] focus:ring-[color:var(--color-primary)]"
                />
                <label
                  htmlFor="formIsActive"
                  className="text-xs font-medium text-[color:var(--color-text)] select-none cursor-pointer"
                >
                  Publicar inmediatamente (Activa en la web y soporte)
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-[color:var(--color-border-soft)] pt-4 mt-2">
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-xs font-semibold text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-hover)] transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-xs font-semibold text-[color:var(--color-on-primary)] hover:bg-[color:var(--color-primary-deep)] disabled:opacity-50 transition-colors shadow-sm"
                >
                  {isSaving ? 'Guardando...' : editingFaq ? 'Guardar Cambios' : 'Crear FAQ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingFaq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-md rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-6 shadow-2xl">
            <h3 className="text-base font-bold text-[color:var(--color-danger)] flex items-center gap-2">
              <Icon name="trash" className="h-4 w-4" />
              ¿Eliminar Pregunta Frecuente?
            </h3>
            <p className="text-xs text-[color:var(--color-text-muted)] mt-2 leading-relaxed">
              Estás a punto de eliminar permanentemente la siguiente pregunta:
            </p>
            <p className="text-xs font-semibold text-[color:var(--color-text)] mt-2 p-2 rounded bg-[color:var(--color-bg)] border border-[color:var(--color-border-soft)]">
              "{deletingFaq.question}"
            </p>
            <p className="text-[11px] text-[color:var(--color-text-muted)] mt-2">
              Esta acción no se puede deshacer. Se emitirá un registro de auditoría de seguridad.
            </p>
            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setDeletingFaq(null)}
                disabled={isDeleting}
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-xs font-semibold text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-hover)] disabled:opacity-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteConfirm()}
                disabled={isDeleting}
                className="rounded-md bg-[color:var(--color-danger)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[color:var(--color-danger)]/90 disabled:opacity-50 transition-colors shadow-sm"
              >
                {isDeleting ? 'Eliminando...' : 'Sí, eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
