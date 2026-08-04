'use client';

import { useState, useMemo } from 'react';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useCatalog, type CatalogRow, type CatalogEntity } from './catalog-context';
import type { SportsCatalogDict } from '@/lib/i18n-admin';

type NodeType = 'root' | 'sport' | 'discipline' | 'exercise' | 'exerciseVariant' | 'metric_root' | 'metric' | 'category_root' | 'category' | 'factor';

interface ProNode {
  id: string;
  type: NodeType;
  name: string;
  depth: number;
  entity: CatalogRow | null;
  entityType: CatalogEntity | null;
  children: ProNode[];
  meta?: any;
}

export function ProCatalogGrid({ t }: { t: SportsCatalogDict }) {
  const catalog = useCatalog();
  const {
    sports,
    disciplines,
    exercises,
    exerciseDefinitions,
    exerciseVariants,
    metrics,
    factors,
    categories,
    openCreate,
    openEdit,
    openTranslations,
  } = catalog;

  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    root_sports: true,
    root_metrics: true,
    root_categories: true,
  });

  const toggleExpand = (id: string) => {
    setExpandedNodes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const tree = useMemo(() => {
    // 1. Deportes -> Disciplinas & Ejercicios
    const sportsNodes: ProNode[] = sports.rows.map((sport) => {
      const sportDisciplines = disciplines.rows.filter((d) => d.sportId === sport.id);
      const sportExercises = exercises.rows.filter((e) => e.sportId === sport.id);

      const children: ProNode[] = [
        ...sportDisciplines.map((d) => {
          const discExercises = exerciseDefinitions.rows.filter((e) => e.disciplineId === d.id);
          
          return {
            id: `disc_${d.id}`,
            type: 'discipline' as NodeType,
            name: d.name,
            depth: 2,
            entity: d,
            entityType: 'discipline' as CatalogEntity,
            children: discExercises.map((e) => {
              const eVariants = exerciseVariants.rows.filter((v) => v.exerciseId === e.id);
              return {
                id: `execDef_${e.id}`,
                type: 'exercise' as NodeType,
                name: e.name,
                depth: 3,
                entity: e,
                entityType: 'exerciseDefinition' as CatalogEntity,
                meta: e,
                children: eVariants.map((v) => ({
                  id: `var_${v.id}`,
                  type: 'exerciseVariant' as NodeType,
                  name: v.name,
                  depth: 4,
                  entity: v,
                  entityType: 'exerciseVariant' as CatalogEntity,
                  meta: v,
                  children: [],
                })),
              };
            }),
            meta: d,
          };
        }),
        ...sportExercises.map((e) => {
          const eVariants = exerciseVariants.rows.filter(v => v.exerciseId === e.id);
          return {
            id: `exec_${e.id}`,
            type: 'exercise' as NodeType,
            name: e.name,
            depth: 2,
            entity: e,
            entityType: 'exercise' as CatalogEntity,
            children: eVariants.map(v => ({
              id: `var_legacy_${v.id}`,
              type: 'exerciseVariant' as NodeType,
              name: v.name,
              depth: 3,
              entity: v,
              entityType: 'exerciseVariant' as CatalogEntity,
              children: [],
              meta: v,
            })),
            meta: e,
          };
        }),
      ];

      return {
        id: `sport_${sport.id}`,
        type: 'sport',
        name: sport.name,
        depth: 1,
        entity: sport,
        entityType: 'sport',
        children,
        meta: sport,
      };
    });

    const sportsRoot: ProNode = {
      id: 'root_sports',
      type: 'root',
      name: t.tabs.sports,
      depth: 0,
      entity: null,
      entityType: null,
      children: sportsNodes,
    };

    // 2. Metrics
    const metricsNodes: ProNode[] = metrics.rows.map((m) => ({
      id: `met_${m.id}`,
      type: 'metric',
      name: m.name,
      depth: 1,
      entity: m,
      entityType: 'metric',
      children: [],
      meta: m,
    }));

    const metricsRoot: ProNode = {
      id: 'root_metrics',
      type: 'root',
      name: t.tabs.metrics,
      depth: 0,
      entity: null,
      entityType: null,
      children: metricsNodes,
    };

    // 3. Categories -> Factors
    const categoriesNodes: ProNode[] = categories.rows.map((cat) => {
      const catFactors = factors.rows.filter((f) => f.categoryId === cat.id);
      const children: ProNode[] = catFactors.map((f) => ({
        id: `fact_${f.id}`,
        type: 'factor',
        name: f.name,
        depth: 2,
        entity: f,
        entityType: 'factor',
        children: [],
        meta: f,
      }));

      return {
        id: `cat_${cat.id}`,
        type: 'category',
        name: cat.name,
        depth: 1,
        entity: cat,
        entityType: 'category',
        children,
        meta: cat,
      };
    });

    const categoriesRoot: ProNode = {
      id: 'root_categories',
      type: 'root',
      name: t.tabs.categories,
      depth: 0,
      entity: null,
      entityType: null,
      children: categoriesNodes,
    };

    return [sportsRoot, metricsRoot, categoriesRoot];
  }, [
    sports.rows,
    disciplines.rows,
    exercises.rows,
    exerciseDefinitions.rows,
    exerciseVariants.rows,
    metrics.rows,
    categories.rows,
    factors.rows,
    t,
  ]);

  const flattenTree = (nodes: ProNode[]): ProNode[] => {
    let flat: ProNode[] = [];
    for (const node of nodes) {
      flat.push(node);
      if (expandedNodes[node.id] && node.children.length > 0) {
        flat = flat.concat(flattenTree(node.children));
      }
    }
    return flat;
  };

  const flatRows = flattenTree(tree);

  const getTypeName = (type: NodeType) => {
    switch (type) {
      case 'sport': return t.tabs.sports;
      case 'discipline': return t.tabs.disciplines;
      case 'exercise': return t.tabs.exercises;
      case 'exerciseVariant': return 'Variante';
      case 'metric': return t.tabs.metrics;
      case 'category': return t.tabs.categories;
      case 'factor': return t.tabs.factors;
      default: return '';
    }
  };

  return (
    <div className="overflow-x-auto rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]">
      <table className="w-full min-w-[640px] text-[12px]">
        <thead className="bg-[color:var(--color-surface-muted)]">
          <tr>
            <th className="px-3 py-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)] text-left">Estructura</th>
            <th className="px-3 py-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)] text-left">Tipo</th>
            <th className="px-3 py-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)] text-left">Detalles</th>
            <th className="px-3 py-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)] text-right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {flatRows.map((row) => {
            const hasChildren = row.children.length > 0;
            const isRoot = row.type === 'root';
            
            return (
              <tr key={row.id} className={cn('border-t border-[color:var(--color-border-soft)]', isRoot && 'bg-[color:var(--color-surface-muted)]/50')}>
                <td className="px-3 py-2 font-semibold">
                  <div className="flex items-center" style={{ paddingLeft: `${row.depth * 1.5}rem` }}>
                    {hasChildren ? (
                      <button
                        type="button"
                        onClick={() => toggleExpand(row.id)}
                        className="mr-2 inline-flex items-center justify-center rounded-sm text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-border-soft)] hover:text-[color:var(--color-text-strong)]"
                      >
                        <Icon name={expandedNodes[row.id] ? 'chevron-down' : 'chevron-right'} size={14} />
                      </button>
                    ) : (
                      <div className="mr-2 w-[14px]" />
                    )}
                    
                    {row.entityType && row.entity ? (
                      <button
                        type="button"
                        onClick={() => openEdit(row.entityType!, row.entity!)}
                        className={cn(
                          'flex items-center gap-1.5 text-left transition-colors hover:text-[color:var(--color-primary)] hover:underline cursor-pointer',
                          row.meta && 'isActive' in row.meta && !row.meta.isActive 
                            ? 'text-[color:var(--color-text-muted)] line-through decoration-[1.5px]'
                            : 'text-[color:var(--color-text-strong)]'
                        )}
                        style={{ color: row.type === 'sport' && row.meta?.colorHex ? (row.meta.colorHex as string) : undefined }}
                      >
                        {row.type === 'sport' && row.meta?.colorHex && (
                          <span 
                            className="block h-2 w-2 flex-shrink-0 rounded-full shadow-[0_0_0_1px_rgba(255,255,255,0.1)]" 
                            style={{ backgroundColor: row.meta.colorHex as string }} 
                          />
                        )}
                        <span>{row.name}</span>
                      </button>
                    ) : (
                      <span className={cn(
                        "flex items-center gap-1.5 text-[color:var(--color-text-strong)] font-bold",
                        row.meta && 'isActive' in row.meta && !row.meta.isActive && "text-[color:var(--color-text-muted)] line-through decoration-[1.5px]"
                      )}
                      style={{ color: row.type === 'sport' && row.meta?.colorHex ? (row.meta.colorHex as string) : undefined }}
                      >
                        {row.type === 'sport' && row.meta?.colorHex && (
                          <span 
                            className="block h-2 w-2 flex-shrink-0 rounded-full shadow-[0_0_0_1px_rgba(255,255,255,0.1)]" 
                            style={{ backgroundColor: row.meta.colorHex as string }} 
                          />
                        )}
                        <span>{row.name}</span>
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-3 py-2 text-[11px] text-[color:var(--color-text-muted)]">
                  {getTypeName(row.type)}
                </td>
                <td className="px-3 py-2 text-[11px] text-[color:var(--color-text-muted)]">
                  {row.type === 'sport' && row.meta?.code && <span className="font-mono">{row.meta.code}</span>}
                  {row.type === 'discipline' && row.meta?.code && <span className="font-mono">{row.meta.code}</span>}
                  {row.type === 'metric' && row.meta?.measure && <span>Medida: {row.meta.measure}</span>}
                  {row.type === 'factor' && row.meta?.appliesToAllSports && <span>Todos los deportes</span>}
                </td>
                <td className="px-3 py-2 text-right">
                  <div className="flex items-center justify-end gap-2">
                    {/* Botones de "Añadir" en las cabeceras */}
                    {row.type === 'root' && row.id === 'root_sports' && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); openCreate('sport'); }}
                        className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                      >
                        <Icon name="plus" size={12} strokeWidth={2.5} /> Añadir deporte
                      </button>
                    )}
                    {row.type === 'sport' && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); openCreate('discipline'); }}
                        className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                      >
                        <Icon name="plus" size={12} strokeWidth={2.5} /> Añadir modalidad
                      </button>
                    )}
                    {row.type === 'discipline' && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); openCreate('exerciseDefinition'); }}
                        className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                      >
                        <Icon name="plus" size={12} strokeWidth={2.5} /> Añadir ejercicio
                      </button>
                    )}
                    {row.type === 'exercise' && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); openCreate('exerciseVariant'); }}
                        className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                      >
                        <Icon name="plus" size={12} strokeWidth={2.5} /> Añadir variante
                      </button>
                    )}
                    {row.type === 'exerciseVariant' && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); openCreate('factor'); }}
                          className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                        >
                          <Icon name="plus" size={12} strokeWidth={2.5} /> Añadir factor
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); openCreate('discipline'); }}
                          className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                        >
                          <Icon name="plus" size={12} strokeWidth={2.5} /> Añadir modalidad
                        </button>
                      </>
                    )}
                    {row.type === 'root' && row.id === 'root_metrics' && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); openCreate('metric'); }}
                        className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                      >
                        <Icon name="plus" size={12} strokeWidth={2.5} /> Añadir métrica
                      </button>
                    )}
                    {row.type === 'root' && row.id === 'root_categories' && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); openCreate('category'); }}
                        className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                      >
                        <Icon name="plus" size={12} strokeWidth={2.5} /> Añadir categoría
                      </button>
                    )}
                    {row.type === 'category' && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); openCreate('factor'); }}
                        className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                      >
                        <Icon name="plus" size={12} strokeWidth={2.5} /> Añadir factor
                      </button>
                    )}

                    {/* Separador si hay botones de edición */}
                    {row.entityType && row.entity && (row.type === 'sport' || row.type === 'discipline' || row.type === 'exercise' || row.type === 'category' || row.type === 'exerciseVariant') && (
                      <div className="mx-1 h-4 w-px bg-[color:var(--color-border-soft)]" />
                    )}

                    {/* Botones de edición existentes */}
                    {row.entityType && row.entity && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); openEdit(row.entityType!, row.entity!); }}
                          className="inline-flex h-7 items-center gap-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[11px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)]"
                        >
                          {t.actions.edit}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); openTranslations(row.entityType!, row.entity!); }}
                          className="inline-flex h-7 items-center gap-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[11px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)]"
                        >
                          {t.actions.translations}
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
