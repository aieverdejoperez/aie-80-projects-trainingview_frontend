// Del panel de negocio a la tarjeta «Negocio» del inicio.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTA PIEZA EXISTE
//
// Es la CUARTA tarjeta de la columna derecha del nodo (`19681:28624`, 446×245) y la única
// que faltaba: en pantalla la columna era «Esta semana → Temporada → Mensajes» y el Figma
// pone «Esta semana → Temporada → Negocio → Mensajes».
//
// Y el motivo era el de siempre: `dashboard.mapper.ts` escribe `business: null` a pelo
// porque `HomeDashboardDto` no manda nada de facturación. Pero el panel de negocio SÍ
// existe, con su endpoint y su contrato (`useBusinessDashboardQuery`), y trae exactamente
// lo que la tarjeta del inicio pide: ingreso recurrente con su comparación, la tendencia
// para el mini-gráfico, clientes activos, sesiones de la semana y los cobros.
//
// Cuarta vez hoy con el mismo patrón —mensajes, quedada/comunidad, fases y ahora negocio—,
// y por eso la lección está escrita en §5 del plan: «este DTO no lo trae» NO es «el dato no
// existe».
//
// Vive en `components/` porque el guard B1 prohíbe que `features/home` importe de
// `features/business`.

import type { BusinessDashboard } from '@/features/business/dashboard';
import type { HomeBusiness } from '@/features/home';

/**
 * El panel de negocio, en la forma que pinta la tarjeta del inicio.
 *
 * Devuelve `undefined` sin datos: la tarjeta es del ENTRENADOR y un atleta no tiene
 * facturación, así que ahí no debe aparecer nada — ni siquiera un hueco que explique.
 */
/**
 * `esEntrenador` NO es un adorno: sin él, un DEPORTISTA ve el panel de negocio.
 *
 * El comentario que había aquí decía que no hacía falta preguntar por el rol porque «un
 * atleta no tiene negocio, la consulta devuelve vacío». **Medido: es falso.**
 * `useBusinessDashboardQuery` no tiene `enabled` —se lanza para todo el que abra el inicio—
 * y su handler de MSW responde 200 con facturación inventada sin mirar quién pregunta. Con
 * los mocks encendidos, que es como se ve la beta, el deportista veía el negocio de otro.
 *
 * Colgar una decisión de privacidad de que «la respuesta venga vacía» es lo que falla en
 * cuanto el backend contesta algo por error, o en cuanto queda caché de otra sesión.
 *
 * Ojo con lo que ESTO NO ES: el rol vive en `localStorage` (`tv_active_role_v1`) y se edita
 * desde la consola. Esto es presentación —no enseñarle a alguien una pantalla que no es
 * suya—, no autorización. Si el negocio llevara facturación real, lo niega el endpoint.
 */
export function negocioDelInicio(
  panel: BusinessDashboard | undefined,
  esEntrenador: boolean,
): HomeBusiness | undefined {
  if (!esEntrenador) return undefined;
  if (!panel) return undefined;

  const { recurringRevenue: ingresos, collections: caja } = panel;
  const delta = ingresos.currentCents - ingresos.previousCents;

  return {
    // El nodo rotula «Ingresos de abril»; el mes lo fija el SERVIDOR (`panel.month`), no el
    // navegador — si lo pusiera el cliente, dos personas en husos distintos verían meses
    // distintos para el mismo dato.
    revenueLabel: `Ingresos de ${mesLargo(panel.month)}`,
    revenueValue: euros(ingresos.currentCents, panel.currency),
    // Con signo, y sólo si hay con qué comparar: «+0 €» sobre un mes sin anterior es una
    // comparación inventada.
    revenueDelta:
      ingresos.previousCents > 0
        ? `${delta >= 0 ? '+' : '−'}${euros(Math.abs(delta), panel.currency)}`
        : '',
    // El mini-gráfico va en 0–100 relativo al mes más alto: son barras de tendencia, no una
    // escala absoluta. Con todos los meses a cero se pinta plano en vez de dividir por cero.
    spark: barras(panel.revenueTrend.map((p) => p.amountCents)),
    rows: [
      {
        key: 'clientes',
        label: 'Clientes activos',
        value: String(panel.activeClients),
        badge: panel.clientFlow.newThisMonth > 0 ? `+${panel.clientFlow.newThisMonth}` : null,
      },
      {
        key: 'sesiones',
        label: 'Sesiones esta semana',
        value: String(panel.sessionsThisWeek),
        badge: null,
      },
      {
        key: 'cobros',
        label: 'Pendiente de cobro',
        value: euros(caja.outstandingCents, panel.currency),
        // El contador delante del valor que pide el contrato del inicio: cuántas facturas
        // hay detrás de esa cifra. Sin él, «1.240 €» no dice si es una factura o quince.
        badge: caja.outstandingInvoices > 0 ? String(caja.outstandingInvoices) : null,
      },
    ],
  };
}

/** `2026-04` → «abril». El nodo escribe el mes con letra, no `2026-04`. */
function mesLargo(mes: string): string {
  const [anio, m] = mes.split('-').map(Number);
  if (!anio || !m) return mes;
  // Día 1 a mediodía: con las 00:00 y un huso negativo la fecha se va al mes anterior.
  return new Date(anio, m - 1, 1, 12).toLocaleDateString('es-ES', { month: 'long' });
}

/** Céntimos → «2.840 €», sin decimales: en el inicio la cifra se lee de un vistazo. */
function euros(centimos: number, moneda: string): string {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: moneda,
    maximumFractionDigits: 0,
  }).format(centimos / 100);
}

/** Serie de importes → alturas 0–100 relativas al mayor. */
function barras(importes: readonly number[]): number[] {
  if (importes.length === 0) return [0];
  const mayor = Math.max(...importes);
  if (mayor <= 0) return importes.map(() => 0);
  return importes.map((n) => Math.round((n / mayor) * 100));
}
