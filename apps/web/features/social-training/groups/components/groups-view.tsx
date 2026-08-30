'use client';

// figma-frame: /social-training/groups
//
// «Clubes y grupetas» — Figma S5 (19147:10106), bloque de clubes, y 5k «Muro del club».
//
// ─────────────────────────────────────────────────────────────────────────────
// LO QUE ESTABA MAL, VISTO EN PANTALLA
//
// · TODO CENTRADO dentro de la tarjeta —nombre, deporte, miembros y botón—, que es lo que
//   hace que una lista se lea como un cartel y no como una lista. En el Figma todo va
//   alineado a la izquierda salvo la chapa de estado.
// · EL MISMO ICONO GENÉRICO para cada grupo, cuando el contrato trae su `sport` y el
//   catálogo su color. Cinco clubes de cinco deportes distintos se veían idénticos.
// · SIN PORTADA. El Figma le da una banda de color a cada club, que es lo que permite
//   distinguirlos de un vistazo en una rejilla.
// · «MIEMBRO» y «UNIRSE» EN MAYÚSCULAS SOSTENIDAS, que grita.
//
// ─────────────────────────────────────────────────────────────────────────────
// SE REUTILIZA LA TARJETA, NO SE ESCRIBE OTRA
//
// `TarjetaClub` ya existe para el índice de Social y resuelve exactamente esto: portada
// con el color del deporte, tesela, chapa de estado y botón. Dos tarjetas de club escritas
// por separado divergen a la primera corrección — y esta pantalla y el índice enseñan LA
// MISMA COSA.

import { SOCIAL_TRAINING_DICTIONARIES } from '@/lib/i18n/dictionaries/social-training';
import { useDict } from '@/lib/i18n/provider';
import { EncabezadoSeccion, Text, WidgetVacio } from '@/shared/ui';
import { TarjetaClub } from '../../components/tarjetas-descubrir';
import type { GroupsViewProps } from './groups-view-props';

export function GroupsView({
  groups,
  loading,
  error,
  pendingId,
  onJoin,
  onLeave,
}: GroupsViewProps) {
  const t = useDict(SOCIAL_TRAINING_DICTIONARIES);
  return (
    <div data-page-id="PAGE-R023-groups" data-figma-frame="S5" className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <Text
          as="h1"
          size="3xl"
          weight="bold"
          tone="strong"
          family="display"
          className="tracking-tight"
        >
          {t.clubes_titulo}
        </Text>
        <Text as="p" size="sm" tone="muted" className="max-w-[70ch]">
          {t.clubes_intro}
        </Text>
      </header>

      {loading ? (
        <Esqueleto />
      ) : error ? (
        <Caja>
          <WidgetVacio
            icono="alert-triangle"
            titulo="Los clubes no han cargado"
            instruccion="No se ha perdido nada. Vuelve a cargar la página y seguirán donde estaban."
          />
        </Caja>
      ) : groups.length === 0 ? (
        <Caja>
          <WidgetVacio
            icono="group"
            titulo="Todavía no hay clubes"
            instruccion="Un club es gente que entrena parecido a ti y comparte salidas y rutas. Cuando haya alguno abierto aparecerá aquí con sus miembros y su deporte."
          />
        </Caja>
      ) : (
        <>
          {misClubes(groups).length > 0 ? (
            <section className="flex flex-col gap-3">
              <EncabezadoSeccion titulo="Tus clubes" />
              <Rejilla>
                {misClubes(groups).map((g) => (
                  <TarjetaClub
                    key={g.id}
                    grupo={g}
                    onToggle={() => onLeave(g)}
                    ocupado={pendingId === g.id}
                  />
                ))}
              </Rejilla>
            </section>
          ) : null}

          <section className="flex flex-col gap-3">
            <EncabezadoSeccion titulo="Abiertos a nuevos miembros" />
            {abiertos(groups).length === 0 ? (
              <Caja>
                <WidgetVacio
                  icono="group"
                  titulo="Estás en todos los que hay"
                  instruccion="No queda ningún club abierto al que unirte ahora mismo. Cuando alguien cree uno nuevo aparecerá aquí."
                />
              </Caja>
            ) : (
              <Rejilla>
                {abiertos(groups).map((g) => (
                  <TarjetaClub
                    key={g.id}
                    grupo={g}
                    onToggle={() => onJoin(g)}
                    ocupado={pendingId === g.id}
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

/** Se separan los tuyos de los abiertos: es la primera pregunta que se hace quien entra. */
function misClubes(groups: GroupsViewProps['groups']) {
  return groups.filter((g) => g.isMember);
}

function abiertos(groups: GroupsViewProps['groups']) {
  return groups.filter((g) => !g.isMember);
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
          className="h-52 animate-pulse rounded-[var(--radius-xl)] bg-[color:var(--color-surface-inset)]"
        />
      ))}
    </div>
  );
}
