// Ilustración de cada caso de éxito.
//
// POR QUÉ NO SON FOTOS
//
// Un caso de éxito con una foto de personas se lee como un cliente real fotografiado.
// Estos tres no lo son, así que una foto —de archivo, generada o cualquier otra— estaría
// afirmando algo que no es cierto, y el lector no tiene forma de detectarlo. Lo mismo
// vale para un logotipo: inventar la marca de un club o de una federación es fabricar
// una entidad.
//
// Lo que sí se puede ilustrar con honestidad es EL RESULTADO, que es lo que el caso
// cuenta. Cada composición dibuja su propia métrica con el mismo lenguaje visual que la
// app: tokens de tema, tipografía de display para las cifras, y las primitivas de mockup
// que ya usa /features. Nada aquí finge ser una captura de pantalla ni una fotografía.
//
// Se indexa por `slug`, no por deporte: el catálogo deportivo no se replica en código
// (ADR 2026-07-006) y además la ilustración es del caso concreto, no de la disciplina.

import { MockupChromeBar, MockupStage, MockupWindow } from './mockups/primitives';

// ─────────────────────────────────────────────────────────────────────────────
// Piezas compartidas
// ─────────────────────────────────────────────────────────────────────────────

function Rotulo({ children }: { children: React.ReactNode }) {
  return (
    <span className="font-mono text-[9px] font-semibold uppercase tracking-widest text-[var(--color-text-muted)]">
      {children}
    </span>
  );
}

/** Barra horizontal proporcional. `pct` es 0-100 y manda el ancho. */
function Barra({
  pct,
  tono,
  etiqueta,
  valor,
}: {
  pct: number;
  tono: 'lima' | 'neutro';
  etiqueta: string;
  valor: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-2">
        <span className="truncate text-[10px] font-medium text-[var(--color-text-muted)]">
          {etiqueta}
        </span>
        <span className="shrink-0 font-mono text-[10px] font-bold text-[color:var(--color-text-strong)]">
          {valor}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)]">
        <div
          className={`h-full rounded-full ${
            tono === 'lima' ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 1 · Club Náutico Levante — 70% menos tiempo de gestión
// El antes eran cuatro herramientas sueltas; el ahora es una.
// ─────────────────────────────────────────────────────────────────────────────

const ANTES = ['Excel', 'WhatsApp', 'Calendar', 'Email'];

function VisualGestion() {
  return (
    <MockupWindow>
      <MockupChromeBar title="Tiempo de gestión semanal" showDots={false} />
      <div className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-col gap-2.5">
          <Rotulo>Antes · 4 herramientas</Rotulo>
          <Barra pct={100} tono="neutro" etiqueta="Cuerpo técnico" valor="11 h" />
          <div className="flex flex-wrap gap-1">
            {ANTES.map((h) => (
              <span
                key={h}
                className="rounded-[var(--radius-sm)] border border-[var(--color-border)] px-1.5 py-0.5 text-[9px] font-medium text-[var(--color-text-muted)]"
              >
                {h}
              </span>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2.5 border-t border-[var(--color-border)] pt-4">
          <Rotulo>Ahora · 1 plataforma</Rotulo>
          <Barra pct={30} tono="lima" etiqueta="Cuerpo técnico" valor="3 h" />
          <span className="text-[10px] leading-snug text-[var(--color-text-muted)]">
            Calendario compartido, planes revisados por el coach y comunicación en el mismo sitio.
          </span>
        </div>
      </div>
    </MockupWindow>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2 · Carlos M. Coaching — 13 h/semana de vuelta
// La semana como rejilla: lo administrativo se encoge, la programación crece.
// ─────────────────────────────────────────────────────────────────────────────

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
/** Horas administrativas por día, antes y después. Suman 18 y 5. */
const SEMANA = [
  { antes: 3, ahora: 1 },
  { antes: 3, ahora: 1 },
  { antes: 2, ahora: 0 },
  { antes: 3, ahora: 1 },
  { antes: 3, ahora: 1 },
  { antes: 2, ahora: 1 },
  { antes: 2, ahora: 0 },
];
const MAX_HORAS = 3;

function VisualSemana() {
  return (
    <MockupWindow>
      <MockupChromeBar title="Semana del entrenador" showDots={false} />
      <div className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex items-end justify-between gap-1.5">
          {SEMANA.map((d, i) => (
            <div key={DIAS[i]} className="flex flex-1 flex-col items-center gap-1.5">
              <div className="relative flex h-[68px] w-full items-end justify-center">
                <div
                  className="absolute bottom-0 w-full rounded-t-[var(--radius-sm)] bg-[var(--color-surface-muted)]"
                  style={{ height: `${(d.antes / MAX_HORAS) * 100}%` }}
                />
                <div
                  className="absolute bottom-0 w-full rounded-t-[var(--radius-sm)] bg-[var(--color-primary)]"
                  style={{ height: `${(d.ahora / MAX_HORAS) * 100}%` }}
                />
              </div>
              <span className="text-[9px] font-medium text-[var(--color-text-muted)]">
                {DIAS[i]}
              </span>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-[var(--color-border)] pt-3">
          <span className="flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full bg-[var(--color-surface-muted)]"
              aria-hidden="true"
            />
            <span className="text-[10px] text-[var(--color-text-muted)]">Antes · 18 h</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--color-primary)]" aria-hidden="true" />
            <span className="text-[10px] text-[var(--color-text-muted)]">Ahora · 5 h</span>
          </span>
        </div>
      </div>
    </MockupWindow>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 3 · Federación — 0 formularios manuales
// Seis clubes que ya no rellenan nada: los datos suben solos a una vista única.
// ─────────────────────────────────────────────────────────────────────────────

const CLUBES = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];

function VisualFederacion() {
  return (
    <MockupWindow>
      <MockupChromeBar title="Programa nacional sub-23" showDots={false} />
      <div className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-col gap-2">
          <Rotulo>6 clubes federados</Rotulo>
          <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {CLUBES.map((c) => (
              <li
                key={c}
                className="flex flex-col items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-1 py-1.5"
              >
                <span className="font-mono text-[9px] font-bold text-[color:var(--color-text-strong)]">
                  {c}
                </span>
                <span
                  className="h-1 w-1 rounded-full bg-[var(--color-primary)]"
                  aria-hidden="true"
                />
              </li>
            ))}
          </ul>
        </div>
        {/* Las seis líneas que convergen. Decorativo y por token, sin imagen externa. */}
        <div className="flex h-4 items-stretch justify-center gap-1.5" aria-hidden="true">
          {CLUBES.map((c) => (
            <span key={c} className="w-px flex-1 bg-[var(--color-border)]" />
          ))}
        </div>
        <div className="flex items-center justify-between gap-3 rounded-[var(--radius-lg)] bg-[var(--color-accent)]/30 px-3 py-2.5">
          <div className="flex min-w-0 flex-col">
            <span className="font-mono text-[9px] font-semibold uppercase tracking-widest text-[var(--color-olive)]">
              Vista cross-club
            </span>
            <span className="truncate text-[11px] font-semibold text-[color:var(--color-text-strong)]">
              Datos consolidados
            </span>
          </div>
          <div className="flex shrink-0 flex-col items-end">
            <span className="font-[family-name:var(--font-display)] text-xl font-bold leading-none text-[color:var(--color-text-strong)]">
              0
            </span>
            <span className="text-[9px] text-[var(--color-olive)]">formularios</span>
          </div>
        </div>
      </div>
    </MockupWindow>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

const POR_SLUG: Record<string, () => React.JSX.Element> = {
  'club-nautico-levante': VisualGestion,
  'carlos-m-coaching': VisualSemana,
  'federacion-piraguismo': VisualFederacion,
};

export interface CaseVisualProps {
  slug: string;
  /** Alterna el halo para que tres tarjetas seguidas no se vean calcadas. */
  ellipsePos?: 'left' | 'right' | 'none';
}

/**
 * Devuelve `null` si el slug no tiene ilustración. Deliberado: un caso nuevo sin
 * composición propia deja la tarjeta como estaba —a una columna— en vez de caer a un
 * dibujo genérico que diría de él lo mismo que de los otros tres.
 */
export function CaseVisual({ slug, ellipsePos = 'right' }: CaseVisualProps) {
  const Composicion = POR_SLUG[slug];
  if (!Composicion) return null;
  return (
    <MockupStage ellipsePos={ellipsePos} variant="fluid" className="max-w-none">
      <Composicion />
    </MockupStage>
  );
}
