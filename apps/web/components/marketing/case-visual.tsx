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
//
// POR QUÉ ESTAS TRES SE REHICIERON (26/08/2026)
//
// Usaban las mismas primitivas que `/features` pero con la mitad del vocabulario: barra
// de cromo sin puntos ni chapa de estado, un par de barras sueltas y mucho aire. Al lado
// de `/features#siku` —cromo completo, tesela de icono, fila de tres métricas, botones y
// una tarjeta que se sale del marco— parecían de otra web.
//
// Ahora las tres hablan igual, y las piezas son LAS MISMAS: `MockupPill` y `MockupMetric`
// se subieron de `feature-mockups.tsx` a `primitives.tsx` para que no haya dos copias que
// se separen con el tiempo. Lo que NO cambia es la honestidad: siguen sin fingir capturas
// ni fotos, y cada cifra es la del caso que la tarjeta cuenta.

import { Icon } from '@/shared/ui';
import {
  MockupChromeBar,
  MockupFloatCard,
  MockupMetric,
  MockupPill,
  MockupStage,
  MockupWindow,
} from './mockups/primitives';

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
    <>
      <MockupWindow>
        <MockupChromeBar title="Club Náutico Levante" pill={<MockupPill>En uso</MockupPill>} />
        <div className="flex flex-col gap-3 p-3 pb-12 sm:gap-3.5 sm:p-5 sm:pb-14">
          <div className="flex gap-2.5 sm:gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[color:var(--color-on-primary)] sm:h-[38px] sm:w-[38px]">
              <Icon name="calendar" size={18} />
            </span>
            <p className="flex-1 rounded-[var(--radius-lg)] rounded-tl-[2px] bg-[var(--color-surface-muted)] px-3 py-2.5 text-[13px] leading-[1.5] text-[color:var(--color-text)] sm:px-3.5 sm:py-3 sm:text-sm">
              Cuatro herramientas sueltas pasaron a ser una: calendario, planes y avisos en el mismo
              sitio.
            </p>
          </div>

          <Rotulo>Horas semanales del cuerpo técnico</Rotulo>
          <div className="flex flex-col gap-2.5">
            <Barra pct={100} tono="neutro" etiqueta="Antes · 4 herramientas" valor="11 h" />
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
            <Barra pct={30} tono="lima" etiqueta="Ahora · 1 plataforma" valor="3 h" />
          </div>

          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            <MockupMetric etiqueta="Tiempo devuelto" valor="8 h" nota="/sem" />
            <MockupMetric etiqueta="Socios" valor="320" />
            <MockupMetric etiqueta="Equipos" valor="7" />
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="rounded-[var(--radius-pill)] bg-[var(--color-text-strong)] px-3 py-1.5 text-[12px] font-semibold text-[color:var(--color-surface)] sm:px-4 sm:py-2 sm:text-[13px]">
              Calendario del club
            </span>
            <span className="rounded-[var(--radius-pill)] border border-[var(--color-border)] px-3 py-1.5 text-[12px] font-semibold text-[color:var(--color-text-strong)] sm:px-4 sm:py-2 sm:text-[13px]">
              Reporting mensual
            </span>
          </div>
        </div>
      </MockupWindow>
      <MockupFloatCard position="bottom-right">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
          <Icon name="check-circle" size={16} />
        </span>
        <span className="flex flex-col">
          <span className="text-[11px] font-semibold text-[color:var(--color-text-strong)]">
            70 % menos gestión
          </span>
          <span className="text-[10px] text-[var(--color-text-muted)]">
            De 11 h a 3 h por semana
          </span>
        </span>
      </MockupFloatCard>
    </>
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
    <>
      <MockupWindow>
        <MockupChromeBar
          title="Semana del entrenador"
          pill={<MockupPill>13 h libres</MockupPill>}
        />
        <div className="flex flex-col gap-3 p-3 pb-12 sm:gap-3.5 sm:p-5 sm:pb-14">
          <div className="flex gap-2.5 sm:gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[color:var(--color-on-primary)] sm:h-[38px] sm:w-[38px]">
              <Icon name="clock" size={18} />
            </span>
            <p className="flex-1 rounded-[var(--radius-lg)] rounded-tl-[2px] bg-[var(--color-surface-muted)] px-3 py-2.5 text-[13px] leading-[1.5] text-[color:var(--color-text)] sm:px-3.5 sm:py-3 sm:text-sm">
              Lo administrativo se encogió de 18 h a 5 h. Ese hueco se fue entero a programar y a
              hablar con sus atletas.
            </p>
          </div>

          <Rotulo>Horas administrativas por día</Rotulo>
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

          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            <MockupMetric etiqueta="Antes" valor="18 h" />
            <MockupMetric etiqueta="Ahora" valor="5 h" nota="−13 h" />
            <MockupMetric etiqueta="Atletas" valor="34" />
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="rounded-[var(--radius-pill)] bg-[var(--color-text-strong)] px-3 py-1.5 text-[12px] font-semibold text-[color:var(--color-surface)] sm:px-4 sm:py-2 sm:text-[13px]">
              Duplicar semana
            </span>
            <span className="rounded-[var(--radius-pill)] border border-[var(--color-border)] px-3 py-1.5 text-[12px] font-semibold text-[color:var(--color-text-strong)] sm:px-4 sm:py-2 sm:text-[13px]">
              Plantillas
            </span>
          </div>
        </div>
      </MockupWindow>
      <MockupFloatCard position="bottom-left">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
          <Icon name="users" size={16} />
        </span>
        <span className="flex flex-col">
          <span className="text-[11px] font-semibold text-[color:var(--color-text-strong)]">
            34 atletas, un solo panel
          </span>
          <span className="text-[10px] text-[var(--color-text-muted)]">
            Sin duplicar el trabajo por persona
          </span>
        </span>
      </MockupFloatCard>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 3 · Federación — 0 formularios manuales
// Seis clubes que ya no rellenan nada: los datos suben solos a una vista única.
// ─────────────────────────────────────────────────────────────────────────────

const CLUBES = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];

function VisualFederacion() {
  return (
    <>
      <MockupWindow>
        <MockupChromeBar
          title="Programa nacional sub-23"
          pill={<MockupPill>6 clubes</MockupPill>}
        />
        <div className="flex flex-col gap-3 p-3 pb-12 sm:gap-3.5 sm:p-5 sm:pb-14">
          <div className="flex gap-2.5 sm:gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[color:var(--color-on-primary)] sm:h-[38px] sm:w-[38px]">
              <Icon name="network" size={18} />
            </span>
            <p className="flex-1 rounded-[var(--radius-lg)] rounded-tl-[2px] bg-[var(--color-surface-muted)] px-3 py-2.5 text-[13px] leading-[1.5] text-[color:var(--color-text)] sm:px-3.5 sm:py-3 sm:text-sm">
              Seis clubes dejaron de rellenar formularios: sus datos suben solos a una vista única
              de la federación.
            </p>
          </div>

          <Rotulo>Clubes federados que reportan solos</Rotulo>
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

          {/* Las seis líneas que convergen. Decorativo y por token, sin imagen externa. */}
          <div className="flex h-3 items-stretch justify-center gap-1.5" aria-hidden="true">
            {CLUBES.map((c) => (
              <span key={c} className="w-px flex-1 bg-[var(--color-border)]" />
            ))}
          </div>

          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            <MockupMetric etiqueta="Formularios" valor="0" />
            <MockupMetric etiqueta="Clubes" valor="6" />
            <MockupMetric etiqueta="Atletas sub-23" valor="148" />
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="rounded-[var(--radius-pill)] bg-[var(--color-text-strong)] px-3 py-1.5 text-[12px] font-semibold text-[color:var(--color-surface)] sm:px-4 sm:py-2 sm:text-[13px]">
              Vista cross-club
            </span>
            <span className="rounded-[var(--radius-pill)] border border-[var(--color-border)] px-3 py-1.5 text-[12px] font-semibold text-[color:var(--color-text-strong)] sm:px-4 sm:py-2 sm:text-[13px]">
              Exportar informe
            </span>
          </div>
        </div>
      </MockupWindow>
      <MockupFloatCard position="bottom-right">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
          <Icon name="check-circle" size={16} />
        </span>
        <span className="flex flex-col">
          <span className="text-[11px] font-semibold text-[color:var(--color-text-strong)]">
            Cero formularios manuales
          </span>
          <span className="text-[10px] text-[var(--color-text-muted)]">
            Los datos llegan desde cada club
          </span>
        </span>
      </MockupFloatCard>
    </>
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
