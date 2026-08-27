'use client';

// Selector del catálogo deportivo, agrupado por lo que cada entrada ES.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL PROBLEMA, MEDIDO
//
// Los dos modales de invitar —el del equipo y el del coach— pintaban el catálogo entero
// como una sola tira de píldoras bajo el rótulo «Deportes que entrena». Y el catálogo
// real de beta NO es solo deportes: trae también especialidades del cuerpo técnico —
// Alimentación, Análisis de rendimiento, Biomecánica, Evaluación y Tests, Fisiología del
// ejercicio, Fisioterapia y readaptación, Medicina deportiva, Nutrición y dietética,
// Podología deportiva, Psicología del deporte, Recuperación…
//
// Resultado: diecinueve píldoras seguidas donde «Ciclismo» y «Psicología del deporte»
// pesaban igual, bajo un rótulo que decía «deportes» y era falso para la mitad de ellas.
//
// El dato para separarlas YA VENÍA del backend y no se usaba: `AppSportDto.type`
// (`SportsCatalogSportsEndpoints.cs:59`), con tres valores —`Deportiva`, `Generica` y
// `Profesional`— que el contrato ya normaliza (`sports.contract.ts:88-104`). Aquí
// simplemente se lee.
//
// ─────────────────────────────────────────────────────────────────────────────
// LO QUE NO SE INVENTA
//
// · El ORDEN sale del catálogo, no de una lista escrita a mano aquí.
// · El COLOR sale de `colorHex` del catálogo.
// · Cuando el frontend no tiene pictograma, `SportTile` pinta la INICIAL del nombre —no
//   el pictograma de otro deporte, y no una caja vacía, que es lo que hacía antes.
// · Si el catálogo trajera un tipo nuevo, su grupo aparece igualmente con su propio
//   rótulo en vez de desaparecer.

import { useMemo } from 'react';

import type { EventId } from '@/shared/analytics';
import { cn } from '@/shared/utils/cn';
import { Button } from '../primitives/button';
import { SportTile } from '../primitives/sport-tile';
import { Text } from '../primitives/text';

/** Lo mínimo que este selector necesita de una entrada del catálogo. */
export interface EntradaCatalogo {
  id: string;
  code: string;
  name: string;
  colorHex?: string | null;
  isActive: boolean;
  type?: 'Deportiva' | 'Generica' | 'Profesional';
}

export interface SelectorCatalogoProps {
  entradas: readonly EntradaCatalogo[];
  /** `code`s seleccionados. */
  seleccion: readonly string[];
  onToggle: (code: string) => void;
  eventId: EventId;
  /** Rótulo del grupo de deportes y del de especialidades. */
  rotuloDeportes: string;
  rotuloEspecialidades: string;
  id?: string;
  className?: string;
}

export function SelectorCatalogo({
  entradas,
  seleccion,
  onToggle,
  eventId,
  rotuloDeportes,
  rotuloEspecialidades,
  id,
  className,
}: SelectorCatalogoProps) {
  const grupos = useMemo(() => {
    const activas = entradas.filter((e) => e.isActive);
    const deportes = activas.filter((e) => (e.type ?? 'Deportiva') === 'Deportiva');
    const resto = activas.filter((e) => (e.type ?? 'Deportiva') !== 'Deportiva');
    return [
      { clave: 'deportes', rotulo: rotuloDeportes, items: deportes },
      { clave: 'especialidades', rotulo: rotuloEspecialidades, items: resto },
    ].filter((g) => g.items.length > 0);
  }, [entradas, rotuloDeportes, rotuloEspecialidades]);

  if (grupos.length === 0) return null;

  return (
    <div id={id} className={cn('flex flex-col gap-3', className)}>
      {grupos.map((grupo) => (
        <div key={grupo.clave} className="flex flex-col gap-2">
          {/* El rótulo del grupo solo aparece cuando hay MÁS DE UN grupo: con uno solo
              sería una etiqueta que no distingue nada de nada. */}
          {grupos.length > 1 ? (
            <Text
              as="p"
              size="xs"
              weight="semibold"
              className="uppercase tracking-[0.08em] text-[color:var(--color-label)]"
            >
              {grupo.rotulo}
            </Text>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {grupo.items.map((entrada) => {
              const activa = seleccion.includes(entrada.code);
              return (
                <Button
                  key={entrada.id}
                  eventId={eventId}
                  type="button"
                  variant={activa ? 'primary' : 'ghost'}
                  size="sm"
                  className={cn(
                    'normal-case',
                    !activa && 'border border-[color:var(--color-border)] bg-transparent',
                  )}
                  aria-pressed={activa}
                  onClick={() => onToggle(entrada.code)}
                >
                  <SportTile
                    sport={entrada.code}
                    nombre={entrada.name}
                    colorHex={entrada.colorHex}
                    size={16}
                    className="-ml-1"
                  />
                  {entrada.name}
                </Button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
