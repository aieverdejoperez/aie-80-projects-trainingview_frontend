'use client';

// TabBar — LA barra de pestañas de la app. Una sola.
//
// POR QUÉ ESTA PIEZA EXISTE. Se contaron 18 barras de pestañas escritas a mano en el
// producto, con seis aspectos distintos: cápsula gris, solapa con subrayado lima, píldora
// de relleno sólido, píldora que sólo cambia el color del borde, botones sueltos sin
// contenedor y una fila con `role="radiogroup"`. La misma persona cambiaba de pestaña en
// Rendimiento y en Personal y veía dos productos. La causa no era el gusto de nadie: era
// que no había dónde escribirlo UNA vez, así que cada pantalla se lo inventaba.
//
// POR QUÉ ESTA FORMA Y NO OTRA — cápsula gris + botón del sistema, activo en blanco
// elevado:
//
//  · **Cápsula, no solapa.** La solapa con subrayado necesita una línea divisoria debajo
//    que la sostenga, y esa línea parte la pantalla en dos justo donde el contenido tiene
//    que leerse seguido. La cápsula se cierra sobre sí misma y no toca al resto.
//  · **El activo en blanco elevado, no en lima.** El lima es la marca y significa ACCIÓN.
//    Una pestaña ya seleccionada no es una acción pendiente: es dónde estás. Pintarla de
//    marca gasta el único color fuerte del producto en decir algo que el relieve ya dice,
//    y en pantallas donde el dato SÍ lleva color (el deporte, las zonas) las dos cosas
//    compiten por la misma atención.
//  · **Rótulos en caja normal, sin icono.** Las versalitas cuestan ~20 % más de ancho para
//    la misma palabra y se leen peor; el icono duplica lo que el rótulo ya dice y roba los
//    píxeles que necesita el texto cuando la barra se desliza en móvil.
//  · **Se DESLIZA, no se parte.** Cuatro rótulos suman más que el ancho útil de un móvil.
//    Un rótulo de pestaña partido en tres líneas deja de parecer una pestaña; una barra que
//    se desplaza sigue pareciéndolo, y la pestaña cortada avisa de que hay más.
//
// Ojo con lo que NO es esto: una fila de FILTROS (`aria-pressed`, varios a la vez, no
// cambian de panel) es otra pieza y no debe usar TabBar. Aquí sólo lo que conmuta el panel
// que hay debajo, que es lo que un lector de pantalla anuncia como «pestaña 2 de 4».

import type * as React from 'react';

import type { EventId } from '@/shared/analytics';
import { cn } from '@/shared/utils/cn';

import { Button } from '../primitives/button';

export interface TabItem<K extends string = string> {
  key: K;
  label: React.ReactNode;
  /**
   * Contador a la derecha del rótulo. Va DENTRO del botón y en `tabular-nums` porque una
   * cifra que cambia de ancho hace saltar la pestaña de al lado.
   */
  count?: number;
  disabled?: boolean;
}

export interface TabBarProps<K extends string = string> {
  /**
   * Prefijo de los identificadores. Cada pestaña es `${id}-tab-${key}` y su panel
   * `${id}-panel-${key}`. Se pide explícito —en vez de generarlo— porque el panel vive en
   * otro componente y tiene que poder nombrar el mismo par sin adivinarlo: para eso está
   * `tabPanelProps(id, key)`.
   */
  id: string;
  tabs: readonly TabItem<K>[];
  value: K;
  onChange: (key: K) => void;
  /** Evento de analítica; se emite con `{ tab: <key> }` añadido. */
  eventId: EventId;
  /**
   * Rótulo del GRUPO para lector de pantalla («Secciones de rendimiento»). Se llama
   * `ariaLabel` y no `label` porque no es copy visible: aterriza en el `aria-label` del
   * tablist. Con el nombre corto, el guard `view-authoring` lo contaba como texto de
   * usuario sin traducir — y tenía razón en desconfiar: dos props llamadas igual, una
   * visible y otra no, es exactamente lo que un guard no puede distinguir.
   */
  ariaLabel: string;
  className?: string;
}

/**
 * Props del panel que gobierna una pestaña. Se exporta para que el par
 * `aria-controls` ↔ `aria-labelledby` se escriba una vez: montado a mano en cada pantalla
 * se olvidaba en 17 de 18 barras, y sin él un lector de pantalla no puede decir qué
 * región acaba de cambiar.
 */
export function tabPanelProps(id: string, key: string) {
  return {
    id: `${id}-panel-${key}`,
    role: 'tabpanel' as const,
    'aria-labelledby': `${id}-tab-${key}`,
  };
}

export function TabBar<K extends string>({
  id,
  tabs,
  value,
  onChange,
  eventId,
  ariaLabel,
  className,
}: TabBarProps<K>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        // `w-fit` para que la cápsula mida lo que miden sus pestañas y no se estire a todo
        // el ancho disponible; `max-w-full` + `overflow-x-auto` para que en móvil se
        // deslice por dentro en vez de desbordar la página.
        'scrollbar-none flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-[var(--radius-pill)] bg-[color:var(--color-surface-inset)] p-1',
        className,
      )}
    >
      {tabs.map((tab) => {
        const selected = tab.key === value;
        return (
          <Button
            key={tab.key}
            id={`${id}-tab-${tab.key}`}
            role="tab"
            aria-selected={selected}
            aria-controls={`${id}-panel-${tab.key}`}
            // Una pestaña no seleccionada no debe recibir el foco por tabulador: el
            // tablist es UNA parada y dentro se navega con las flechas.
            tabIndex={selected ? 0 : -1}
            disabled={tab.disabled}
            eventId={eventId}
            eventProps={{ tab: tab.key }}
            variant="ghost"
            size="sm"
            onClick={() => onChange(tab.key)}
            onKeyDown={(event) => {
              // Flechas, Inicio y Fin: es lo que un lector de pantalla espera de un
              // tablist. Sin esto la barra se anuncia como pestañas y no se comporta como
              // tales, que es peor que no anunciarlas.
              const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
              let next = -1;
              if (delta !== 0) {
                const i = tabs.findIndex((t) => t.key === value);
                next = (i + delta + tabs.length) % tabs.length;
              } else if (event.key === 'Home') {
                next = 0;
              } else if (event.key === 'End') {
                next = tabs.length - 1;
              }
              if (next < 0) return;
              event.preventDefault();
              const target = tabs[next];
              if (!target || target.disabled) return;
              onChange(target.key);
              document.getElementById(`${id}-tab-${target.key}`)?.focus();
            }}
            className={cn(
              // `normal-case` cancela las versalitas que el Button trae de la variante de
              // marca; `shrink-0` impide que la pestaña se estruje al deslizar.
              'shrink-0 normal-case',
              selected
                ? 'bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]'
                : 'text-[color:var(--color-text-muted)]',
            )}
          >
            {tab.label}
            {typeof tab.count === 'number' && (
              <span className="tabular-nums text-[color:var(--color-label)] text-xs">
                {tab.count}
              </span>
            )}
          </Button>
        );
      })}
    </div>
  );
}
