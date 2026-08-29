// Pieza del inicio, extraída de `home-view.tsx`.
//
// Ese fichero tenía 2.307 líneas y 36 componentes, cuando el límite del proyecto es 400. No
// era sólo deuda: era el punto donde chocaba todo el mundo. Medido el 29-08-2026 — de los 33
// ficheros que toqué en una jornada, 18 los tocaba también otra persona, y éste el que más
// (25 veces en 30 días por su parte, 6 por la mía en un día). Con una tarjeta por fichero,
// dos personas pueden trabajar en el inicio sin tocar la misma línea.
//
// La partición NO cambia comportamiento: el contenido de cada componente entra tal cual, con
// sus comentarios, y se verifica comparando la pantalla carácter a carácter antes y después.

'use client';
import { HOME_DICTIONARIES } from '@/lib/i18n/dictionaries/home';
import { useDict } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import type { HomeTrainingLoad } from '../home-view-props';
import { TridimensionalLoadChart } from './_graficos';
import { Card, CardHeader, LegendDot, LoadStat } from './_piezas';

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

// ─── Carga de entrenamiento (898×280) ─────────────────────────────────────

/**
 * «Neuromuscular · −11,2» — el rótulo de la curva con su último punto.
 *
 * Sin serie no se añade nada: una curva vacía con un «0» detrás diría que la medición
 * existe y vale cero, que es lo contrario de que no haya medición.
 */
export function etiquetaDeCurva(rotulo: string, serie: readonly number[]): string {
  const ultimo = serie.at(-1);
  if (ultimo === undefined) return rotulo;
  return `${rotulo} · ${ultimo.toLocaleString('es-ES', { maximumFractionDigits: 1 })}`;
}

export function TrainingLoadCard({ load }: { load: HomeTrainingLoad }) {
  const t = useDict(HOME_DICTIONARIES);
  return (
    <Card className="p-5">
      <CardHeader
        title={t.load_title}
        action={load.rangeLabel}
        href={ROUTES.app.season.performance()}
        eventId="home.widget.action"
      />
      {/* LA LEYENDA DICE EL ÚLTIMO VALOR DE CADA CURVA.
          Las cuatro cifras que el nodo pone bajo el gráfico son las del PMC y no se pueden
          calcular hoy (ver el contrato). Sin ellas, la tarjeta era un dibujo sin un solo
          número: el último punto de cada serie es el dato que se busca al mirar un gráfico
          así, y ya está en las series que llegan. Si una serie viene vacía, su punto no se
          escribe — no se pinta un cero. */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <LegendDot
          color="var(--color-lime-500)"
          label={etiquetaDeCurva(t.load_neuromuscular, load.neuromuscular)}
        />
        <LegendDot
          color="var(--color-amber-600)"
          label={etiquetaDeCurva(t.load_cardiovascular, load.cardiovascular)}
        />
        <LegendDot
          color="var(--color-blue-500)"
          label={etiquetaDeCurva(t.load_metabolic, load.metabolic)}
        />
      </div>
      <div className="mt-3 rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] px-4 py-3">
        <TridimensionalLoadChart
          neuromuscular={load.neuromuscular}
          cardiovascular={load.cardiovascular}
          metabolic={load.metabolic}
        />
      </div>
      {/* Y LA FILA DE CIFRAS SÓLO SI HAY ALGUNA. Antes se pintaba siempre, y el mapper
          rellenaba con `"0"` lo que no venía: cuatro ceros presentados como una medición
          de la forma y la fatiga de alguien. */}
      {(load.forma || load.fatiga || load.estado || load.ratio) && (
        <div
          className={cn(
            'mt-4 grid grid-cols-2 gap-4 border-t border-[color:var(--color-card-border)] pt-4',
            load.ratio ? 'sm:grid-cols-4' : 'sm:grid-cols-3',
          )}
        >
          {load.forma && <LoadStat value={load.forma} label={t.load_forma} />}
          {load.fatiga && <LoadStat value={load.fatiga} label={t.load_fatiga} />}
          {load.estado && (
            <LoadStat value={load.estado} label={t.load_estado} tag={load.estadoTag} />
          )}
          {load.ratio && <LoadStat value={load.ratio} label={t.load_ratio} tag={load.ratioTag} />}
        </div>
      )}
    </Card>
  );
}
