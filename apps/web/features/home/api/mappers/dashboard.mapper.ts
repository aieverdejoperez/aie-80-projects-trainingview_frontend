import type { GetApiV1HomeDashboardResponse } from '@/lib/api/generated/app-api/home/home.zod';
import type { z } from 'zod';
import type { HomeDashboardResponse } from '../contracts/dashboard.contract';

type DtoType = z.infer<typeof GetApiV1HomeDashboardResponse>;

/**
 * «Buenos días» / «Buenas tardes» / «Buenas noches», por el reloj de quien mira.
 *
 * Se calcula con la hora LOCAL, no con la del servidor: quien abre la aplicación a las ocho
 * de la mañana en Palma tiene que leer «Buenos días» aunque el proceso viva en otro huso.
 */
export function saludoPorLaHora(cuando: Date): string {
  const hora = cuando.getHours();
  if (hora < 6) return 'Buenas noches';
  if (hora < 14) return 'Buenos días';
  if (hora < 21) return 'Buenas tardes';
  return 'Buenas noches';
}

export function mapHomeDashboard(dto: DtoType): HomeDashboardResponse {
  const user = dto.user;
  const userName = user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Atleta';
  const initials = user?.initials || 'AT';

  // LA SEMANA DE LA TEMPORADA SE CALCULA UNA VEZ, y la usan los dos sitios que la
  // enseñan: la subcabecera del saludo y la tarjeta «Temporada». Estaba sólo dentro del
  // bloque de la tarjeta, así que la subcabecera no podía llegar a ella.
  const semanaDeTemporada = (() => {
    const s = dto.activeSeason;
    if (!s?.startDate || !s?.endDateExclusive) return null;
    const MS_SEMANA = 7 * 24 * 60 * 60 * 1000;
    const inicio = new Date(s.startDate);
    const fin = new Date(s.endDateExclusive);
    if (
      Number.isNaN(inicio.getTime()) ||
      Number.isNaN(fin.getTime()) ||
      fin.getTime() <= inicio.getTime()
    ) {
      return null;
    }
    const totales = Math.max(1, Math.round((fin.getTime() - inicio.getTime()) / MS_SEMANA));
    const ahora = dto.referenceDate ? new Date(dto.referenceDate) : new Date();
    const actual = Math.min(
      totales,
      Math.max(1, Math.ceil((ahora.getTime() - inicio.getTime()) / MS_SEMANA)),
    );
    return { actual, totales };
  })();

  // Formatear la fecha para el greeting ("Sábado 18 de abril")
  const referenceDate = dto.referenceDate ? new Date(dto.referenceDate) : new Date();
  const formatter = new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  let dateLabel = formatter.format(referenceDate);
  // Capitalizar primer caracter (p.ej. "Sábado")
  dateLabel = dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1);

  // LA SUBCABECERA DICE LA SEMANA, que es lo que el nodo 19681:28078 escribe: «Sábado 18
  // de abril · Semana 16 de la temporada».
  //
  // Aquí ponía el NOMBRE de la temporada («… · Travesía de Menorca») bajo un comentario
  // que decía «Semana de la temporada, si aplica»: el comentario describía una cosa y el
  // código hacía otra. Y el nombre ya está dos veces en la pantalla —en la tarjeta
  // «Temporada» y en su enlace—, mientras que en qué semana vas no estaba en ninguna.
  //
  // Sin fechas de temporada no hay semana que contar, y entonces no se añade nada: una
  // «Semana 1 de 1» inventada es peor que una fecha a secas.
  if (semanaDeTemporada) {
    dateLabel += ` · Semana ${semanaDeTemporada.actual} de la temporada`;
  }

  const streakDays = dto.streak?.currentDays || 0;

  // Stats
  const stats = [];

  // LA VARIACIÓN SE CALCULA, no se deja en `null`.
  //
  // Los tres indicadores llevaban `delta: null` fijo, así que la flecha del Figma no se
  // ha visto nunca. Y no era que el dato faltara: `HomePeriodDto` declara
  // `previousActivities`, `previousCompletedActivities`, `previousDurationMinutes` y
  // `previousDistanceMeters` — el periodo anterior viaja al lado del actual.
  //
  // Reglas, y cada una está por un caso que sale mal:
  //   · Sin anterior (`undefined`) NO hay variación. `undefined` no es cero: la primera
  //     semana de alguien no es «has bajado un 100 %».
  //   · Con anterior CERO tampoco se pinta porcentaje: dividir entre cero da `Infinity`,
  //     y «+∞ %» no es una noticia, es una división mal hecha.
  //   · Igual que antes es `flat`, y se dice: enseñar la variación sólo cuando cambia
  //     deja al lector sin saber si es que no cambió o si es que no se calcula.
  //   · Bajar no siempre es malo —menos minutos en semana de descarga es el plan—, pero
  //     el tono sólo colorea `down`, y quien mira decide. La banda no opina.
  const variacion = (
    actual: number | null | undefined,
    anterior: number | null | undefined,
    unidad: 'abs' | 'pct',
  ): { delta: string | null; deltaTone: 'up' | 'down' | 'neutral' } => {
    if (actual == null || anterior == null) return { delta: null, deltaTone: 'neutral' };
    const diferencia = actual - anterior;
    if (diferencia === 0) return { delta: '=', deltaTone: 'neutral' };
    const signo = diferencia > 0 ? '+' : '−';
    const tono = diferencia > 0 ? ('up' as const) : ('down' as const);
    if (unidad === 'abs') {
      return { delta: `${signo}${Math.abs(diferencia)}`, deltaTone: tono };
    }
    // En porcentaje hace falta una base contra la que dividir.
    if (anterior === 0) return { delta: null, deltaTone: 'neutral' };
    const pct = Math.round((Math.abs(diferencia) / anterior) * 100);
    return { delta: `${signo}${pct} %`, deltaTone: tono };
  };
  if (dto.period) {
    const period = dto.period;
    const rawPct = period.adherencePct ?? 0;
    const adherencePct = Math.min(100, Math.max(0, Math.round(rawPct > 1 ? rawPct : rawPct * 100)));
    stats.push({
      key: 'sessions_period',
      label: 'Sesiones completadas',
      icon: 'calendar',
      value: `${period.completedActivities || 0}/${period.plannedActivities || 0}`,
      // En sesiones la variación va en unidades, no en porcentaje: «+1 sesión» se
      // entiende y «+9 %» de una cuenta de once no dice nada.
      ...variacion(period.completedActivities, period.previousCompletedActivities, 'abs'),
      progressPct: adherencePct,
      caption: `Cumplimiento · ${adherencePct}%`,
    });

    stats.push({
      key: 'duration_period',
      label: 'Tiempo entrenado',
      icon: 'clock',
      value: period.durationMinutes
        ? `${Math.floor(period.durationMinutes / 60)}h ${period.durationMinutes % 60}m`
        : '0h 0m',
      ...variacion(period.durationMinutes, period.previousDurationMinutes, 'pct'),
      // SIN BARRA. Aquí ponía `progressPct: 0`, y una barra vacía no dice «no hay
      // objetivo», dice «vas por cero». El DTO no manda ningún objetivo de tiempo
      // contra el que medir, así que no se pinta el filete.
      caption: 'Periodo actual',
    });
  }

  // LA BARRA DE LA RACHA MIDE CONTRA EL RÉCORD, que es el único techo que el DTO manda.
  //
  // Estaba a `0` fijo: un filete vacío bajo un «23 días» que va camino del récord. El
  // Figma pone justo esto («Récord 34 días · 68 %»), y 23/34 es 68 %.
  //
  // `undefined` cuando no hay récord —no cero—: sin techo no hay proporción que pintar, y
  // una barra a cero acusaría de no llevar racha a quien lleva veintitrés días.
  const record = dto.streak?.bestDays ?? 0;
  const rachaPct = record > 0 ? Math.min(100, Math.round((streakDays / record) * 100)) : undefined;
  stats.push({
    key: 'streak',
    label: 'Racha actual',
    icon: 'flame',
    value: streakDays.toString(),
    // El DTO no manda la racha del periodo anterior, así que no hay variación que
    // calcular. Se dice con `null`, no con un cero inventado.
    delta: null,
    deltaTone: 'neutral' as const,
    progressPct: rachaPct,
    caption: record > 0 ? `Récord ${record} días · ${rachaPct}%` : 'Sigue así',
    unit: 'días',
  });

  // Mapeo de todaySession y todaySchedule
  let todaySession = null;
  const todaySchedule = [];
  if (dto.todayActivities && dto.todayActivities.length > 0) {
    const act = dto.todayActivities[0];
    if (act) {
      todaySession = {
        // SIN `|| "swimming"`. Ese respaldo enseñaba «Natación en piscina» —chip, color y
        // pictograma incluidos— a quien no había mandado ningún deporte. Un deporte
        // inventado en la tarjeta de la sesión de hoy no es un detalle: es lo primero
        // que se lee. Sin disciplina no se pinta chip.
        sport: act.sportDisciplineId ?? null,
        sportColor: 'var(--color-primary-base)',
        sportIcon: 'session',
        title: act.title || 'Sesión programada',
        planLabel: act.plan?.description || '',
        coachInitials: null,
        timeLabel: act.startAtUtc
          ? `HOY · ${new Date(act.startAtUtc).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`
          : 'HOY',
        metrics: [
          {
            label: 'Duración',
            value: act.durationMinutes ? `${act.durationMinutes} min` : '—',
          },
          ...(act.plan?.distanceKm
            ? [{ label: 'Distancia', value: `${act.plan.distanceKm} km` }]
            : []),
          // TERCERA CIFRA: el rango de zonas, sacado del propio plan.
          //
          // El Figma pone aquí cuatro («45 min», «2 km», «85» y «Z1–Z3»). La tercera
          // suya es una carga con su sigla: ni el rótulo se copia ni el dato existe —
          // `HomeActivityPlanDto` no manda ninguna carga. La de zonas sí sale del plan.
          //
          // Se ordenan por su NÚMERO, no alfabéticamente: con diez zonas «Z10» iría
          // entre «Z1» y «Z2», y el rango saldría al revés.
          ...(() => {
            const numeros = (act.plan?.zones ?? [])
              .map((z) => Number.parseInt((z.zone ?? '').replace(/\D/g, ''), 10))
              .filter((n) => Number.isFinite(n))
              .sort((a, b) => a - b);
            if (numeros.length === 0) return [];
            const min = numeros[0];
            const max = numeros[numeros.length - 1];
            // Una sola zona no es un rango: «Z2–Z2» se lee como un error.
            return [
              {
                label: 'Zonas',
                value: min === max ? `Z${min}` : `Z${min}–Z${max}`,
              },
            ];
          })(),
        ],
        // ALTURA RELATIVA, no minutos topados a 100.
        //
        // Ponía `Math.min(100, z.minutes)`, y el contrato dice «alturas relativas
        // 0–100». Con eso, una zona de 120 minutos y una de 100 se pintaban iguales, y
        // una sesión entera por debajo de 100 minutos salía con las barras aplastadas
        // contra el suelo. Se normaliza contra la zona más larga, que es lo que la
        // vista espera.
        structure: (() => {
          const minutos = (act.plan?.zones ?? []).map((z) => Math.max(0, z.minutes || 0));
          const pico = Math.max(0, ...minutos);
          if (pico === 0) return [];
          return minutos.map((m) => Math.round((m / pico) * 100));
        })(),
        // EL PIE LO ESCRIBE EL PLAN, no el mapper.
        //
        // Aquí ponía «Estructura de sesión» FIJO: el mismo rótulo para una pirámide de
        // 8×200 que para unas series de fuerza. `plan.description` y `plan.intensity`
        // vienen en el DTO y son exactamente las dos líneas que el Figma pone debajo
        // del gráfico. Si no vienen, no se rellena con una frase de relleno.
        structureLabel: act.plan?.description ?? '',
        // Segunda línea del gráfico. Opcional en el contrato y opcional de verdad: sin
        // `intensity` no se pinta, en vez de dejar una línea vacía bajo el pie.
        structureSublabel: act.plan?.intensity ?? undefined,
      };
    }

    for (let i = 0; i < dto.todayActivities.length; i++) {
      const a = dto.todayActivities[i];
      if (!a) continue;

      const startDate = a.startAtUtc ? new Date(a.startAtUtc) : null;
      let timeLabel = 'HOY';
      if (startDate && a.durationMinutes) {
        const end = new Date(startDate.getTime() + a.durationMinutes * 60000);
        timeLabel = `${startDate.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })} - ${end.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`;
      } else if (startDate) {
        timeLabel = startDate.toLocaleTimeString('es-ES', {
          hour: '2-digit',
          minute: '2-digit',
        });
      }

      todaySchedule.push({
        id: a.activityId || `act-${i}`,
        title: a.title || 'Sesión programada',
        timeLabel,
        color: 'var(--color-primary)',
        sport: a.sportDisciplineId || undefined,
      });
    }
  }

  // Mapeo de season
  let season = null;
  if (dto.activeSeason) {
    const s = dto.activeSeason;
    const daysLeft = s.endDateExclusive
      ? Math.max(
          0,
          Math.ceil(
            (new Date(s.endDateExclusive).getTime() - referenceDate.getTime()) /
              (1000 * 60 * 60 * 24),
          ),
        )
      : 0;
    /**
     * LA SEMANA Y EL AVANCE, CALCULADOS DE LAS DOS FECHAS.
     *
     * `activeSeason` manda `startDate` y `endDateExclusive`. Con eso, la semana en
     * curso, el total de semanas y el porcentaje salen solos: no hace falta que el
     * backend los mande. Estaban clavados a mano —«Semana activa», «Progreso», `0`— y
     * eso es peor que no ponerlos, porque PARECEN datos: la barra de progreso salia
     * siempre vacia y el rotulo siempre decia lo mismo pasara lo que pasara.
     *
     * Sin `startDate` no se puede calcular nada, y entonces se dice que no se sabe en
     * vez de enseñar una semana inventada.
     */
    // LA MISMA CUENTA QUE LA SUBCABECERA, no una copia. Estaba escrita dos veces —aquí
    // y arriba— y dos copias de un cálculo acaban discrepando: bastaba con que una
    // redondeara y la otra truncara para que la cabecera dijera «Semana 8» y la tarjeta
    // «Semana 9 de 16» en la misma pantalla.
    const inicio = s.startDate ? new Date(s.startDate) : null;
    const fin = s.endDateExclusive ? new Date(s.endDateExclusive) : null;
    const hayTramo = semanaDeTemporada !== null;
    const semanasTotales = semanaDeTemporada?.totales ?? 0;
    const semanaActual = semanaDeTemporada?.actual ?? 0;
    const avancePct = hayTramo ? Math.round((semanaActual / semanasTotales) * 100) : 0;

    /** «12 de septiembre», la fecha de fin tal y como la escribe el Figma. */
    const fechaFin =
      fin && !Number.isNaN(fin.getTime())
        ? new Intl.DateTimeFormat('es-ES', {
            day: 'numeric',
            month: 'long',
          }).format(fin)
        : null;

    season = {
      id: s.seasonId || 'season-1',
      name: s.name || 'Temporada',
      goalLabel: null,
      // «12 de septiembre · faltan 147 días». Antes era solo la cuenta atras: un
      // numero de dias sin fecha obliga a hacer la resta mentalmente.
      dateLabel: fechaFin ? `${fechaFin} · faltan ${daysLeft} días` : '',
      daysLeft: daysLeft,
      // VACIO A PROPOSITO: el endpoint del home no manda fases del macrociclo.
      // Inventar una sola llamada «Fase actual» con peso 100 pintaba un rail de fases
      // con una unica fase que ocupaba la barra entera y no decia nada.
      phases: [],
      phaseIndex: 0,
      weekLabel: hayTramo ? `Semana ${semanaActual} de ${semanasTotales}` : 'Semana activa',
      weekCounter: hayTramo ? `${semanaActual}/${semanasTotales}` : '',
      progressLabel: hayTramo
        ? `${avancePct} % de la temporada completada`
        : 'Sin fechas de temporada',
      progressPct: avancePct,
      readiness: null,
    };
  }

  let week = null;
  if (dto.week?.days) {
    const days = dto.week.days.map((d) => {
      const date = d.date ? new Date(d.date) : new Date();
      return {
        label: new Intl.DateTimeFormat('es-ES', { weekday: 'narrow' }).format(date).toUpperCase(),
        num: date.getDate(),
        today: date.toDateString() === referenceDate.toDateString(),
        done: (d.completedActivities || 0) > 0,
        // El dato CRUDO del backend, sin inventar nada. Aquí ponía `sportIcon: 'session'`
        // fijo, y `icon.tsx` mapea `session → Dumbbell`: de ahí la misma mancuerna en los
        // siete días, también en los que no hay sesión. El deporte del día viaja en el DTO
        // como GUID de disciplina; traducirlo a pictograma necesita el catálogo (hooks), y
        // eso vive en la vista, no en un mapper puro.
        sportDisciplineIds: d.sportDisciplineIds ?? [],
      };
    });

    /**
     * Cumplimiento semanal: se redondea, y `null` se PROPAGA.
     *
     * Dos cosas que tumbaban o falseaban la tarjeta:
     *   · El backend manda un decimal de 1 decimal (1 de 3 sesiones → `33.3`) y el
     *     contrato exige entero. Sin `Math.round` el `.parse()` lanza y CAE EL HOME.
     *     Se redondea igual que el `adherencePct` del periodo (línea 35).
     *   · El `|| 0` de antes convertía el `null` del backend en «0% de cumplimiento».
     *     Ese `null` es deliberado y significa «no había nada planificado»
     *     (`GetTrainingOverview.cs:143-150`), que no es lo mismo que fallar el plan.
     */
    const rawWeekPct = dto.week.adherencePct;
    const planPct =
      rawWeekPct === null || rawWeekPct === undefined
        ? null
        : Math.min(100, Math.max(0, Math.round(rawWeekPct)));

    /**
     * LA PROXIMA SESION, SACADA DE LAS ACTIVIDADES DE HOY.
     *
     * Aqui habia `nextLabel: "Próxima"` y `nextTitle: "Sesión"` escritos a mano: la
     * fila se pintaba SIEMPRE, con esas dos palabras, hubiera sesion o no. Una fila
     * pulsable que dice «Sesion» y lleva al calendario tenga o no tenga nada detras.
     *
     * Se elige la primera actividad de hoy que aun no este hecha, por hora de inicio.
     * El `status` del backend no tiene un juego cerrado documentado, asi que el
     * criterio de «pendiente» es el que no depende de el: que no este completada.
     */
    const pendientesDeHoy = (dto.todayActivities ?? [])
      .filter((a) => (a.status ?? '').toLowerCase() !== 'completed')
      .sort((a, b) => (a.startAtUtc ?? '').localeCompare(b.startAtUtc ?? ''));
    const proxima = pendientesDeHoy[0];

    /** «HOY 07:00» — la hora solo se anade si el backend la manda. */
    const horaProxima = proxima?.startAtUtc
      ? new Intl.DateTimeFormat('es-ES', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(new Date(proxima.startAtUtc))
      : null;

    /** «Tecnica de brazada · 45 min» — la duracion solo si viene, y solo con titulo. */
    const tituloProxima = proxima?.title?.trim()
      ? proxima.durationMinutes
        ? `${proxima.title.trim()} · ${proxima.durationMinutes} min`
        : proxima.title.trim()
      : null;

    week = {
      days,
      nextLabel: tituloProxima ? (horaProxima ? `Próxima · Hoy ${horaProxima}` : 'Próxima') : null,
      nextTitle: tituloProxima,
      nextDisciplineId: tituloProxima ? (proxima?.sportDisciplineId ?? null) : null,
      // MINUTOS, no porcentaje. Antes iba `Math.min(100, durationMinutes)`, así que 90 y
      // 100 minutos daban exactamente la misma barra. La altura la normaliza quien pinta.
      volumeMinutes: dto.week.days.map((d) => Math.max(0, d.durationMinutes || 0)),
      sessions: `${dto.week.completedActivities || 0} / ${dto.week.plannedActivities || 0}`,
      time: `${Math.floor((dto.week.durationMinutes || 0) / 60)}h ${(dto.week.durationMinutes || 0) % 60}m`,
      // TERCERA CIFRA DEL RESUMEN. Aqui ponia `"-"` FIJO: una columna que nunca tuvo
      // dato, porque el endpoint del home no manda carga. El backend SI manda
      // `week.distanceMeters`, asi que la columna dice la distancia de la semana.
      // Cero es un dato legitimo y se enseña como «0,0 km».
      //
      // El campo se llamaba `load` y el rotulo decia «Carga»: distancia disfrazada de
      // carga. Ahora los dos dicen distancia, que es lo que hay.
      distance: `${((dto.week.distanceMeters || 0) / 1000).toFixed(1).replace('.', ',')} km`,
      planPct,
      trend: null,
    };
  }

  /**
   * Icono de cada integración, POR NOMBRE QUE EXISTE DE VERDAD EN `ICON_MAP`.
   *
   * Aquí había `'watch'` y `'share-2'`, y NINGUNO DE LOS DOS está en el mapa de
   * `components/ui/icon.tsx`. `Icon` cae entonces a su reserva —un `Square` vacío— así que
   * la fila de dispositivos salía con cuadraditos grises en lugar de iconos. Comprobados
   * los 107 nombres del mapa uno a uno: `watch`, `scale`, `heart-rate`, `activity` y
   * `target` no existen; `device`, `heart`, `share` y `plug` sí.
   *
   * Se elige por proveedor y no por marca: dibujar el logotipo de Garmin o Strava en la
   * interfaz es meter una marca registrada ajena, y además el diseño de Figma usa una
   * silueta de dispositivo genérica, no logotipos.
   */
  // SOLO DOS ENTRADAS, a proposito. `ProviderCatalog.cs` declara exactamente `garmin` y
  // `strava`, y su propio comentario explica que `apple_health`, `google_fit`, `polar` y
  // `wahoo` se quedan fuera porque no tienen adaptador ni credenciales, y «ofrecerlos como
  // conectables seria mentir». El Figma dibuja ademas una banda de pulso y una bascula: no
  // existen en el dominio, asi que preparar aqui su icono seria escribir codigo para un
  // dato que nadie va a emitir. Lo que no este en el catalogo cae al generico `plug`.
  const ICONO_POR_PROVEEDOR: Record<string, string> = {
    garmin: 'device',
    strava: 'share',
  };
  const iconoDeIntegracion = (proveedor: string | null | undefined): string =>
    ICONO_POR_PROVEEDOR[(proveedor ?? '').toLowerCase()] ?? 'plug';

  /**
   * Instante ISO de la sincronizacion mas reciente, o `undefined` si no hay ninguna.
   *
   * `devicesSyncLabel` esta en el contrato (`dashboard.contract.ts:527`) y la tira lo pinta
   * (`home-view.tsx:146` y `:1740`), pero el mapper NO LO DEVOLVIA: no aparecia en su
   * `return`, asi que llegaba `undefined` y el `{syncLabel && …}` no renderizaba nunca.
   * Por eso «Ultima sincronizacion» no se ha visto jamas en pantalla.
   *
   * Va el instante crudo y no la frase ya formateada: el contrato del backend dice que el
   * idioma y el formato son del cliente, y una cadena «hace 8 min» cocinada aqui seria
   * intraducible. Quien la pinta decide como se lee.
   */
  const ultimaSync = (dto.devices || [])
    .map((d) => d.lastSyncAtUtc)
    .filter((x): x is string => typeof x === 'string' && x.length > 0)
    .sort()
    .at(-1);

  const devices = (dto.devices || []).map((d) => ({
    id: d.provider || 'unknown',
    icon: iconoDeIntegracion(d.provider),
    name: d.provider || 'Dispositivo',
    // El rótulo tiene que decir la verdad de los TRES estados, no dos. Antes ponía
    // «Conectado» incluso cuando `connected` era false, así que un dispositivo caído se
    // anunciaba como si estuviera al día.
    detail: !d.connected
      ? 'Sin conectar'
      : d.lastSyncAtUtc
        ? 'Sincronizado'
        : 'Conectado · sin sincronizar',
    connected: !!d.connected,
  }));

  const objectives = (dto.objectives || []).map((o, i) => ({
    id: o.objectiveId || `obj-${i}`,
    label: o.name || 'Objetivo',
    pct: 0,
    caption: o.date ? new Date(o.date).toLocaleDateString('es-ES') : '',
    detail: o.location || '',
  }));

  const feed = ((dto.feed as any[]) || []).map((f: any, i: number) => ({
    id: f?.id || `feed-${i}`,
    author: f?.author || 'Atleta',
    initials: f?.initials || 'AT',
    meta: f?.meta || '',
    title: f?.title || 'Actividad',
    metrics: f?.metrics || [],
    series: f?.series || [50, 50, 50],
    likes: f?.likes || 0,
    comments: f?.comments || 0,
    color: f?.color || 'var(--color-primary)',
  }));

  const messages = ((dto.messages as any[]) || []).map((m: any, i: number) => ({
    id: m?.id || `msg-${i}`,
    from: m?.from || 'Coach',
    initials: m?.initials || 'CO',
    tag: m?.tag || '',
    preview: m?.preview || '',
    time: m?.time || '',
    unread: !!m?.unread,
    attachment: m?.attachment,
  }));

  // SIN RESPALDOS A CERO. Aquí ponía `tl.forma || "0"` en las tres cifras y `""` en la
  // etiqueta: un backend que no mandara nada producía una tarjeta con «0 / 0 / 0»
  // presentado como la forma y la fatiga de alguien. Ahora lo que no viene, no viene.
  //
  // El `as any` se queda, y no por pereza: `HomeDashboardDto` declara `trainingLoad` como
  // `{"nullable": true}` SIN forma —o sea sin contrato—, así que no hay tipo del que
  // partir. Lo que sí hay es el esquema de salida, que valida esto en `getHomeDashboard`.
  let trainingLoad = null;
  if (dto.trainingLoad) {
    const tl = dto.trainingLoad as any;
    trainingLoad = {
      rangeLabel: tl.rangeLabel || 'Últimos 30 días',
      neuromuscular: tl.neuromuscular || [],
      cardiovascular: tl.cardiovascular || [],
      metabolic: tl.metabolic || [],
      forma: tl.forma ?? undefined,
      fatiga: tl.fatiga ?? undefined,
      estado: tl.estado ?? undefined,
      estadoTag: tl.estadoTag ?? undefined,
      ratio: tl.ratio ?? undefined,
      ratioTag: tl.ratioTag ?? undefined,
    };
  }

  return {
    userName,
    initials,
    greeting: {
      // EL SALUDO DEPENDE DE LA HORA, que es lo que el contrato lleva documentado desde
      // siempre («Buenos días» / «Buenas tardes») y lo que escribe el nodo 19681:28077.
      // Estaba clavado en «Hola», así que a las once de la noche saludaba igual que a
      // las ocho de la mañana.
      //
      // Los cortes son los del castellano hablado, no los del reloj de 24 h partido en
      // tres: la tarde empieza a comer y la noche cuando se cierra el día.
      // LA HORA SALE DEL RELOJ, no de `referenceDate`.
      //
      // `referenceDate` es una fecha de calendario («2026-08-29»), así que
      // `new Date(...)` la lee como medianoche y `getHours()` daba SIEMPRE 0: el saludo
      // decía «Buenas noches» a cualquier hora del día. Lo cazó la sonda, que compara
      // las nueve de la mañana con las once de la noche; sin ese segundo caso, «Buenas
      // noches» a las 23:00 habría pasado por correcto.
      //
      // Y es lo que toca además de lo que funciona: un saludo mira el reloj de quien
      // abre la pantalla, no el día del que hablan los datos.
      title: `${saludoPorLaHora(new Date())}, ${user?.firstName || 'Atleta'}`,
      dateLabel,
      streakDays,
      streakLabel: 'RACHA ACTUAL',
    },
    siku: null,
    stats,
    todaySession,
    todaySchedule,
    referenceDate: dto.referenceDate ?? undefined,
    season,
    trainingLoad,
    feed,
    week,
    messages,
    objectives,
    challenge: null,
    achievements: [],
    devices,
    ...(ultimaSync ? { devicesSyncLabel: ultimaSync } : {}),
    performance: null,
    coachAthletes: null,
    business: null,
    nextEvent: null,
    community: null,
    nextSession: null,
    // EL ENTRENADOR, que llegaba y se tiraba. Aquí ponía `null` fijo teniendo
    // `dto.coach` delante. `responseTime` y `online` no los manda el DTO, así que no se
    // inventan: quedan vacío y `false` — el uso de hoy es saber SI hay entrenador.
    coach: dto.coach
      ? {
          id: dto.coach.userId ?? '',
          name:
            `${dto.coach.firstName ?? ''} ${dto.coach.lastName ?? ''}`.trim() || 'Tu entrenador',
          initials: dto.coach.initials || 'EN',
          online: false,
          responseTime: '',
        }
      : null,
    recentActivity: [],
    groupHighlight: null,
    challenges: [],
  };
}
