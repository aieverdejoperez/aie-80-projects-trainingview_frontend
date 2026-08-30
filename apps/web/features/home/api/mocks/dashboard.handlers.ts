// MSW handler — GET home/dashboard.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ HACÍA FALTA, Y POR QUÉ NADIE LO ECHÓ EN FALTA
//
// No existía. `grep home lib/api/mocks/browser.ts` no devolvía nada, y
// `features/home/api/mocks/dashboard.mock.ts` es literalmente
// `export const mockDashboardResponse = {}` — un hueco con forma de mock que no sirve
// nadie. Consecuencia: con los mocks puestos, `/es/home` **no carga**. Cae entera al
// estado de error con «No se ha podido cargar el inicio», que es lo que me encontré al
// intentar ver los estados vacíos.
//
// Nadie lo notó porque en beta el módulo `home` va contra el backend real, así que el
// agujero solo muerde en desarrollo local — justo donde se diseñan las pantallas.
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ DEVUELVE, Y POR QUÉ ESE Y NO OTRO
//
// El estado de UN USUARIO RECIÉN REGISTRADO: sin sesiones, sin carga, sin temporada, sin
// dispositivos y sin feed. Es el estado más difícil de conseguir a mano —hay que crearse
// una cuenta nueva cada vez— y es exactamente el que más cuesta diseñar bien, porque es lo
// primero que ve alguien que acaba de llegar.
//
// Todos los campos del DTO generado son `.nullish()` (`lib/api/generated/app-api/home/
// home.zod.ts:9`), así que un objeto casi vacío es una respuesta válida y no una excusa.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL INTERRUPTOR, Y POR QUÉ AHORA ARRANCA EN «CON DATOS»
//
// `VACIO` estaba en `true`, y el estado vacío es el que más cuesta diseñar, así que tenía
// sentido. Lo que no tenía sentido es que la otra mitad NO FUNCIONARA: `CON_DATOS` heredaba
// `week: null` de `PRIMER_DIA` por el spread, o sea que ni poniendo `false` se podía ver la
// tarjeta «Esta semana». El interruptor tenía una sola posición útil.
//
// Ahora las dos posiciones sirven, y arranca en `false` porque el estado vacío ya está
// diseñado, verificado y cubierto por `home-week-widget.test.tsx`, mientras que la pantalla
// llena es la que hay que poder mirar para trabajar en ella.
//
// Cambia `VACIO` a `true` para volver al usuario del primer día.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';

const API = getApiBaseUrl();

/** `true` = usuario del primer día · `false` = usuario con datos. */
const VACIO = false;

/**
 * El dia de HOY en fecha de calendario LOCAL.
 *
 * `toISOString().slice(0, 10)` daba la fecha en UTC, que no es la misma que la del reloj de
 * quien mira la pantalla: en Madrid, entre las 00:00 y las 02:00, devolvia AYER. El mapper
 * compara este valor contra el reloj del navegador para decidir que casilla se pinta en
 * lima, asi que un dia de desfase mueve la bolita a la casilla equivocada.
 */
export function hoyLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Lo que el backend manda a alguien que acaba de registrarse: casi nada.
 *
 * FUNCION, no constante, por lo mismo que `conDatos()`: `referenceDate` se calcula con el
 * reloj, y `conDatos()` la hereda por spread. Mientras esto fue un objeto de modulo,
 * arreglar `conDatos()` no arreglaba nada — la fecha seguia siendo la del arranque del
 * proceso. Medido el 29-08-2026 con el servidor levantado el dia 28: la semana venia
 * correcta (24 a 30, con el 29 aun sin completar) y `referenceDate` decia `2026-08-28`, asi
 * que la bolita se quedaba en el viernes.
 */
export function primerDia() {
  return {
    referenceDate: hoyLocal(),
    // NO ESTABAN, y por eso la banda de indicadores no se veia NUNCA.
    //
    // `HomeDashboardDto` declara `period` y `streak` en `api-spec/app-api.json`, el
    // contrato los tiene, el mapper los mapea y `KpiStrip` los pinta. Lo unico que
    // faltaba en toda la cadena era que el mock los mandara: sin `period` el mapper no
    // empuja ninguna stat de sesiones, y la vista solo pinta la banda si existe
    // `sessions_period`. Cuatro piezas construidas y ni una linea en pantalla.
    //
    // Un recien llegado tiene periodo (existe, con ceros) y racha a cero. No es `null`:
    // `null` diria «no hay periodo», y si lo hay — esta vacio, que es otra cosa.
    period: {
      fromDate: hoyLocal(),
      toDate: hoyLocal(),
      activities: 0,
      plannedActivities: 0,
      completedActivities: 0,
      durationMinutes: 0,
      distanceMeters: 0,
      adherencePct: 0,
      days: [],
      previousActivities: 0,
      previousCompletedActivities: 0,
      previousDurationMinutes: 0,
      previousDistanceMeters: 0,
    },
    streak: { currentDays: 0, bestDays: 0 },
    activeSeason: null,
    coach: null,
    devices: [],
    achievements: [],
    challenges: [],
    objectives: [],
    feed: [],
    messages: [],
    todaySession: null,
    todaySchedule: [],
    week: null,
    trainingLoad: null,
  };
}

/**
 * Un usuario con algo de recorrido. Los dos proveedores son los ÚNICOS que declara
 * `ProviderCatalog.cs`; inventar aquí una báscula o una banda de pulso sería mockear un
 * dato que el backend no puede emitir, y el mock dejaría de servir para diseñar.
 */
// ─────────────────────────────────────────────────────────────────────────────
// ESTO ES UNA FUNCION, NO UNA CONSTANTE, Y ES UN ARREGLO — NO UN GUSTO
//
// Era `const CON_DATOS = { ... }` con varios `new Date()` dentro. Un objeto de modulo se
// evalua UNA SOLA VEZ, al importarlo: la semana, la temporada y las actividades de hoy
// quedaban congeladas en el instante en que arranco el proceso.
//
// Medido el 29-08-2026 con el servidor arrancado el dia 28: hoy era SABADO 29 y la tira
// «Esta semana» marcaba en lima el VIERNES 28. La bolita del dia se quedaba en el dia
// anterior y no volvia a moverse hasta reiniciar.
//
// Y no es solo cosa de local: en beta MSW corre DENTRO de la pestaña del navegador, asi
// que una pestaña abierta desde ayer sigue diciendo que hoy es ayer. Pasada la medianoche,
// toda la aplicacion miente sobre que dia es.
//
// Como funcion, cada `GET home/dashboard` recalcula. El coste es un puñado de `new Date()`
// por peticion.
export function conDatos() {
  return {
    ...primerDia(),
    // PERIODO CON DATOS, y con los `previous*` que el DTO declara.
    //
    // Los cuatro `previous*` de `HomePeriodDto` son el origen del delta que el Figma
    // pinta en cada indicador («+1», «+8 %»). El mapper los tenia disponibles y ponia
    // `delta: null` fijo, asi que la variacion no se ha visto nunca. Aqui van con
    // valores DISTINTOS de los actuales a proposito: con los mismos, el delta saldria
    // cero y no se podria distinguir «no varia» de «no se calcula».
    period: {
      fromDate: (() => {
        const d = new Date();
        d.setDate(d.getDate() - 27);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      })(),
      toDate: hoyLocal(),
      activities: 14,
      plannedActivities: 18,
      completedActivities: 14,
      durationMinutes: 763,
      distanceMeters: 128_400,
      adherencePct: 78,
      days: [],
      previousActivities: 12,
      previousCompletedActivities: 11,
      previousDurationMinutes: 690,
      previousDistanceMeters: 141_200,
    },
    // La racha: 23 dias con un record de 34. El mapper saca de aqui el «Record 34 dias»
    // y el porcentaje de la barra, que es 23/34.
    streak: { currentDays: 23, bestDays: 34 },
    // TEMPORADA ACTIVA. `PRIMER_DIA` la deja en `null`, asi que la tarjeta «Temporada»
    // tampoco se podia mirar con `VACIO = false`. Las fechas se calculan sobre hoy —16
    // semanas, empezada hace 8— para que la semana en curso y el porcentaje salgan de la
    // misma cuenta que hara el mapper, y no caduquen.
    activeSeason: (() => {
      const hoy = new Date();
      const inicio = new Date(hoy);
      inicio.setDate(hoy.getDate() - 8 * 7);
      const fin = new Date(inicio);
      fin.setDate(inicio.getDate() + 16 * 7);
      return {
        // EL MISMO ID Y EL MISMO NOMBRE QUE EL RESTO DE LA APLICACION.
        //
        // Aqui habia un id inventado (`bbbbbbbb-...-0001`) y un nombre propio, y ninguno de
        // los dos existia en ningun otro sitio. El almacen de temporadas siembra
        // `sample-1..5`, y de `sample-1` cuelga el plan con sus cuatro macrociclos
        // (`plan-detail.json`). Consecuencia medida: el inicio pedia
        // `GET season/bbbbbbbb-.../plan/active`, el mock creaba un plan maestro VACIO, y el
        // rail de fases de la tarjeta «Temporada» no se pintaba nunca.
        //
        // El nombre tambien se alinea: «Planning anual triatlon 2026» es como llaman a esta
        // temporada otros cinco fixtures y dos pruebas. El unico que se habia inventado uno
        // distinto era este.
        seasonId: 'sample-1',
        name: 'Planning anual triatlón 2026',
        status: 'activa',
        startDate: inicio.toISOString().slice(0, 10),
        endDateExclusive: fin.toISOString().slice(0, 10),
        sportId: null,
        activePlanningId: null,
      };
    })(),
    devices: [
      {
        provider: 'garmin',
        connected: true,
        lastSyncAtUtc: new Date().toISOString(),
      },
      { provider: 'strava', connected: false, lastSyncAtUtc: null },
    ],
    // LA SEMANA, DE VERDAD.
    //
    // `CON_DATOS` heredaba `week: null` de `PRIMER_DIA` por el spread, asi que ni siquiera
    // poniendo `VACIO = false` se podia ver la tarjeta «Esta semana»: la unica forma de
    // mirarla era contra el backend real. Un mock que no sabe pintar su propia pantalla no
    // sirve para diseñarla, que es justo para lo que existe.
    //
    // Los siete dias se calculan desde el lunes de la semana en curso, no se escriben a
    // mano: un fixture con fechas fijas caduca en siete dias y a partir de ahi enseña una
    // semana que no es la que el usuario esta mirando.
    week: (() => {
      // FECHAS LOCALES, no UTC. El mapper hace `new Date(d.date)` —que da medianoche UTC— y
      // luego `getDate()` y `toDateString()` en hora LOCAL. Construir aqui en UTC hacia que
      // en America/Bogota (UTC-5) la tira saliera corrida un dia entero y el punto de «hoy»
      // cayera en la celda de mañana; y en UTC+13, entre las 00:00 y las 13:00 del lunes
      // local, `getUTCDay()` seguia siendo domingo y el mock devolvia la semana ANTERIOR.
      const hoy = new Date();
      const aMedianoche = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const hoy0 = aMedianoche(hoy);
      const lunes = new Date(hoy0);
      // `getDay()` da 0 para domingo; se corrige para que la semana empiece en lunes.
      lunes.setDate(hoy0.getDate() - ((hoy0.getDay() + 6) % 7));

      const minutos = [45, 0, 60, 0, 75, 90, 0];
      // Disciplinas REALES del catalogo (`shared/sports-catalog/fixtures/sports-disciplines
      // .json`), no listas vacias: con `[]` la tira sale sin un solo icono, que es
      // exactamente la mitad del arreglo que este mock existe para poder mirar.
      const DISCIPLINAS = [
        '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c01', // natacion en piscina
        '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c03', // carrera a pie
        '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c04', // trail running
      ];

      const dias = minutos.map((min, i) => {
        const d = new Date(lunes);
        d.setDate(lunes.getDate() + i);
        const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
          d.getDate(),
        ).padStart(2, '0')}`;
        // Comparacion por DIA DE CALENDARIO, no por instante. `d < hoy` fallaba en los dos
        // extremos: el lunes daba 0 de 4 completadas y el domingo 4 de 4, porque `lunes`
        // arrastraba la hora actual.
        const yaPasado = d.getTime() < hoy0.getTime();
        return {
          date: iso,
          activities: min > 0 ? 1 : 0,
          plannedActivities: min > 0 ? 1 : 0,
          completedActivities: min > 0 && yaPasado ? 1 : 0,
          durationMinutes: min,
          distanceMeters: min * 200,
          sportDisciplineIds: min > 0 ? [DISCIPLINAS[i % DISCIPLINAS.length] as string] : [],
        };
      });

      const planificadas = dias.filter((d) => d.plannedActivities > 0).length;
      const completadas = dias.filter((d) => d.completedActivities > 0).length;
      return {
        weekStart: dias[0]?.date ?? null,
        weekEnd: dias[6]?.date ?? null,
        activities: planificadas,
        plannedActivities: planificadas,
        completedActivities: completadas,
        durationMinutes: minutos.reduce((a, b) => a + b, 0),
        distanceMeters: minutos.reduce((a, b) => a + b, 0) * 200,
        // CALCULADO, no clavado. Aqui ponia `66.7` fijo, que no cuadra con ningun dia de la
        // semana: la tarjeta pintaba «2 / 4» y «67% del plan» a la vez. Un numero a mano
        // junto a dos que se calculan siempre acaba contradiciendolos.
        adherencePct:
          planificadas > 0 ? Math.round((completadas / planificadas) * 1000) / 10 : null,
        days: dias,
      };
    })(),
    // Y una sesion de hoy pendiente, para que la fila «Proxima» tenga de donde salir.
    todayActivities: [
      {
        activityId: 'aaaaaaaa-0000-4000-8000-000000000001',
        sessionId: 'aaaaaaaa-0000-4000-8000-000000000001',
        title: 'Técnica de brazada',
        startAtUtc: `${hoyLocal()}T07:00:00Z`,
        durationMinutes: 45,
        status: 'scheduled',
        scheduled: true,
        // LA DISCIPLINA, DE VERDAD. Iba `null`, y el mapper la tapaba con un
        // `|| "swimming"` fijo: la tarjeta enseñaba «Natación en piscina» a quien no había
        // mandado ningún deporte. Este GUID es el de natación en piscina del catálogo real
        // (`shared/sports-catalog/fixtures/sports-disciplines.json`), el mismo que usa la
        // tira de la semana.
        sportDisciplineId: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c01',
        // EL PLAN NO ESTABA, y por eso la caja «Estructura» salía vacía.
        //
        // `HomeActivityPlanDto` declara `category`, `description`, `distanceKm`,
        // `durationMinutes`, `intensity`, `type` y `zones`; el contrato tiene `structure`,
        // `structureLabel` y `structureSublabel` desde hace tiempo, y la vista los pinta.
        // Otra pieza entera construida contra un dato que el mock nunca mandó.
        //
        // Las zonas son las del reparto real de una sesión de técnica: casi todo en Z1–Z2
        // con un pico corto en Z3. NO son las ocho repeticiones que dibuja el Figma
        // (`19681:28240`): el DTO manda reparto POR ZONA, no serie de series, y ocho barras
        // sacadas de cinco zonas serían inventadas.
        plan: {
          type: 'swim_technique',
          category: 'technique',
          description: '8 × 200 m · pirámide',
          intensity: 'Intensidad progresiva y descenso',
          durationMinutes: 45,
          distanceKm: 2,
          zones: [
            { zone: 'Z1', minutes: 12, distanceKm: 0.5 },
            { zone: 'Z2', minutes: 18, distanceKm: 0.85 },
            { zone: 'Z3', minutes: 9, distanceKm: 0.4 },
            { zone: 'Z4', minutes: 4, distanceKm: 0.2 },
            { zone: 'Z5', minutes: 2, distanceKm: 0.05 },
          ],
        },
      },
      {
        // SEGUNDA SESION DEL DIA, y esta si hace falta para poder MIRAR la pieza.
        //
        // «Lo que te queda hoy» enseña las sesiones que la tarjeta principal no enseña —de
        // la segunda en adelante—, asi que con una sola actividad no se ve nunca. Es el
        // mismo agujero que ha aparecido siete veces esta semana: la pieza construida y el
        // mock sin el dato que la enciende.
        activityId: 'aaaaaaaa-0000-4000-8000-000000000002',
        sessionId: 'aaaaaaaa-0000-4000-8000-000000000002',
        title: 'Series de fuerza',
        startAtUtc: `${hoyLocal()}T18:30:00Z`,
        durationMinutes: 50,
        status: 'scheduled',
        scheduled: true,
        // Fuerza en gimnasio, del catalogo real.
        sportDisciplineId: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c05',
        plan: {
          type: 'strength',
          category: 'strength',
          description: '5 × 5 · sentadilla y peso muerto',
          intensity: 'Cargas altas, series cortas',
          durationMinutes: 50,
          distanceKm: null,
          zones: [
            { zone: 'Z1', minutes: 15, distanceKm: null },
            { zone: 'Z2', minutes: 25, distanceKm: null },
            { zone: 'Z4', minutes: 10, distanceKm: null },
          ],
        },
      },
    ],
  };
}

export const homeDashboardHandlers = [
  // SE LLAMA EN CADA PETICION: si se evaluara al definir el handler volveriamos a tener
  // el dia congelado, que es justo el fallo que esto arregla.
  http.get(`${API}/home/dashboard`, () => HttpResponse.json(VACIO ? primerDia() : conDatos())),
];
