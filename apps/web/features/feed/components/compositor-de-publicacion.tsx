'use client';

// Escribir en el muro — Figma S2 (`19140:7458`).
//
// ─────────────────────────────────────────────────────────────────────────────
// EL AGUJERO QUE TAPA
//
// El muro se podía leer, dar like y comentar… y NO SE PODÍA ESCRIBIR EN ÉL. No había
// contrato, ni handler, ni botón: en toda la interfaz no existía un solo camino para
// publicar. La pantalla núcleo de social era de sólo lectura.
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ TRAE EL FIGMA, Y POR QUÉ AQUÍ HAY MUCHO MENOS
//
// El S2 dibuja una pantalla entera: la actividad con sus métricas y su reparto de zonas,
// hasta 10 fotos con portada, cuatro niveles de visibilidad, cuatro conmutadores de qué se
// enseña de la salida, cuatro destinos (tu muro, el club, la clasificación, el reto),
// personas etiquetadas, hashtags sugeridos, «momento de 12 h» y compartir fuera.
//
// El backend acepta DOS CAMPOS. Medido en
// `backend/src/Apps/AppApi/Endpoints/Social/SocialEndpoints.cs:75-79`: `AuthorId` y
// `Content`. Nada más.
//
// Así que se construye el texto —que es lo único que puede llegar a alguna parte— con el
// lenguaje del S2, y el resto SE DECLARA en vez de pintarse. Un conmutador de privacidad
// que se mueve y no guarda nada no es «la pantalla a medias»: es peor que no tenerla,
// porque quien lo usa cree haber elegido quién ve su salida.
//
// El día que el backend acepte esos campos, entran aquí uno a uno y cada uno con su
// conmutador de verdad.

import { useState } from 'react';

import { Icon } from '@/components/ui/icon';
import { Button, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { LIMITE_TEXTO_PUBLICACION } from '../api/contracts/crear-publicacion.contract';

export interface CompositorDePublicacionProps {
  /** Iniciales del autor para el avatar. */
  iniciales: string;
  publicando: boolean;
  /** `true` cuando el último intento falló: lo dice el borde y un aviso. */
  error: boolean;
  onPublicar: (texto: string) => void;
}

/**
 * A partir de aquí el contador avisa. No es un número mágico: es el 85 % del límite, que
 * es cuando dejar de mirar la cuenta empieza a costar caro — si sólo se avisa al llegar a
 * 500 ya has escrito de más y hay que borrar.
 */
const UMBRAL_AVISO = Math.round(LIMITE_TEXTO_PUBLICACION * 0.85);

export function CompositorDePublicacion({
  iniciales,
  publicando,
  error,
  onPublicar,
}: CompositorDePublicacionProps) {
  const [texto, setTexto] = useState('');

  // ABIERTO SOLO CUANDO HACE FALTA.
  //
  // El nodo S1 (`19135:7401`) NO tiene compositor en el muro: va header -> momentos ->
  // publicaciones, y publicar es su propia pantalla (S2). Aqui el compositor si esta, y
  // esta bien que este —escribir desde el muro es comodo—, pero abierto siempre ocupaba
  // 170 px del mejor sitio de la pagina para un campo vacio, y empujaba la primera
  // publicacion por debajo del pliegue. Medido contra el nodo, esa es la diferencia de
  // densidad que mas se nota.
  //
  // Cerrado es una linea. Al enfocarlo o al escribir algo se abre entero, con su contador
  // y su boton. No se pierde nada: se deja de reservar sitio para lo que aun no pasa.
  const [enfocado, setEnfocado] = useState(false);
  // Y ABIERTO TAMBIEN MIENTRAS PUBLICA. Sin esto, si el campo pierde el foco justo al
  // pulsar —que es lo que pasa al hacer clic en el boton en algunos navegadores—, el
  // compositor se cerraba en pleno envio y escondia el «Publicando…»: la persona no veia
  // nada moverse y volvia a pulsar. Lo cazo la prueba que ya existia, no yo.
  const abierto = enfocado || texto.trim().length > 0 || publicando;

  const limpio = texto.trim();
  const restantes = LIMITE_TEXTO_PUBLICACION - texto.length;
  const puedePublicar = limpio.length > 0 && restantes >= 0 && !publicando;

  const publicar = () => {
    if (!puedePublicar) return;
    onPublicar(limpio);
    setTexto('');
  };

  return (
    <section
      data-component-id="CMP-S2-Compositor"
      data-figma-frame="19140:7458"
      className="flex flex-col gap-3 rounded-[var(--radius-xl)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] p-[18px]"
    >
      <div className="flex items-start gap-3">
        <span
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-xs font-bold text-[color:var(--color-surface)]"
          aria-hidden="true"
        >
          {iniciales}
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <label htmlFor="compositor-muro" className="sr-only">
            Escribe una publicación
          </label>
          <textarea
            id="compositor-muro"
            value={texto}
            rows={abierto ? 3 : 1}
            onFocus={() => setEnfocado(true)}
            onBlur={() => setEnfocado(false)}
            maxLength={LIMITE_TEXTO_PUBLICACION}
            disabled={publicando}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="¿Qué tal ha ido la salida?"
            className={cn(
              'w-full resize-none rounded-[var(--radius-lg)] border bg-[color:var(--color-surface-muted)] px-3.5 py-2.5 text-sm text-[color:var(--color-text-strong)] outline-none transition-[border-color] placeholder:text-[color:var(--color-text-faint)] focus-visible:border-[color:var(--color-primary)] disabled:opacity-60',
              error
                ? 'border-[color:var(--color-danger)]'
                : 'border-[color:var(--color-border-soft)]',
            )}
          />

          {abierto && (
            <div className="flex flex-wrap items-center gap-3">
              {/* EL CONTADOR SÓLO APARECE CUANDO IMPORTA. Enseñar «0 / 500» sobre un campo
                vacío es ruido: convierte en tarea lo que todavía no lo es. */}
              {texto.length >= UMBRAL_AVISO && (
                <span
                  className={cn(
                    'font-mono text-2xs font-semibold tabular-nums',
                    restantes < 0
                      ? 'text-[color:var(--color-danger)]'
                      : 'text-[color:var(--color-text-muted)]',
                  )}
                >
                  {texto.length} / {LIMITE_TEXTO_PUBLICACION}
                </span>
              )}
              <span className="flex-1" aria-hidden="true" />
              <Button
                eventId="feed.post.create"
                variant="primary"
                size="sm"
                disabled={!puedePublicar}
                onClick={publicar}
              >
                {publicando ? 'Publicando…' : 'Publicar'}
              </Button>
            </div>
          )}

          {error && (
            <Text as="p" role="alert" size="xs" weight="semibold" tone="danger">
              No se ha podido publicar. Tu texto sigue aquí: vuelve a intentarlo.
            </Text>
          )}
        </div>
      </div>

      {/* LO QUE EL FIGMA PROMETE Y EL BACKEND NO GUARDA, DICHO EN VOZ ALTA.
          Es la diferencia entre una pantalla incompleta y una pantalla que engaña: quien
          escribe aquí tiene derecho a saber que su salida sale con la privacidad que ya
          tenga configurada, y no con la que habría elegido en unos conmutadores falsos. */}
      {/* EL AVISO, EN UNA LÍNEA Y PLEGADO.
          Decía lo mismo en tres líneas dentro de una caja gris, y medido sobre la pantalla
          real se comía el primer tercio del muro: entrabas a leer y lo primero era una
          explicación. El aviso hay que darlo —quien escribe tiene derecho a saber que su
          salida sale con la privacidad que ya tenga, no con la que habría elegido en unos
          conmutadores que no existen— pero no hace falta darlo a gritos cada vez.
          `<details>` es nativo: se pliega y despliega sin estado ni JavaScript. */}
      <details className="group text-2xs text-[color:var(--color-text-muted)]">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 font-medium outline-none focus-visible:underline">
          <span className="shrink-0 text-[color:var(--color-label)]" aria-hidden="true">
            <Icon name="help" size={12} />
          </span>
          De momento sólo se publica el texto
        </summary>
        <p className="mt-1.5 pl-[18px] leading-relaxed">
          Las fotos, elegir quién puede verlo y etiquetar a quien te acompañó llegarán cuando el
          servidor los admita. Tu entrenador ve la sesión completa publiques o no: lo social no
          cambia tu plan.
        </p>
      </details>
    </section>
  );
}
