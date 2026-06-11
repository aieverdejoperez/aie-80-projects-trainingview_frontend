'use client';

// figma-frame: /planning/library
// library-view.tsx — visual PURO de planning/library (biblioteca de elementos
// reutilizables). Recibe LibraryViewProps; NO importa api/ runtime (B8): sólo el
// tipo LibraryItem del contrato. v0 estructura-antes-de-mockup: Laurent refina
// contra el contrato.

import { Button } from '@/shared/ui';
import { Card, CardBody } from '@/shared/ui';
import { Icon } from '@/shared/ui';
import { Input } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import { Text } from '@/shared/ui';
import type { LibraryItem } from '../api/contracts/library.contract';
import type { LibraryViewProps } from './library-view-props';

const KIND_LABEL: Record<LibraryItem['kind'], string> = {
  activity: 'Actividad',
  session: 'Sesión',
  workout: 'Workout',
  plan: 'Plan',
};

export function LibraryView({
  items,
  loading,
  error,
  query,
  onQueryChange,
  onOpen,
}: LibraryViewProps) {
  return (
    <div data-page-id="PAGE-R017-Library" data-figma-frame="R017" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <Text
            as="span"
            family="mono"
            size="xs"
            weight="semibold"
            tone="faint"
            className="uppercase tracking-widest"
          >
            Planning
          </Text>
          <Pill tone="primary" variant="solid">
            R017
          </Pill>
        </div>
        <Text as="h2" family="display" size="3xl" weight="semibold" tone="strong">
          Biblioteca
        </Text>
        <Text as="p" size="sm" tone="muted">
          Actividades, sesiones, workouts y planes reutilizables. Búscalos y ábrelos.
        </Text>
      </header>

      <div className="max-w-md">
        <Input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Buscar por nombre o etiqueta…"
          iconLeft={<Icon name="search" size={16} />}
          aria-label="Buscar en la biblioteca"
        />
      </div>

      {loading ? (
        <LibrarySkeleton />
      ) : error ? (
        <EmptyHint>No se pudo cargar la biblioteca. Reintenta en unos segundos.</EmptyHint>
      ) : items.length === 0 ? (
        <EmptyHint>
          {query.trim()
            ? `No hay elementos que coincidan con «${query.trim()}».`
            : 'Tu biblioteca está vacía por ahora.'}
        </EmptyHint>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <li key={item.id}>
              <Card className="h-full">
                <CardBody className="gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
                      <Icon name="library" size={20} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <Text as="span" size="sm" weight="semibold" tone="strong" truncate>
                        {item.name}
                      </Text>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Pill tone="primary" variant="outline">
                          {KIND_LABEL[item.kind]}
                        </Pill>
                        <Pill tone="neutral" variant="outline">
                          {item.sport}
                        </Pill>
                        {typeof item.durationMin === 'number' ? (
                          <Pill tone="neutral" variant="ghost">
                            {item.durationMin} min
                          </Pill>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {item.description ? (
                    <Text as="p" size="xs" tone="muted" className="line-clamp-2">
                      {item.description}
                    </Text>
                  ) : null}

                  <div className="mt-auto flex items-center justify-end pt-1">
                    <Button
                      eventId="planning.library.open"
                      eventProps={{ kind: item.kind }}
                      variant="secondary"
                      size="sm"
                      onClick={() => onOpen(item)}
                    >
                      Abrir
                    </Button>
                  </div>
                </CardBody>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EmptyHint({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center">
      <Text as="p" size="sm" tone="muted">
        {children}
      </Text>
    </div>
  );
}

function LibrarySkeleton() {
  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <li
          key={i}
          className="h-[148px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </ul>
  );
}
