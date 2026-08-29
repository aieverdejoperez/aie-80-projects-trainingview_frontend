// MSW handlers — ATLETAS (roster del entrenador).
// Doctrina API-ready: la vista llama funciones tipadas del contrato y MSW resuelve aquí.
// FRONTEND-FIRST: ninguno de estos endpoints existe todavía en el AppApi, así que el
// fixture ES la especificación contra la que el backend tendrá que cuadrar.
//
// La URL base se resuelve con `getApiBaseUrl()` y NUNCA leyendo `process.env` directo:
// en modo proxy MSW no intercepta si la base no coincide (ver CLAUDE.md §3).

import { getApiBaseUrl } from '@/lib/api/base-url';
import sportsFx from '@/shared/sports-catalog/fixtures/sports.json';
// `msw` y el fixture de solicitudes desaparecieron de los imports cuando alguien comentó
// el bloque de handlers: sin consumidores, el `noUnusedImports` de Biome los borró. Al
// devolver los handlers hay que devolverlos también.
import { http, HttpResponse } from 'msw';
import groupsFx from './fixtures/athlete-groups.json';
import requestsFx from './fixtures/athlete-requests.json';
import athletesFx from './fixtures/athletes.json';

const API = getApiBaseUrl();

/** Descripción y unidad de volumen por grupo. Lo que no está aquí cae a kilómetros. */
const GROUP_DETAILS: Record<string, { description: string; volumeUnit: string }> = {
  'grp-triatlon-elite': {
    description: 'Grupo cerrado de triatlón de larga distancia. Bloques de 4 semanas.',
    volumeUnit: 'km',
  },
  'grp-natacion-master': {
    description: 'Sesiones de técnica y fondo en piscina de 50 m.',
    volumeUnit: 'm',
  },
  'grp-running-madrid': {
    description: 'Salidas de grupo martes y jueves, tirada larga el domingo.',
    volumeUnit: 'km',
  },
  'grp-ciclismo-btt': {
    description: 'Rutas de montaña los fines de semana.',
    volumeUnit: 'km',
  },
  'grp-trail-pirineos': {
    description: 'Desnivel y técnica de bajada.',
    volumeUnit: 'km',
  },
  'grp-fuerza': {
    description: 'Fuerza aplicada al deporte de resistencia.',
    volumeUnit: 'min',
  },
};

/**
 * Atleta del roster → cliente de la CARTERA (`business/clients`). Es lo que hace que
 * "Facturas" en la ficha lleve a LAS FACTURAS DE ESA PERSONA y no al listado entero.
 *
 * Existe sólo en el mock y por el mismo motivo que `PARTICIPANT_ALIAS` en mensajería:
 * las dos fixtures son independientes y tienen que serlo (una feature no importa de
 * otra, guard B1). En el backend real esta traducción no es una tabla aparte — el
 * servidor sabe qué cliente hay detrás de un atleta y lo devuelve en `clientId`.
 *
 * `ath-elena-cano` se queda FUERA a propósito: un atleta sin cliente de facturación es
 * un caso real (alguien a quien entrenas gratis o en pruebas) y la ficha tiene que
 * saber no ofrecer un enlace que llevaría a una lista vacía.
 */
const ATHLETE_CLIENT_ALIAS: Record<string, string> = {
  'ath-ana-serrano': 'cli_001',
  'ath-javier-martinez': 'cli_010',
  'ath-lucia-gomez': 'cli_016',
  'ath-marc-vidal': 'cli_003',
  'ath-sara-ruiz': 'cli_002',
  'ath-diego-torres': 'cli_005',
  'ath-pablo-ruiz': 'cli_007',
};

/**
 * Ajustes de grupo guardados con `PATCH athletes/groups/{id}` durante esta sesión.
 *
 * En memoria y se pierden al recargar, como corresponde a un mock; lo que NO se pierde
 * dentro de la sesión es el cambio, que es justo lo que hay que poder comprobar: si el
 * PATCH devolviera el fixture sin tocar, la pantalla enseñaría el nombre nuevo un
 * instante y volvería al viejo al refrescar, y el ajuste parecería funcionar sin hacerlo.
 */
const groupOverrides: Record<
  string,
  { name?: string; description?: string | null; visibility?: string }
> = {};

/**
 * Grupos creados en esta sesion.
 *
 * En memoria a proposito: esto es un mock, no una base de datos. Lo que importa es que
 * «Crear grupo» tenga un camino completo —se crea, vuelve el grupo, aparece arriba de la
 * lista— y que la forma de la respuesta sea la del contrato. Al recargar desaparece, y eso
 * es honesto: el backend todavia no guarda grupos (peticion abierta en el plan).
 */
const gruposCreados: Array<Record<string, unknown>> = [];

const NOMBRES = [
  'Laura Pons',
  'Ana Ribas',
  'Martí Verdejo',
  'Sergi Costa',
  'Marc Ferrer',
  'Nuria Vidal',
  'Pau Ginés',
  'Elena Roca',
  'Iván Ferrer',
  'Gemma Lluch',
  'Hugo Sanz',
  'Berta Nadal',
];

/**
 * Reparte un volumen semanal en siete días con dos de descanso. No es aleatorio: la
 * semilla es el índice del miembro, así que la misma persona enseña siempre la misma
 * semana y la pantalla no cambia de forma al recargar.
 */
function spreadWeek(total: number, seed: number): number[] {
  const pesos = [0.14, 0.18, 0, 0.16, 0.12, 0.09, 0.31];
  const rot = seed % 7;
  return Array.from({ length: 7 }, (_, d) => Math.round(total * (pesos[(d + rot) % 7] ?? 0)));
}

/**
 * Miembros derivados del propio grupo (recuento e iniciales), no una lista suelta: así
 * la ficha nunca dice 42 miembros y enseña 5 con otros nombres que la tarjeta de al lado.
 *
 * Los primeros miembros son ATLETAS REALES de tu roster —los que comparten deporte con el
 * grupo— y llevan su `athleteId`, sus cifras y su próxima sesión. Es lo que de verdad
 * pasa: tu grupo de running lo forman tus atletas de running más gente de fuera. Sin
 * esto, la ficha desplegada de un miembro tendría que inventarse una carga que luego
 * contradice a la que el mismo nombre enseña en el roster.
 */
function buildMembers(group: (typeof groupsFx)['groups'][number]) {
  const propios = athletesFx.athletes.filter((a) => a.sport === group.sport);
  const total = Math.min(group.memberCount, propios.length + NOMBRES.length);

  return Array.from({ length: total }, (_, i) => {
    const planned = 12;
    const propio = propios[i];
    const role = i === 0 ? 'owner' : i === 1 ? 'coach' : 'member';
    const weeklyVolume = Math.round(420 - i * 26 + (i % 3) * 14);

    if (propio) {
      return {
        id: `${group.id}-m${i}`,
        athleteId: propio.id,
        name: propio.name,
        avatarUrl: null,
        role,
        sport: propio.sport,
        completedSessions: propio.completedSessions,
        plannedSessions: propio.plannedSessions,
        weeklyVolume,
        weeklyLoad: propio.weeklyLoad,
        plannedLoad: propio.plannedLoad,
        nextSessionAtUtc: propio.nextSessionAtUtc,
        last7dVolume: spreadWeek(weeklyVolume, i),
        joinedAtUtc: agoIso(60 * 24 * (30 + i * 9)),
        lastActivityAtUtc: agoIso(60 * (3 + i * 5)),
      };
    }

    const completed = Math.max(4, planned - (((i - propios.length) * 3) % 7));
    return {
      id: `${group.id}-m${i}`,
      athleteId: null,
      name: NOMBRES[i - propios.length] ?? NOMBRES[0],
      avatarUrl: null,
      role,
      sport: group.sport,
      completedSessions: completed,
      plannedSessions: planned,
      weeklyVolume,
      // La carga se deriva del cumplimiento para que no se contradigan: quien completa
      // más sesiones acumula más carga, no una cifra suelta pegada al lado.
      weeklyLoad: Math.round((completed / planned) * 420),
      plannedLoad: 420,
      nextSessionAtUtc: i % 5 === 4 ? null : agoIso(-60 * (14 + i * 7)),
      last7dVolume: spreadWeek(weeklyVolume, i),
      joinedAtUtc: agoIso(60 * 24 * (30 + i * 9)),
      lastActivityAtUtc: i % 7 === 6 ? null : agoIso(60 * (3 + i * 5)),
    };
  });
}

/**
 * Fechas del fixture RELATIVAS a ahora.
 *
 * Las guardábamos fijas ("2026-04-18T06:10:00Z") y envejecían: un grupo que debía decir
 * "activa hace 2 h" acabó diciendo "hace 16 sem" en cuanto pasó el mes. El fixture
 * guarda un desplazamiento en minutos y aquí se convierte a ISO en cada petición, así
 * que el mock se ve igual de fresco hoy que dentro de un año.
 */
function agoIso(minutesAgo: number): string {
  return new Date(Date.now() - minutesAgo * 60_000).toISOString();
}

/** Quita `minutesAgo` del objeto y lo sustituye por el campo de fecha que toque. */
function withDate<T extends { minutesAgo: number }>(item: T, field: string) {
  const { minutesAgo, ...rest } = item;
  return { ...rest, [field]: agoIso(minutesAgo) };
}

/** El fixture guarda el detalle aparte para no repetir los campos comunes. */
type DetailExtras = (typeof athletesFx)['details'][keyof (typeof athletesFx)['details']];

/**
 * Detalle por defecto para los atletas que el fixture no desarrolla. Se DERIVA del
 * resumen en lugar de inventar cifras sueltas: así el panel nunca contradice a la
 * tarjeta que tienes al lado, que es el fallo más caro de un maestro-detalle.
 */
/**
 * Temporada derivada del propio atleta. Quien está `paused` no tiene temporada activa:
 * es justo el caso que la pantalla tiene que saber enseñar.
 */
function seasonFor(summary: (typeof athletesFx)['athletes'][number]) {
  if (summary.status === 'paused') return null;
  const fases = ['Base', 'Construcción', 'Específico', 'Pico'];
  const semana = 4 + (summary.name.length % 12);
  return {
    id: `${summary.id}-season`,
    name: 'Temporada 2026',
    phase: fases[semana % 4],
    weekIndex: semana,
    weekCount: 16,
    targetEventName: summary.sikuGrade ? 'Travesía de Menorca' : null,
    targetEventDateUtc: summary.sikuGrade ? '2026-09-12T08:00:00Z' : null,
  };
}

/**
 * LA PRÓXIMA SESIÓN, PROYECTADA A LA SEMANA EN CURSO.
 *
 * El fixture guardaba fechas absolutas ("2026-04-18T06:10:00Z") y la columna "Próxima"
 * llevaba meses anunciando como próxima una sesión de hace cuatro meses: la pantalla decía
 * "Vie 17:00 · 24 abr" en agosto. Es el peor de los datos muertos porque es EL dato que
 * sostiene la pregunta de la pantalla ("¿a quién atiendo hoy?"), y además apagaba la
 * alarma que lo habría delatado: `athlete-attention.ts` sólo levanta "sin sesiones
 * programadas" cuando el campo es `null`, nunca cuando está caducado.
 *
 * Se conserva del fixture lo que es una DECISIÓN (qué día de la semana y a qué hora
 * entrena esa persona) y se recalcula lo que es el paso del tiempo. Si ese momento ya pasó
 * esta semana, la próxima es la de la semana que viene.
 */
function nextSessionIso(iso: string | null): string | null {
  if (!iso) return null;
  const src = new Date(iso);
  if (Number.isNaN(src.getTime())) return iso;
  const now = new Date();
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const target = new Date(monday);
  target.setUTCDate(monday.getUTCDate() + ((src.getUTCDay() + 6) % 7));
  target.setUTCHours(src.getUTCHours(), src.getUTCMinutes(), 0, 0);
  if (target.getTime() < Date.now()) target.setUTCDate(target.getUTCDate() + 7);
  return target.toISOString();
}

/**
 * El RESUMEN tal y como lo sirve el servidor: el fixture con las fechas puestas al día y
 * la temporada resuelta. Una sola función para la lista y para el detalle — si cada
 * endpoint compusiera el suyo, la fila y su propia ficha desplegada acabarían diciendo dos
 * próximas sesiones distintas de la misma persona.
 */
function summaryOf(summary: (typeof athletesFx)['athletes'][number]) {
  return {
    ...summary,
    nextSessionAtUtc: nextSessionIso(summary.nextSessionAtUtc),
    season: seasonFor(summary),
  };
}

function fallbackDetail(summary: (typeof athletesFx)['athletes'][number]): DetailExtras {
  const media = Math.round(summary.weeklyLoad / 7);
  return {
    monthlySessions: summary.completedSessions,
    streakDays: summary.status === 'active' ? 8 : 0,
    revenueTotalCents: summary.planPriceCents * 12,
    planFocus: 'Plan general',
    customerSinceUtc: '2025-06-01T00:00:00Z',
    payments: [
      {
        id: `${summary.id}-pay-1`,
        dateUtc: '2026-04-22T00:00:00Z',
        amountCents: summary.planPriceCents,
        status: summary.paymentOverdue ? 'pending' : 'paid',
      },
      {
        id: `${summary.id}-pay-2`,
        dateUtc: '2026-03-22T00:00:00Z',
        amountCents: summary.planPriceCents,
        status: 'paid',
      },
    ],
    upcomingSessions: summary.nextSessionAtUtc
      ? [
          {
            id: `${summary.id}-up-1`,
            // La MISMA fecha que la columna "Próxima" de la fila, no la del fixture: son
            // la misma sesión y no pueden salir en dos días distintos.
            startsAtUtc: nextSessionIso(summary.nextSessionAtUtc) as string,
            title: 'Sesión programada',
            durationMin: 60,
          },
        ]
      : [],
    // Reparto plano alrededor de la media, con el domingo a 0: suficiente para dar
    // forma al gráfico sin afirmar un dato diario que no tenemos.
    last7dLoad: [media, media, 0, media, media, media, 0],
  } as DetailExtras;
}

/**
 * Detalle de un grupo con los ajustes de la sesión ya aplicados. Una sola función para
 * el GET y para la respuesta del PATCH: si cada uno compusiera el suyo, guardar
 * devolvería una forma y recargar otra.
 */
function groupDetail(groupId: string) {
  const group = groupsFx.groups.find((g) => g.id === groupId);
  if (!group) return null;
  const meta = (GROUP_DETAILS as Record<string, { description: string; volumeUnit: string }>)[
    group.id
  ] ?? { description: null as unknown as string, volumeUnit: 'km' };
  const override = groupOverrides[group.id] ?? {};
  return {
    ...withDate(group, 'lastActivityAtUtc'),
    ...(override.name ? { name: override.name } : {}),
    ...(override.visibility ? { visibility: override.visibility } : {}),
    description:
      override.description !== undefined ? override.description : (meta.description ?? null),
    volumeUnit: meta.volumeUnit,
    weeklyActivityCount: Math.round(group.memberCount / 3),
    members: buildMembers(group),
  };
}

export const athletesHandlers = [
  // ─────────────────────────────────────────────────────────────────────────────
  // ESTOS SIETE HANDLERS ESTUVIERON COMENTADOS EN BLOQUE, Y ES LA SEGUNDA VEZ.
  //
  // El array se exportaba con un `/*` justo detrás del corchete: compilaba, el barril los
  // registraba, y `athletesHandlers` era una lista VACÍA. Resultado en pantalla: cada
  // petición de `/es/athletes` y `/es/athletes/groups` se escapaba al backend real
  // (`localhost:5174` en local, que no existe) y las cuatro pestañas caían en
  // «No se pudo cargar». Es el fallo fantasma que describe `CLAUDE.md` §3.
  //
  // No lo caza nada: no hay error de tipos, no hay test que importe este array, y un
  // `grep` de `http.get` los ENCUENTRA —porque las líneas comentadas casan igual—, así
  // que hasta el instrumento con el que se comprueba dice que están.
  //
  // Y no había ninguna nota diciendo por qué se comentaron. Si vuelve a hacer falta
  // apagarlos, se apagan uno a uno con su motivo escrito al lado.
  // ─────────────────────────────────────────────────────────────────────────────

  // GET athletes → { athletes, stats }
  http.get(`${API}/athletes`, () =>
    HttpResponse.json({
      athletes: athletesFx.athletes.map(summaryOf),
      stats: athletesFx.stats,
    }),
  ),

  // GET athletes/groups → { groups, totalMembers }
  http.get(`${API}/athletes/groups`, () =>
    HttpResponse.json({
      // Los creados cuentan en el total: si no, creas un grupo, aparece en la lista y el
      // contador de arriba sigue diciendo lo de antes.
      totalMembers: groupsFx.totalMembers + gruposCreados.length,
      // Y van DELANTE: lo que acabas de crear tiene que verse sin buscarlo.
      groups: [...gruposCreados, ...groupsFx.groups.map((g) => withDate(g, 'lastActivityAtUtc'))],
    }),
  ),

  // POST athletes/groups → 201 con el grupo creado (ver el contrato).
  http.post(`${API}/athletes/groups`, async ({ request }) => {
    const body = (await request.json().catch(() => ({}))) as {
      name?: string;
      sport?: string;
      description?: string | null;
      visibility?: string;
    };

    const nombre = (body.name ?? '').trim();
    if (!nombre || !body.sport || !body.visibility) {
      return HttpResponse.json({ code: 'invalid_body' }, { status: 400 });
    }

    // 409 por nombre repetido, la misma regla que el PATCH: dos grupos tuyos con el mismo
    // nombre son indistinguibles en el selector de la invitacion, que es donde se acaba
    // mandando gente al que no era. Se compara contra los del fixture Y contra los creados.
    const yaExiste = [...gruposCreados, ...groupsFx.groups].some(
      (g) => String((g as { name: string }).name).toLowerCase() === nombre.toLowerCase(),
    );
    if (yaExiste) return HttpResponse.json({ code: 'name_taken' }, { status: 409 });

    const creado = {
      id: `grp-${nombre
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 24)}-${gruposCreados.length + 1}`,
      name: nombre,
      sport: body.sport,
      // EL NOMBRE SALE DEL MISMO CATALOGO QUE SIRVE `GET sports-catalog/sports`, no del
      // code. Repitiendo el code, la tarjeta recien creada salia con un chip que ponia
      // «swimming» al lado de otras que ponen «Triatlón» — y el contrato dice, con estas
      // palabras, que el code NO se enseña. Si el code no esta en el catalogo se cae al
      // code en vez de inventar una traduccion, y se ve que falta.
      sportLabel:
        (sportsFx as Array<{ code: string; name: string }>).find((sp) => sp.code === body.sport)
          ?.name ?? body.sport,
      visibility: body.visibility,
      // Quien lo crea es su propietario: es lo que decide si puede abrir «Ajustes».
      membership: 'owner',
      // UNO, no cero: el grupo nace contigo dentro. Un grupo recien creado con «0
      // miembros» al lado de tu nombre como propietario se contradice a si mismo.
      memberCount: 1,
      lastActivityAtUtc: new Date().toISOString(),
      previewInitials: [] as string[],
    };
    gruposCreados.unshift(creado);
    return HttpResponse.json(creado, { status: 201 });
  }),

  // GET athletes/requests → { incoming, sent }
  http.get(`${API}/athletes/requests`, () =>
    HttpResponse.json({
      incoming: requestsFx.incoming.map((r) => withDate(r, 'createdAtUtc')),
      sent: requestsFx.sent.map((r) => withDate(r, 'createdAtUtc')),
    }),
  ),

  // GET athletes/groups/{id} → detalle con miembros. Va ANTES de `athletes/:athleteId`
  // por el mismo motivo que las otras rutas fijas: el comodín se lo comería.
  http.get(`${API}/athletes/groups/:groupId`, ({ params }) => {
    const detail = groupDetail(String(params.groupId));
    if (!detail) return new HttpResponse(null, { status: 404 });
    return HttpResponse.json(detail);
  }),

  // PATCH athletes/groups/{id} → el grupo YA ACTUALIZADO, entero (ver el contrato).
  http.patch(`${API}/athletes/groups/:groupId`, async ({ params, request }) => {
    const groupId = String(params.groupId);
    const group = groupsFx.groups.find((g) => g.id === groupId);
    if (!group) return new HttpResponse(null, { status: 404 });

    const patch = (await request.json()) as {
      name?: string;
      description?: string | null;
      visibility?: string;
    };

    // 403 antes que nada: sólo el propietario ajusta el grupo. Un miembro que abre
    // "Ajustes" no puede renombrarle el club a los demás.
    if (group.membership !== 'owner') {
      return HttpResponse.json({ code: 'not_owner' }, { status: 403 });
    }

    // 409 por nombre repetido: dos grupos tuyos con el mismo nombre son indistinguibles
    // en el selector de la invitación, que es donde se acaba mandando gente al que no era.
    const nombre = patch.name?.trim();
    if (nombre && groupsFx.groups.some((g) => g.id !== groupId && g.name === nombre)) {
      return HttpResponse.json({ code: 'name_taken' }, { status: 409 });
    }

    const previo = groupOverrides[groupId] ?? {};
    groupOverrides[groupId] = {
      ...previo,
      ...(nombre ? { name: nombre } : {}),
      ...(patch.description !== undefined
        ? { description: patch.description?.trim() || null }
        : {}),
      ...(patch.visibility ? { visibility: patch.visibility } : {}),
    };

    return HttpResponse.json(groupDetail(groupId));
  }),

  // POST athletes/requests/{id}/decision → solicitud resuelta
  http.post(`${API}/athletes/requests/:requestId/decision`, async ({ params, request }) => {
    const body = (await request.json()) as { decision?: 'accept' | 'reject' };
    const all = [...requestsFx.incoming, ...requestsFx.sent];
    const found = all.find((r) => r.id === params.requestId);
    if (!found) return new HttpResponse(null, { status: 404 });
    return HttpResponse.json({
      ...withDate(found, 'createdAtUtc'),
      status: body.decision === 'accept' ? 'accepted' : 'rejected',
    });
  }),

  // GET athletes/{id} → detalle. Va DESPUÉS de las rutas fijas: `:athleteId` capturaría
  // igualmente `groups` y `requests` y se comería sus handlers.
  http.get(`${API}/athletes/:athleteId`, ({ params }) => {
    const summary = athletesFx.athletes.find((a) => a.id === params.athleteId);
    if (!summary) return new HttpResponse(null, { status: 404 });
    const extras =
      (athletesFx.details as Record<string, DetailExtras>)[summary.id] ?? fallbackDetail(summary);
    return HttpResponse.json({
      ...summaryOf(summary),
      ...extras,
      clientId: ATHLETE_CLIENT_ALIAS[summary.id] ?? null,
    });
  }),
];
