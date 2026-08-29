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

import { EncabezadoSeccion, Text, WidgetVacio } from '@/shared/ui';
import { TarjetaRuta } from '../../components/tarjetas-descubrir';
import type { RoutesViewProps } from './routes-view-props';

export function RoutesView({
  routes,
  loading,
  error,
  pendingId,
  onSave,
  onUnsave,
}: RoutesViewProps) {
  const mias = routes.filter((r) => r.savedByMe);
  const resto = routes.filter((r) => !r.savedByMe);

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
          Rutas
        </Text>
        <Text as="p" size="sm" tone="muted" className="max-w-[70ch]">
          Trazados que comparte la gente. Guarda los que quieras repetir y los tendrás a mano cuando
          planifiques.
        </Text>
      </header>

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
