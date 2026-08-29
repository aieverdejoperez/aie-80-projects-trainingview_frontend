// MSW handlers — SEMANA de un atleta o grupo (GET athletes/week).
//
// Archivo aparte de `athletes.handlers.ts` a propósito: ese lo están tocando en paralelo y
// un handler nuevo aquí no genera conflicto.
//
// La semana se GENERA a partir del id del sujeto en vez de guardarse en un fixture fijo:
// así cualquier atleta tiene semana (no sólo los cuatro que estuvieran escritos a mano) y
// la semana en curso siempre cae en fechas de esta semana, sin envejecer. Es determinista
// —el mismo id da siempre la misma semana— para que la pantalla no cambie al recargar.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import groupsFx from './fixtures/athlete-groups.json';
import athletesFx from './fixtures/athletes.json';

const API = getApiBaseUrl();

/** Lunes de la semana que contiene `date`, a medianoche UTC. */
function mondayOf(date: Date): Date {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dow = (d.getUTCDay() + 6) % 7; // 0 = lunes
  d.setUTCDate(d.getUTCDate() - dow);
  return d;
}

/** Hash estable de una cadena: la misma semilla da siempre la misma semana. */
function seedOf(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i++) h = (h * 31 + value.charCodeAt(i)) | 0;
  return Math.abs(h);
}

const PLANTILLAS: {
  title: string;
  sport: string;
  min: number;
  load: number;
  summary: string;
}[] = [
  {
    title: 'Rodaje suave',
    sport: 'running',
    min: 50,
    load: 38,
    summary: '8 km · Z2',
  },
  {
    title: 'Series 5×400',
    sport: 'running',
    min: 45,
    load: 62,
    summary: '10 km · Z3-Z4',
  },
  {
    title: 'Umbral en natación',
    sport: 'swimming',
    min: 50,
    load: 45,
    summary: '2000 m · Z3',
  },
  {
    title: 'Técnica y drills',
    sport: 'swimming',
    min: 40,
    load: 28,
    summary: '1400 m · Z1-Z2',
  },
  {
    title: 'Salida larga',
    sport: 'cycling',
    min: 150,
    load: 110,
    summary: '60 km · Z2',
  },
  {
    title: 'Intervalos de FTP',
    sport: 'cycling',
    min: 75,
    load: 88,
    summary: '4×8′ · Z4',
  },
  {
    title: 'Fuerza tren inferior',
    sport: 'strength',
    min: 45,
    load: 30,
    summary: '5×5 · RPE 7',
  },
  {
    title: 'Movilidad y core',
    sport: 'strength',
    min: 30,
    load: 15,
    summary: '20′ · Z1',
  },
  {
    title: 'Subidas en sendero',
    sport: 'trail',
    min: 90,
    load: 78,
    summary: '14 km · D+650',
  },
  {
    title: 'Tirada en montaña',
    sport: 'trail',
    min: 120,
    load: 95,
    summary: '20 km · Z2',
  },
];

/**
 * Reparto semanal por defecto: cuatro días con sesión, dos suaves y uno de descanso. No es
 * aleatorio por día — es una plantilla de entrenador — y se rota según la semilla para que
 * dos atletas no tengan exactamente la misma semana.
 */
const PATRON: ('work' | 'easy' | 'rest')[] = [
  'work',
  'easy',
  'work',
  'rest',
  'work',
  'easy',
  'work',
];

/**
 * EL DEPORTE DEL SUJETO, no el de la plantilla que tocara.
 *
 * Antes las sesiones salían rotando las ocho plantillas por la semilla, así que a una
 * nadadora le aparecía una semana de ciclismo y fuerza mientras su propia fila la pintaba
 * con la baldosa de natación. El mismo hecho —de qué entrena esta persona— contado dos
 * veces y de dos formas distintas en la misma pantalla.
 *
 * `null` cuando no se sabe (un id que no está en ningún fixture): entonces sí se rotan las
 * plantillas, que es lo único honesto sin saber de quién hablamos.
 */
function sportOfSubject(
  subjectKind: 'athlete' | 'group' | 'member',
  subjectId: string,
  groupId?: string,
): string | null {
  if (subjectKind === 'athlete') {
    return athletesFx.athletes.find((a) => a.id === subjectId)?.sport ?? null;
  }
  // Un miembro externo entrena lo que entrena su grupo: es todo lo que el grupo sabe de él.
  // Su id lleva el grupo dentro (`<groupId>-m<i>`), así que sirve de respaldo si la
  // petición no manda `groupId`.
  const gid = subjectKind === 'group' ? subjectId : (groupId ?? subjectId.replace(/-m\d+$/, ''));
  return groupsFx.groups.find((g) => g.id === gid)?.sport ?? null;
}

function buildWeek(
  subjectKind: 'athlete' | 'group' | 'member',
  subjectId: string,
  weekParam?: string,
  groupId?: string,
) {
  const seed = seedOf(subjectId);
  const base = weekParam ? new Date(`${weekParam}T00:00:00Z`) : new Date();
  const monday = mondayOf(Number.isNaN(base.getTime()) ? new Date() : base);

  const sport = sportOfSubject(subjectKind, subjectId, groupId);
  const delDeporte = sport ? PLANTILLAS.filter((p) => p.sport === sport) : [];
  const catalogo = delDeporte.length > 0 ? delDeporte : PLANTILLAS;

  // Un grupo entrena junto: menos sesiones y todas compartidas.
  const density = subjectKind === 'group' ? 1 : 1;

  const days = PATRON.map((kind, i) => {
    const date = new Date(monday);
    date.setUTCDate(monday.getUTCDate() + i);
    const dateUtc = date.toISOString();

    if (kind === 'rest') {
      return { dateUtc, rest: true, sessions: [], totalLoad: 0 };
    }

    const count = kind === 'work' ? density : 1;
    const sessions = Array.from({ length: count }, (_, k) => {
      const tpl = catalogo[(seed + i * 3 + k) % catalogo.length] as (typeof PLANTILLAS)[number];
      const start = new Date(date);
      start.setUTCHours(kind === 'work' ? 7 : 18, k === 0 ? 0 : 30, 0, 0);
      return {
        id: `${subjectId}-w${i}-${k}`,
        title: tpl.title,
        sport: tpl.sport,
        durationMin: kind === 'easy' ? Math.round(tpl.min * 0.7) : tpl.min,
        load: kind === 'easy' ? Math.round(tpl.load * 0.6) : tpl.load,
        summary: tpl.summary,
        // Lo ya pasado esta semana cuenta como hecho; lo que viene, no.
        done: date.getTime() < Date.now(),
      };
    });

    return {
      dateUtc,
      rest: false,
      sessions,
      totalLoad: sessions.reduce((acc, s) => acc + (s.load ?? 0), 0),
    };
  });

  const all = days.flatMap((d) => d.sessions);
  const totalLoad = days.reduce((acc, d) => acc + d.totalLoad, 0);

  return {
    subjectId,
    subjectKind,
    weekStartUtc: monday.toISOString(),
    days,
    totals: {
      sessions: all.length,
      minutes: all.reduce((acc, s) => acc + s.durationMin, 0),
      totalLoad,
      // El plan previsto se derivaba con un margen FIJO (`totalLoad * 1.05`), y eso hacía que
      // el pie de la semana dijera "95 % del plan" para todos los atletas y todas las
      // semanas: un indicador que no podía tomar otro valor, o sea una constante disfrazada
      // de medida. Ahora el margen sale de la semilla del sujeto (entre −12 % y +11 %), que
      // sigue siendo determinista pero DISCRIMINA: cada persona cumple lo suyo.
      plannedTss: Math.round(totalLoad * (0.88 + (seed % 24) / 100)),
    },
  };
}

/** El `subject` de la query, o `athlete` si viene cualquier otra cosa. */
function subjectKindOf(raw: string | null): 'athlete' | 'group' | 'member' {
  if (raw === 'group') return 'group';
  if (raw === 'member') return 'member';
  return 'athlete';
}

export const athleteWeekHandlers = [
  http.get(`${API}/athletes/week`, ({ request }) => {
    const url = new URL(request.url);
    const subject = subjectKindOf(url.searchParams.get('subject'));
    const id = url.searchParams.get('id');
    if (!id) return new HttpResponse(null, { status: 400 });
    // La semana de un miembro se autoriza por el grupo compartido: sin `groupId` el
    // servidor real no puede comprobar el vínculo, y el mock ES la spec.
    const groupId = url.searchParams.get('groupId');
    if (subject === 'member' && !groupId) return new HttpResponse(null, { status: 403 });
    return HttpResponse.json(
      buildWeek(subject, id, url.searchParams.get('week') ?? undefined, groupId ?? undefined),
    );
  }),
];
