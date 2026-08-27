import { MyCoachesWithMessaging } from '@/components/coaches/my-coaches-with-messaging';
import { MyTeamContainer } from '@/features/planning/my-team';

// PAGE-R015 — pantalla partida: a la izquierda a quién entrenas tú, a la derecha quién te
// entrena a ti.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTA PÁGINA CAMBIÓ (27-08-2026)
//
// Era una rejilla pelada: `grid lg:grid-cols-2` con un hueco. Los dos lados son conceptos
// OPUESTOS y se veían idénticos —mismo blanco, mismo tipo de título, sin icono y sin nada
// que los separase— así que se leían como una sola lista larga partida por la mitad. La
// propia vista de coaches lo tenía escrito en un comentario: nada explicaba en pantalla
// que una lista es «los que me ven a mí» y la otra «los que veo yo».
//
// Ahora cada lado es un PANEL con superficie propia, y entre los dos hay una regla
// vertical. Tres cosas, y cada una hace un trabajo distinto:
//
//   · La SUPERFICIE separa los dos lados de un vistazo, sin leer.
//   · La REGLA vertical dice que son dos cosas, no una partida.
//   · La CABECERA de cada panel (`CabeceraPanel`) lleva icono, la dirección de la
//     relación y los recuentos como cifras.
//
// En móvil no hay dos lados: se apilan, la regla desaparece y cada panel conserva su
// cabecera, que es lo único que hace falta para saber dónde estás.

export const metadata = {
  title: 'Mi Equipo y Coaches · TrainingView',
};

/**
 * Superficie de un panel. Se escribe UNA vez para que los dos lados no se separen con el
 * tiempo — dos definiciones de la misma superficie divergen a la primera correccion.
 *
 * Lleva sombra ademas del borde a proposito: el fondo de pagina (#f9f9fb) y el del panel
 * (#ffffff) se diferencian en muy poco, asi que solo con el borde los paneles se leen como
 * dos rectangulos dibujados encima del papel, no como dos superficies distintas.
 */
const PANEL =
  'flex min-w-0 flex-col rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-sm)] lg:p-6';

export default function Page() {
  return (
    <div className="-mx-4 -my-5 min-h-screen bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6">
      <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-[1fr_1px_1fr] lg:gap-8">
        <section className={PANEL} aria-labelledby="panel-equipo">
          <MyTeamContainer />
        </section>

        {/* La regla vive en la propia rejilla como una columna de 1px: así llega hasta
            abajo del lado más alto sin depender de la altura de ninguno de los dos, y en
            móvil simplemente no se pinta. */}
        <div
          className="hidden bg-[color:var(--color-border-soft)] lg:block"
          role="presentation"
          aria-hidden="true"
        />

        <section className={PANEL} aria-labelledby="panel-coaches">
          <MyCoachesWithMessaging />
        </section>
      </div>
    </div>
  );
}
