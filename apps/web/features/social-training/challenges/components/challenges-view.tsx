'use client';

// figma-frame: /social-training/challenges
//
// «Retos y ligas» — Figma S7 (`19150:7769`).
//
// ─────────────────────────────────────────────────────────────────────────────
// LOS CUATRO BLOQUES DEL NODO, Y DÓNDE ESTÁ CADA UNO
//
//   1. CABECERA (`19150:7770`) ................ `cabecera-de-retos.tsx`
//   2. LA LIGA (`19150:7779`) ................. `tarjeta-de-liga.tsx`
//   3. TUS RETOS EN MARCHA (`19150:7866`) ..... `tarjetas-de-reto.tsx`
//   4. RETOS CON PREMIO (`19150:7955`) ........ `retos-patrocinados.tsx`
//
// Los cuatro estaban dibujados y sólo el tercero existía. Los otros tres se DECLARABAN como
// hueco en pantalla —«las ligas todavía no están»— porque no había ni un campo del que
// sacarlos. Ahora hay dos contratos nuevos (`league`, `sponsored`) con sus mocks, que es lo
// que este módulo dice ser: la spec ejecutable que el backend implementará.
//
// ─────────────────────────────────────────────────────────────────────────────
// ESTA VISTA ES PURA (guard B8)
//
// Ni una consulta ni una mutación aquí dentro: todo entra por prop desde el contenedor.
// Es la lección de la semana pasada, cuando meter un `useMutation` dentro de una tarjeta
// reventó seis pruebas con «No QueryClient set».

import { EncabezadoSeccion, WidgetVacio } from '@/shared/ui';
import { CabeceraDeRetos } from './cabecera-de-retos';
import type { ChallengesViewProps } from './challenges-view-props';
import { ModalCrearReto } from './modal-crear-reto';
import { RetosPatrocinados } from './retos-patrocinados';
import { TarjetaDeLiga } from './tarjeta-de-liga';
import { Caja, Rejilla, TarjetaAbierto, TarjetaEnMarcha } from './tarjetas-de-reto';

export function ChallengesView({
  challenges,
  loading,
  error,
  pendingId,
  onJoin,
  liga,
  ligaCargando,
  saliendoDeLaLiga,
  onSalirDeLaLiga,
  patrocinados,
  patrocinadoPendienteId,
  onApuntarsePatrocinado,
  crearAbierto,
  creando,
  onAbrirCrear,
  onCerrarCrear,
  onCrear,
  historicoAbierto,
  onAlternarHistorico,
}: ChallengesViewProps) {
  const enMarcha = challenges.filter((c) => c.joined && !terminado(c.endAtUtc));
  const abiertos = challenges.filter((c) => !c.joined);
  // EL HISTÓRICO son TUS retos ya terminados. Es lo que «Ver histórico» (`19150:7865`)
  // tiene que enseñar, y estaba mezclado con los que siguen vivos: un reto acabado en
  // «Tus retos en marcha» es una barra que ya no se mueve ocupando sitio.
  const historico = challenges.filter((c) => c.joined && terminado(c.endAtUtc));

  return (
    <div data-page-id="PAGE-R024-challenges" data-figma-frame="S7" className="flex flex-col gap-7">
      <CabeceraDeRetos onCrear={onAbrirCrear} />

      {error ? (
        <Caja>
          <WidgetVacio
            icono="alert-triangle"
            titulo="Los retos no han cargado"
            instruccion="No se ha perdido nada. Vuelve a cargar la página y seguirán donde estaban."
          />
        </Caja>
      ) : (
        <>
          {/* 2 · LA LIGA */}
          {ligaCargando ? (
            <Esqueleto alto="h-56" piezas={1} />
          ) : liga ? (
            <TarjetaDeLiga liga={liga} saliendo={saliendoDeLaLiga} onSalir={onSalirDeLaLiga} />
          ) : (
            <Caja>
              <WidgetVacio
                icono="trophy"
                titulo="No estás en ninguna liga"
                instruccion="Una liga te agrupa con personas de tu nivel y se recalcula cada semana. Al empezar la próxima jornada entrarás en una, y tu plan de entrenamiento no cambia por ello."
              />
            </Caja>
          )}

          {/* 3 · TUS RETOS EN MARCHA */}
          <section className="flex flex-col gap-3">
            <EncabezadoSeccion
              titulo="Tus retos en marcha"
              accion={
                historico.length > 0 ? (
                  <button
                    type="button"
                    onClick={onAlternarHistorico}
                    aria-expanded={historicoAbierto}
                    data-event-id="social.community.scope"
                    className="text-2xs font-semibold text-[color:var(--color-olive)] underline-offset-2 hover:underline"
                  >
                    {historicoAbierto
                      ? 'Ocultar el histórico'
                      : `Ver histórico · ${historico.length}`}
                  </button>
                ) : null
              }
            />
            {enMarcha.length === 0 ? (
              <Caja>
                <WidgetVacio
                  icono="trophy"
                  titulo="No estás en ningún reto"
                  instruccion="Un reto es una meta medible con fecha de fin: kilómetros en un mes, desnivel acumulado o días seguidos. Apúntate a uno de los abiertos y su avance aparecerá aquí."
                />
              </Caja>
            ) : (
              <Rejilla>
                {enMarcha.map((reto) => (
                  <TarjetaEnMarcha key={reto.id} reto={reto} />
                ))}
              </Rejilla>
            )}

            {historicoAbierto && historico.length > 0 ? (
              <Rejilla>
                {historico.map((reto) => (
                  <TarjetaEnMarcha key={reto.id} reto={reto} />
                ))}
              </Rejilla>
            ) : null}
          </section>

          {/* 4 · RETOS CON PREMIO DE MARCAS Y ORGANIZADORES */}
          {patrocinados.length > 0 ? (
            <section className="flex flex-col gap-3">
              <EncabezadoSeccion titulo="Retos con premio de marcas y organizadores" />
              <RetosPatrocinados
                items={patrocinados}
                pendienteId={patrocinadoPendienteId}
                onApuntarse={onApuntarsePatrocinado}
              />
            </section>
          ) : null}

          {/* 5 · RETOS ABIERTOS */}
          <section className="flex flex-col gap-3">
            <EncabezadoSeccion titulo="Retos abiertos" />
            {loading ? (
              <Esqueleto alto="h-36" piezas={3} />
            ) : abiertos.length === 0 ? (
              <Caja>
                <WidgetVacio
                  icono="flag"
                  titulo="No hay ningún reto abierto ahora mismo"
                  instruccion="Cuando alguien abra uno lo verás aquí con su meta, su plazo y cuánta gente se ha apuntado. También puedes crear el tuyo."
                />
              </Caja>
            ) : (
              <Rejilla>
                {abiertos.map((reto) => (
                  <TarjetaAbierto
                    key={reto.id}
                    reto={reto}
                    ocupado={pendingId === reto.id}
                    onJoin={onJoin}
                  />
                ))}
              </Rejilla>
            )}
          </section>
        </>
      )}

      {crearAbierto ? (
        <ModalCrearReto guardando={creando} onCerrar={onCerrarCrear} onCrear={onCrear} />
      ) : null}
    </div>
  );
}

function terminado(endAtUtc: string): boolean {
  const fin = new Date(endAtUtc).getTime();
  return !Number.isNaN(fin) && fin <= Date.now();
}

function Esqueleto({ alto, piezas }: { alto: string; piezas: number }) {
  return (
    <div
      className={
        piezas === 1
          ? 'grid grid-cols-1 gap-3'
          : 'grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3'
      }
      aria-hidden="true"
    >
      {Array.from({ length: piezas }, (_, i) => i).map((i) => (
        <span
          key={i}
          className={`${alto} animate-pulse rounded-[var(--radius-xl)] bg-[color:var(--color-surface-inset)]`}
        />
      ))}
    </div>
  );
}
