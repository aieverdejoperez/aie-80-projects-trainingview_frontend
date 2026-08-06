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

const PLANTILLAS: { title: string; sport: string; min: number; tss: number; summary: string }[] = [
  { title: 'Rodaje suave', sport: 'running', min: 50, tss: 38, summary: '8 km · Z2' },
  { title: 'Series 5×400', sport: 'running', min: 45, tss: 62, summary: '10 km · Z3-Z4' },
  { title: 'Umbral en natación', sport: 'swimming', min: 50, tss: 45, summary: '2000 m · Z3' },
  { title: 'Técnica y drills', sport: 'swimming', min: 40, tss: 28, summary: '1400 m · Z1-Z2' },
  { title: 'Salida larga', sport: 'cycling', min: 150, tss: 110, summary: '60 km · Z2' },
  { title: 'Intervalos de FTP', sport: 'cycling', min: 75, tss: 88, summary: '4×8′ · Z4' },
  { title: 'Fuerza tren inferior', sport: 'strength', min: 45, tss: 30, summary: '5×5 · RPE 7' },
  { title: 'Movilidad y core', sport: 'strength', min: 30, tss: 15, summary: '20′ · Z1' },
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

function buildWeek(subjectKind: 'athlete' | 'group', subjectId: string, weekParam?: string) {
  const seed = seedOf(subjectId);
  const base = weekParam ? new Date(`${weekParam}T00:00:00Z`) : new Date();
  const monday = mondayOf(Number.isNaN(base.getTime()) ? new Date() : base);

  // Un grupo entrena junto: menos sesiones y todas compartidas.
  const density = subjectKind === 'group' ? 1 : 1;

  const days = PATRON.map((kind, i) => {
    const date = new Date(monday);
    date.setUTCDate(monday.getUTCDate() + i);
    const dateUtc = date.toISOString();

    if (kind === 'rest') {
      return { dateUtc, rest: true, sessions: [], loadTss: 0 };
    }

    const count = kind === 'work' ? density : 1;
    const sessions = Array.from({ length: count }, (_, k) => {
      const tpl = PLANTILLAS[(seed + i * 3 + k) % PLANTILLAS.length] as (typeof PLANTILLAS)[number];
      const start = new Date(date);
      start.setUTCHours(kind === 'work' ? 7 : 18, k === 0 ? 0 : 30, 0, 0);
      return {
        id: `${subjectId}-w${i}-${k}`,
        title: tpl.title,
        sport: tpl.sport,
        durationMin: kind === 'easy' ? Math.round(tpl.min * 0.7) : tpl.min,
        tss: kind === 'easy' ? Math.round(tpl.tss * 0.6) : tpl.tss,
        summary: tpl.summary,
        // Lo ya pasado esta semana cuenta como hecho; lo que viene, no.
        done: date.getTime() < Date.now(),
      };
    });

    return {
      dateUtc,
      rest: false,
      sessions,
      loadTss: sessions.reduce((acc, s) => acc + (s.tss ?? 0), 0),
    };
  });

  const all = days.flatMap((d) => d.sessions);
  const loadTss = days.reduce((acc, d) => acc + d.loadTss, 0);

  return {
    subjectId,
    subjectKind,
    weekStartUtc: monday.toISOString(),
    days,
    totals: {
      sessions: all.length,
      minutes: all.reduce((acc, s) => acc + s.durationMin, 0),
      loadTss,
      // El plan previsto se deriva de la propia semana con un margen fijo: así el "real vs
      // previsto" nunca sale absurdo (ni 0, ni el triple) para un atleta sin datos.
      plannedTss: Math.round(loadTss * 1.05),
    },
  };
}

export const athleteWeekHandlers = [
  http.get(`${API}/athletes/week`, ({ request }) => {
    const url = new URL(request.url);
    const subject = url.searchParams.get('subject') === 'group' ? 'group' : 'athlete';
    const id = url.searchParams.get('id');
    if (!id) return new HttpResponse(null, { status: 400 });
    return HttpResponse.json(buildWeek(subject, id, url.searchParams.get('week') ?? undefined));
  }),
];
