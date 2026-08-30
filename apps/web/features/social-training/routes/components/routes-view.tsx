'use client';

// figma-frame: /social-training/routes
//
// «Rutas y segmentos» — Figma S9 (19152:7895).
//
// ─────────────────────────────────────────────────────────────────────────────
// LO QUE ESTABA MAL, VISTO EN PANTALLA
//
// · TODO CENTRADO dentro de la tarjeta. Una lista centrada se lee como un cartel.
// · EL MISMO ICONO GENÉRICO para las cinco rutas — y el contrato trae `thumbnailUrl`,
//   que la pantalla no usaba. Cinco rutas de tres deportes distintos se veían idénticas.
// · «21.4 km» CON PUNTO DECIMAL. En español el decimal es coma; eso era inglés.
// · «GUARDAR» en mayúsculas sostenidas.
// · Las dos métricas —distancia y desnivel— iban en una línea gris de 11 px, y son
//   precisamente lo que decide si una ruta te sirve o no.
//
// ─────────────────────────────────────────────────────────────────────────────
// LO QUE EL FIGMA PIDE Y NO SE PUEDE PINTAR
//
// El S9 dibuja el TRAZADO de cada ruta sobre un mapa. El contrato no trae polilínea —lo
// declara como pendiente en su propia cabecera— ni autor, ni descripción, ni ciudad, ni
// cuánta gente la ha hecho. Se pinta la miniatura si la hay, y si no, el color del
// deporte: nunca un mapa inventado.

import { SOCIAL_TRAINING_DICTIONARIES } from '@/lib/i18n/dictionaries/social-training';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { sportLabelForCode } from '@/shared/sports-catalog';
import { EncabezadoSeccion, Text, WidgetVacio } from '@/shared/ui';
import { useState } from 'react';
import { TarjetaRuta } from '../../components/tarjetas-descubrir';
import type { RoutesViewProps } from './routes-view-props';

/**
 * Una pastilla de filtro — misma forma que la de Quedadas, 26 px de alto.
 *
 * La activa va en LIMA CON TINTA OSCURA, nunca verde sobre verde.
 */
function PastillaDeFiltro({
  activo,
  onClick,
  children,
}: {
  activo: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activo}
      data-event-id="social.community.scope"
      className={cn(
        'inline-flex h-[26px] items-center rounded-[var(--radius-pill)] px-3 text-2xs font-semibold transition-colors',
        activo
          ? 'bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)]'
          : 'border border-[color:var(--color-card-border)] text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)]',
      )}
    >
      {children}
    </button>
  );
}

export function RoutesView({
  routes,
  loading,
  error,
  pendingId,
  onSave,
  onUnsave,
}: RoutesViewProps) {
  const t = useDict(SOCIAL_TRAINING_DICTIONARIES);

  // ── FILTROS, como el nodo (`19152:7895`) ────────────────────────────────────
  //
  // El Figma pone siete: «Cerca de mí · De mis amigos · Guardadas · De mi club» arriba y
  // «Ciclismo · Menos de 50 km · Con desnivel» sobre el mapa. Se ofrecen los CUATRO que se
  // pueden cumplir con `SharedRoute`, que trae `sport`, `distanceM`, `elevationGainM` y
  // `savedByMe`:
  //
  //   Todas · Guardadas · <cada deporte con rutas> · Menos de 50 km · Con desnivel
  //
  // Los tres que faltan no se pintan y es por falta de dato, no de tiempo: «Cerca de mí»
  // necesita dónde estoy y la ruta no dice dónde está; «De mis amigos» necesita a quién
  // sigo, que no existe en ningún endpoint; «De mi club» necesita de qué club es la ruta,
  // que tampoco viaja. Tres pastillas incapaces de filtrar nada.
  const [filtro, setFiltro] = useState<string>('todas');

  const deportesConRuta = [...new Set(routes.map((r) => r.sport))].sort();
  const guardadas = routes.filter((r) => r.savedByMe).length;
  // Umbral del nodo, literal. `distanceM` viene en metros.
  const CORTAS = 50_000;
  const hayCortas = routes.some((r) => r.distanceM < CORTAS);
  const hayDesnivel = routes.some((r) => r.elevationGainM > 0);

  const visibles = routes.filter((r) => {
    if (filtro === 'todas') return true;
    if (filtro === 'guardadas') return r.savedByMe;
    if (filtro === 'cortas') return r.distanceM < CORTAS;
    if (filtro === 'desnivel') return r.elevationGainM > 0;
    return r.sport === filtro;
  });

  const mias = visibles.filter((r) => r.savedByMe);
  const resto = visibles.filter((r) => !r.savedByMe);

  return (
    <div data-page-id="PAGE-R025-routes" data-figma-frame="S9" className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <Text
          as="h1"
          size="3xl"
          weight="bold"
          tone="strong"
          family="display"
          className="tracking-tight"
        >
          {t.rutas_titulo}
        </Text>
        <Text as="p" size="sm" tone="muted" className="max-w-[70ch]">
          {t.rutas_intro}
        </Text>
      </header>

      {/* LA FILA DE FILTROS (`19152:7895`). Solo si hay mas de una ruta: con una, cinco
			    pastillas son ruido. */}
      {!loading && !error && routes.length > 1 ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label={t.filtro_rutas_etiqueta}>
          <PastillaDeFiltro activo={filtro === 'todas'} onClick={() => setFiltro('todas')}>
            {t.filtro_todas}
          </PastillaDeFiltro>
          {guardadas > 0 ? (
            <PastillaDeFiltro
              activo={filtro === 'guardadas'}
              onClick={() => setFiltro('guardadas')}
            >
              Guardadas · {guardadas}
            </PastillaDeFiltro>
          ) : null}
          {deportesConRuta.map((d) => (
            <PastillaDeFiltro key={d} activo={filtro === d} onClick={() => setFiltro(d)}>
              {sportLabelForCode(d) ?? d}
            </PastillaDeFiltro>
          ))}
          {hayCortas ? (
            <PastillaDeFiltro activo={filtro === 'cortas'} onClick={() => setFiltro('cortas')}>
              {t.filtro_rutas_cortas}
            </PastillaDeFiltro>
          ) : null}
          {hayDesnivel ? (
            <PastillaDeFiltro activo={filtro === 'desnivel'} onClick={() => setFiltro('desnivel')}>
              {t.filtro_rutas_desnivel}
            </PastillaDeFiltro>
          ) : null}
        </div>
      ) : null}

      {loading ? (
        <Esqueleto />
      ) : error ? (
        <Caja>
          <WidgetVacio
            icono="alert-triangle"
            titulo="Las rutas no han cargado"
            instruccion="No se ha perdido nada. Vuelve a cargar la página y seguirán donde estaban."
          />
        </Caja>
      ) : routes.length === 0 ? (
        <Caja>
          <WidgetVacio
            icono="route"
            titulo="Todavía no hay rutas compartidas"
            instruccion="Cuando alguien comparta un trazado aparecerá aquí con su distancia, su desnivel y su tipo de terreno."
          />
        </Caja>
      ) : (
        <>
          {mias.length > 0 ? (
            <section className="flex flex-col gap-3">
              <EncabezadoSeccion titulo="Tus rutas guardadas" />
              <Rejilla>
                {mias.map((r) => (
                  <TarjetaRuta
                    key={r.id}
                    ruta={r}
                    ocupado={pendingId === r.id}
                    onGuardar={onUnsave}
                  />
                ))}
              </Rejilla>
            </section>
          ) : null}

          <section className="flex flex-col gap-3">
            <EncabezadoSeccion titulo="Compartidas por la comunidad" />
            {resto.length === 0 ? (
              <Caja>
                <WidgetVacio
                  icono="route"
                  titulo="Ya las tienes todas guardadas"
                  instruccion="No queda ninguna ruta nueva por guardar. Cuando alguien comparta una aparecerá aquí."
                />
              </Caja>
            ) : (
              <Rejilla>
                {resto.map((r) => (
                  <TarjetaRuta
                    key={r.id}
                    ruta={r}
                    ocupado={pendingId === r.id}
                    onGuardar={onSave}
                  />
                ))}
              </Rejilla>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function Rejilla({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{children}</div>;
}

function Caja({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] py-6">
      {children}
    </div>
  );
}

function Esqueleto() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-56 animate-pulse rounded-[var(--radius-xl)] bg-[color:var(--color-surface-inset)]"
        />
      ))}
    </div>
  );
}
