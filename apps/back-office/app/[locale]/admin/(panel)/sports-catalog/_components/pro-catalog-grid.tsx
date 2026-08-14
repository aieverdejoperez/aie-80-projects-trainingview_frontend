'use client';

import type { Discipline, Exercise } from '@/features/admin/api/contracts/sports-catalog.contract';
import type { SportsCatalogDict } from '@/lib/i18n-admin';
// El pictograma sale de la superficie COMPARTIDA (@shared/ui), no del componente
// interno de la app web: importarlo cruzaba la frontera entre apps y lo denuncia
// `audit-cross-app`. Mismo dibujo, un solo dueño.
import { sportGlyphForCode } from '@shared/sports-catalog';
import { Icon, SportGlyph } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useMemo, useState } from 'react';
import { type CatalogEntity, type CatalogRow, useCatalog } from './catalog-context';

type NodeType =
  | 'root'
  | 'sport'
  | 'group'
  | 'discipline'
  | 'disciplineDetail'
  | 'exercise'
  | 'exerciseVariant'
  | 'variantDetail'
  | 'metric_root'
  | 'metric'
  | 'category_root'
  | 'category'
  | 'factor';

/** Claves que la rejilla lee del `meta` de un nodo. El resto viaja sin leerse. */
interface ProNodeMeta {
  code?: string;
  measure?: string;
  sportColor?: string | null;
  sportType?: string;
  isGroup?: boolean;
  appliesToAllSports?: boolean;
  parentVariant?: CatalogRow;
  factorMetadata?: Record<string, unknown> | null;
  [key: string]: unknown;
}

interface ProNode {
  id: string;
  type: NodeType;
  name: string;
  depth: number;
  entity: CatalogRow | null;
  entityType: CatalogEntity | null;
  children: ProNode[];
  /**
   * Datos sueltos que cada tipo de fila adjunta. Era `any`, y en un árbol donde cada nodo
   * lleva una cosa distinta eso significaba que la rejilla podía leer cualquier clave sin
   * que nada avisara. Se declaran las que el componente LEE de verdad —el resto entra por
   * el índice— para que un cambio de nombre en el catálogo rompa aquí y no en pantalla.
   */
  meta?: ProNodeMeta;
}

export function ProCatalogGrid({ t }: { t: SportsCatalogDict }) {
  const catalog = useCatalog();
  const {
    sports,
    disciplines,
    exercises,
    exerciseVariants,
    metrics,
    factors,
    categories,
    openCreate,
    openEdit,
    openTranslations,
    openIntensityZones,
  } = catalog;

  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    root_sports_Deportiva: true,
    root_sports_Generica: true,
    root_sports_Profesional: true,
    root_metrics: true,
    root_categories: true,
  });

  const toggleExpand = (id: string) => {
    setExpandedNodes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const tree = useMemo(() => {
    // 1. Deportes -> Disciplinas & Ejercicios agrupados por tipo
    const allTypes = ['Deportiva', 'Generica', 'Profesional'];
    const sportsRoots: ProNode[] = allTypes.map((sportType) => {
      const typeSports = sports.rows.filter((s) => (s.type || 'Deportiva') === sportType);
      const sportsNodes: ProNode[] = typeSports.map((sport) => {
        const sportColor = sport.colorHex;
        const sportDisciplines = disciplines.rows.filter((d) => d.sportId === sport.id);
        const sportExercises = exercises.rows.filter((e) => e.sportId === sport.id);

        const disciplineChildren: ProNode[] = sportDisciplines.map((d) => {
          const dExercises = exercises.rows.filter(
            (e) =>
              d.exerciseIds?.includes(e.id) ||
              exerciseVariants.rows.some(
                (v) => v.exerciseId === e.id && v.disciplineIds?.includes(d.id),
              ),
          );

          const dExerciseNodes: ProNode[] = dExercises.map((e) => {
            const eVariants = exerciseVariants.rows.filter((v) => v.exerciseId === e.id);
            const variantNodes: ProNode[] = eVariants.map((v) => {
              const vFactors = factors.rows.filter((f) => v.requiredFactorIds?.includes(f.id));
              const factorNodes: ProNode[] = vFactors.map((f) => {
                const factorMeta = v.requiredFactors?.find((rf) => rf.id === f.id)?.metadata;
                return {
                  id: `disc_${d.id}_exec_${e.id}_var_${v.id}_fact_${f.id}`,
                  type: 'factor' as NodeType,
                  name: f.name,
                  depth: 6,
                  entity: f,
                  entityType: 'factor' as CatalogEntity,
                  children: [],
                  meta: { ...f, factorMetadata: factorMeta, sportColor },
                };
              });

              return {
                id: `disc_${d.id}_exec_${e.id}_var_${v.id}`,
                type: 'exerciseVariant' as NodeType,
                name: v.name.startsWith(e.name) ? v.name : `${e.name} - ${v.name}`,
                depth: 5,
                entity: v,
                entityType: 'exerciseVariant' as CatalogEntity,
                children: factorNodes,
                meta: { ...v, sportColor },
              };
            });

            return {
              id: `disc_${d.id}_exec_${e.id}`,
              type: 'exercise' as NodeType,
              name: e.name,
              depth: 4,
              entity: e,
              entityType: 'exercise' as CatalogEntity,
              children: variantNodes,
              meta: { ...e, sportColor },
            };
          });

          return {
            id: `disc_${d.id}`,
            type: 'discipline' as NodeType,
            name: d.name,
            depth: 3,
            entity: d,
            entityType: 'discipline' as CatalogEntity,
            children: dExerciseNodes,
            meta: { ...d, sportColor },
          };
        });

        const exerciseChildren: ProNode[] = sportExercises.map((e) => {
          const eVariants = exerciseVariants.rows.filter((v) => v.exerciseId === e.id);
          return {
            id: `exec_${e.id}`,
            type: 'exercise' as NodeType,
            name: e.name,
            depth: 3,
            entity: e,
            entityType: 'exercise' as CatalogEntity,
            children: eVariants.map((v) => {
              const vFactors = factors.rows.filter((f) => v.requiredFactorIds?.includes(f.id));
              const vDisciplines = disciplines.rows.filter((d) => v.disciplineIds?.includes(d.id));
              return {
                id: `var_${v.id}`,
                type: 'exerciseVariant' as NodeType,
                name: `${e.name} - ${v.name}`,
                depth: 4,
                entity: v,
                entityType: 'exerciseVariant' as CatalogEntity,
                meta: { ...v, sportColor },
                children: (() => {
                  const varChildren: ProNode[] = [];
                  if (vFactors.length > 0) {
                    varChildren.push({
                      id: `var_${v.id}_fact_group`,
                      type: 'group' as NodeType,
                      name: 'Factores requeridos',
                      depth: 5,
                      entity: null,
                      entityType: null,
                      children: vFactors.map((f) => {
                        const factorMeta = v.requiredFactors?.find(
                          (rf) => rf.id === f.id,
                        )?.metadata;
                        return {
                          id: `var_${v.id}_fact_${f.id}`,
                          type: 'factor' as NodeType,
                          name: f.name,
                          depth: 6,
                          entity: f,
                          entityType: 'factor' as CatalogEntity,
                          children: [],
                          meta: { ...f, factorMetadata: factorMeta },
                        };
                      }),
                      meta: { sportColor, isGroup: true, parentVariant: v },
                    });
                  }
                  if (vDisciplines.length > 0) {
                    varChildren.push({
                      id: `var_${v.id}_disc_group`,
                      type: 'group' as NodeType,
                      name: 'Modalidades requeridas',
                      depth: 5,
                      entity: null,
                      entityType: null,
                      children: vDisciplines.map((d) => ({
                        id: `var_${v.id}_disc_${d.id}`,
                        type: 'discipline' as NodeType,
                        name: d.name,
                        depth: 6,
                        entity: d,
                        entityType: 'discipline' as CatalogEntity,
                        children: [],
                        meta: { ...d, sportColor },
                      })),
                      meta: { sportColor, isGroup: true, parentVariant: v },
                    });
                  }
                  return varChildren;
                })(),
              };
            }),
            meta: { ...e, sportColor },
          };
        });

        const children: ProNode[] = [];

        if (disciplineChildren.length > 0) {
          children.push({
            id: `sport_${sport.id}_disc_group`,
            type: 'group' as NodeType,
            name: 'Modalidades',
            depth: 2,
            entity: null,
            entityType: null,
            children: disciplineChildren,
            meta: { sportColor, isGroup: true },
          });
        }

        if (exerciseChildren.length > 0) {
          children.push({
            id: `sport_${sport.id}_exec_group`,
            type: 'group' as NodeType,
            name: 'Ejercicios',
            depth: 2,
            entity: null,
            entityType: null,
            children: exerciseChildren,
            meta: { sportColor, isGroup: true },
          });
        }

        return {
          id: `sport_${sport.id}`,
          type: 'sport',
          name: sport.name,
          depth: 1,
          entity: sport,
          entityType: 'sport',
          children,
          meta: { ...sport, sportColor },
        };
      });

      return {
        id: `root_sports_${sportType}`,
        type: 'root',
        name: sportType,
        depth: 0,
        entity: null,
        entityType: null,
        children: sportsNodes,
        meta: { sportType },
      };
    });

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

    return [...sportsRoots, metricsRoot, categoriesRoot];
  }, [
    sports.rows,
    disciplines.rows,
    exercises.rows,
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
      case 'sport':
        return t.tabs.sports;
      case 'group':
        return 'Agrupación';
      case 'discipline':
        return t.tabs.disciplines;
      case 'disciplineDetail':
        return 'Detalle';
      case 'exercise':
        return 'Ejercicio';
      case 'exerciseVariant':
        return 'Variante de ejercicio';
      case 'variantDetail':
        return 'Detalle';
      case 'metric':
        return t.tabs.metrics;
      case 'category':
        return t.tabs.categories;
      case 'factor':
        return t.tabs.factors;
      default:
        return '';
    }
  };

  return (
    <div className="overflow-x-auto rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]">
      <table className="w-full min-w-[640px] text-[12px]">
        <thead className="bg-[color:var(--color-surface-muted)]">
          <tr>
            <th className="px-3 py-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)] text-left">
              Estructura
            </th>
            <th className="px-3 py-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)] text-left">
              Tipo
            </th>
            <th className="px-3 py-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)] text-left">
              Detalles
            </th>
            <th className="px-3 py-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)] text-right">
              Acciones
            </th>
          </tr>
        </thead>
        <tbody>
          {flatRows.map((row) => {
            const hasChildren = row.children.length > 0;
            const isRoot = row.type === 'root';

            let rowBgColor = undefined;
            if (row.meta && 'sportColor' in row.meta && row.meta.sportColor) {
              let opacity = 0;
              if (row.depth === 1) opacity = 15;
              else if (row.depth === 2) opacity = 10;
              else if (row.depth === 3) opacity = 7;
              else if (row.depth === 4) opacity = 5;
              else if (row.depth === 5) opacity = 3;
              else if (row.depth === 6) opacity = 1;

              if (opacity > 0) {
                rowBgColor = `color-mix(in srgb, ${row.meta.sportColor} ${opacity}%, transparent)`;
              }
            }

            return (
              <tr
                key={row.id}
                className={cn(
                  'border-t border-[color:var(--color-border-soft)]',
                  isRoot && 'bg-[color:var(--color-surface-muted)]/50',
                )}
                style={{ backgroundColor: rowBgColor }}
              >
                <td className="px-3 py-2 font-semibold">
                  <div
                    className="flex items-center"
                    style={{ paddingLeft: `${row.depth * 1.5}rem` }}
                  >
                    {hasChildren ? (
                      <button
                        type="button"
                        onClick={() => toggleExpand(row.id)}
                        className="mr-2 inline-flex items-center justify-center rounded-sm text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-border-soft)] hover:text-[color:var(--color-text-strong)]"
                      >
                        <Icon
                          name={expandedNodes[row.id] ? 'chevron-down' : 'chevron-right'}
                          size={14}
                        />
                      </button>
                    ) : (
                      <div className="mr-2 w-[14px]" />
                    )}

                    {row.entityType && row.entity ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (hasChildren) toggleExpand(row.id);
                          else openEdit(row.entityType!, row.entity!);
                        }}
                        className={cn(
                          'flex items-center gap-1.5 text-left transition-colors hover:text-[color:var(--color-text-strong)] cursor-pointer font-medium',
                          row.meta && 'isActive' in row.meta && !row.meta.isActive
                            ? 'text-[color:var(--color-text-muted)] line-through decoration-[1.5px]'
                            : 'text-[color:var(--color-text-strong)]',
                        )}
                        style={{
                          color:
                            row.type === 'sport' && row.meta?.colorHex
                              ? (row.meta.colorHex as string)
                              : undefined,
                        }}
                      >
                        {row.type === 'sport' && Boolean(row.meta?.code) && (
                          <SportGlyph
                            name={sportGlyphForCode(row.meta?.code as string)}
                            size={14}
                          />
                        )}
                        <span>{row.name}</span>
                        {row.type === 'factor' && Boolean(row.meta?.factorMetadata) && (
                          <div className="ml-1.5 flex gap-1">
                            {Boolean(
                              (row.meta?.factorMetadata as Record<string, unknown>).role,
                            ) && (
                              <span className="rounded bg-blue-100/10 px-1 py-[1px] text-[9px] font-bold text-blue-500">
                                {String((row.meta?.factorMetadata as Record<string, unknown>).role)}
                              </span>
                            )}
                            {Boolean(
                              (row.meta?.factorMetadata as Record<string, unknown>).contraction,
                            ) && (
                              <span className="rounded bg-orange-100/10 px-1 py-[1px] text-[9px] font-bold text-orange-500">
                                {String(
                                  (row.meta?.factorMetadata as Record<string, unknown>).contraction,
                                )}
                              </span>
                            )}
                          </div>
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleExpand(row.id)}
                        className={cn(
                          'flex items-center gap-1.5 text-left cursor-pointer transition-colors hover:text-[color:var(--color-text-strong)]',
                          row.type === 'group' || isRoot
                            ? 'font-bold text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-strong)]'
                            : 'font-bold text-[color:var(--color-text-strong)]',
                          row.meta &&
                            'isActive' in row.meta &&
                            !row.meta.isActive &&
                            'text-[color:var(--color-text-muted)] line-through decoration-[1.5px]',
                        )}
                        style={{
                          color:
                            row.type === 'sport' && row.meta?.colorHex
                              ? (row.meta.colorHex as string)
                              : undefined,
                        }}
                      >
                        {row.type === 'sport' && Boolean(row.meta?.code) && (
                          <SportGlyph
                            name={sportGlyphForCode(row.meta?.code as string)}
                            size={14}
                          />
                        )}
                        <span>{row.name}</span>
                      </button>
                    )}
                  </div>
                </td>
                <td className="px-3 py-2 text-[11px] text-[color:var(--color-text-muted)]">
                  {getTypeName(row.type)}
                </td>
                <td className="px-3 py-2 text-[11px] text-[color:var(--color-text-muted)]">
                  {row.type === 'sport' && Boolean(row.meta?.code) && (
                    <span className="font-mono">{String(row.meta?.code)}</span>
                  )}
                  {row.type === 'discipline' && Boolean(row.meta?.code) && (
                    <span className="font-mono">{String(row.meta?.code)}</span>
                  )}
                  {row.type === 'metric' && Boolean(row.meta?.measure) && (
                    <span>Medida: {String(row.meta?.measure)}</span>
                  )}
                  {row.type === 'factor' && Boolean(row.meta?.appliesToAllSports) && (
                    <span>Todos los deportes</span>
                  )}
                </td>
                <td className="px-3 py-2 text-right">
                  <div className="flex items-center justify-end gap-2">
                    {/* Botones de "Añadir" en las cabeceras */}
                    {row.type === 'root' && row.id.startsWith('root_sports_') && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openCreate('sport', {
                            type: row.meta?.sportType as
                              | 'Deportiva'
                              | 'Generica'
                              | 'Profesional'
                              | undefined,
                          });
                        }}
                        className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                      >
                        <Icon name="plus" size={12} strokeWidth={2.5} /> Añadir actividad
                      </button>
                    )}
                    {row.type === 'sport' && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openCreate('exercise', { sportId: row.entity?.id });
                          }}
                          className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                        >
                          <Icon name="plus" size={12} strokeWidth={2.5} /> Añadir ejercicio
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openCreate('discipline', {
                              sportId: row.entity?.id,
                            });
                          }}
                          className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                        >
                          <Icon name="plus" size={12} strokeWidth={2.5} /> Añadir modalidad
                        </button>
                      </>
                    )}
                    {row.type === 'discipline' && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openIntensityZones(row.entity as Discipline, 'discipline');
                          }}
                          className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                        >
                          <Icon name="activity" size={12} strokeWidth={2.5} /> Asignar zona
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEdit('discipline', row.entity!, 'assign_metrics');
                          }}
                          className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                        >
                          <Icon name="activity" size={12} strokeWidth={2.5} /> Asignar métricas
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEdit('discipline', row.entity!, 'assign_exercises');
                          }}
                          className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                        >
                          <Icon name="list" size={12} strokeWidth={2.5} /> Asignar ejercicios
                        </button>
                      </>
                    )}
                    {row.type === 'exercise' && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openIntensityZones(row.entity as Exercise, 'exercise');
                          }}
                          className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                        >
                          <Icon name="activity" size={12} strokeWidth={2.5} /> Asignar zona
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openCreate('exerciseVariant', {
                              exerciseId: row.entity?.id,
                            });
                          }}
                          className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                        >
                          <Icon name="plus" size={12} strokeWidth={2.5} /> Añadir variante
                        </button>
                      </>
                    )}
                    {row.type === 'exerciseVariant' && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEdit('exerciseVariant', row.entity!, 'assign_factors');
                          }}
                          className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                        >
                          <Icon name="sliders" size={12} strokeWidth={2.5} /> Asignar factor
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEdit('exerciseVariant', row.entity!, 'assign_disciplines');
                          }}
                          className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                        >
                          <Icon name="layers" size={12} strokeWidth={2.5} /> Asignar modalidad
                        </button>
                      </>
                    )}
                    {row.type === 'group' &&
                      row.name === 'Factores requeridos' &&
                      row.meta?.parentVariant && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEdit(
                              'exerciseVariant',
                              row.meta?.parentVariant as CatalogRow,
                              'assign_factors',
                            );
                          }}
                          className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                        >
                          <Icon name="sliders" size={12} strokeWidth={2.5} /> Asignar factor
                        </button>
                      )}
                    {row.type === 'group' &&
                      row.name === 'Modalidades requeridas' &&
                      row.meta?.parentVariant && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEdit(
                              'exerciseVariant',
                              row.meta?.parentVariant as CatalogRow,
                              'assign_disciplines',
                            );
                          }}
                          className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                        >
                          <Icon name="layers" size={12} strokeWidth={2.5} /> Asignar modalidad
                        </button>
                      )}
                    {row.type === 'root' && row.id === 'root_metrics' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openCreate('metric');
                        }}
                        className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                      >
                        <Icon name="plus" size={12} strokeWidth={2.5} /> Añadir métrica
                      </button>
                    )}
                    {row.type === 'root' && row.id === 'root_categories' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openCreate('category');
                        }}
                        className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                      >
                        <Icon name="plus" size={12} strokeWidth={2.5} /> Añadir categoría
                      </button>
                    )}
                    {row.type === 'category' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openCreate('factor', { categoryId: row.entity?.id });
                        }}
                        className="inline-flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-[var(--shadow-cta)]"
                      >
                        <Icon name="plus" size={12} strokeWidth={2.5} /> Añadir factor
                      </button>
                    )}

                    {/* Separador si hay botones de edición */}
                    {row.entityType &&
                      row.entity &&
                      (row.type === 'sport' ||
                        row.type === 'discipline' ||
                        row.type === 'exercise' ||
                        row.type === 'category' ||
                        row.type === 'exerciseVariant') && (
                        <div className="mx-1 h-4 w-px bg-[color:var(--color-border-soft)]" />
                      )}

                    {/* Botones de edición existentes */}
                    {row.entityType && row.entity && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEdit(row.entityType!, row.entity!);
                          }}
                          className="inline-flex h-7 items-center gap-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[11px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)]"
                        >
                          {t.actions.edit}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openTranslations(row.entityType!, row.entity!);
                          }}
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
