// Los seis mockups de `/features`. Sustituyen a la caja gris que decía
// "Captura representativa de la funcionalidad".
//
// PROCEDENCIA DE LOS DATOS. Nada de aquí está inventado; cada cifra y cada frase sale
// del producto real y se puede rastrear:
//
//   · SIKU: `features/siku/api/mocks/fixtures/daily-recommendation.json` — el mismo
//     literal que devuelve el backend en `SikuEndpoints.cs`. Las señales son los campos
//     REALES del contrato `packages/siku-contracts/.../athlete-load.schema.ts`: metabolic,
//     neuromuscular, cardiovascular, sessions_7d. Deliberadamente NO aparecen sueño ni frecuencia cardiaca:
//     no están en el contrato, y la spec los declara "cero integración".
//   · Calendario y sesiones: nombres y estructura de `lib/data/session-editor-mocks.ts`.
//   · Rendimiento: Carga Crónica/Fatiga Aguda/metabolic, que es lo que expone `features/performance`.
//   · Deportes: los 8 del catálogo canónico (`handbook/.../catalogos-seed.md`), no la
//     lista de la landing vieja, que traía Yoga, CrossFit y Esquí — que no son del MVP.

import { sportGlyphForCode } from '@/shared/sports-catalog';
import { Icon } from '@/shared/ui';
import { SportGlyph } from '@/shared/ui/primitives/sport-glyph';

import { MockupChromeBar, MockupFloatCard, MockupWindow } from './primitives';

// Pastilla de estado sobre fondo lima: la tinta va en on-primary, nunca en verde.
function PillEnVivo({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--color-primary-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-on-primary)] sm:px-2.5 sm:py-1">
      <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-on-primary)]" aria-hidden="true" />
      {children}
    </span>
  );
}

function Metrica({ etiqueta, valor, nota }: { etiqueta: string; valor: string; nota?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] px-2 py-2 sm:px-3 sm:py-2.5">
      <span className="truncate text-[9px] font-medium text-[var(--color-text-muted)] sm:text-[10px]">
        {etiqueta}
      </span>
      <span className="flex items-baseline gap-1 font-[family-name:var(--font-display)] text-[13px] font-semibold text-[color:var(--color-text-strong)] sm:text-sm">
        {valor}
        {nota ? (
          <span className="font-[family-name:var(--font-body)] text-[10px] font-semibold text-[var(--color-olive)]">
            {nota}
          </span>
        ) : null}
      </span>
    </div>
  );
}

// ── 1 · SIKU ────────────────────────────────────────────────────────────────
export function MockSikuFeature() {
  return (
    <>
      <MockupWindow>
        <MockupChromeBar title="SIKU AI" pill={<PillEnVivo>En vivo</PillEnVivo>} />
        <div className="flex flex-col gap-3 p-3 sm:gap-3.5 sm:p-5">
          <div className="flex gap-2.5 sm:gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[color:var(--color-on-primary)] sm:h-[38px] sm:w-[38px]">
              <Icon name="bot" size={18} />
            </span>
            <p className="flex-1 rounded-[var(--radius-lg)] rounded-tl-[2px] bg-[var(--color-surface-muted)] px-3 py-2.5 text-[13px] leading-[1.5] text-[color:var(--color-text)] sm:px-3.5 sm:py-3 sm:text-sm">
              Hoy toca rodaje suave: tu Readiness está en −13 y llevas 3 sesiones esta semana.
            </p>
          </div>
          <span className="text-[9px] font-medium uppercase tracking-[0.1em] text-[var(--color-text-muted)] sm:text-[10px]">
            Basado en tus datos de carga
          </span>
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            <Metrica etiqueta="Carga MET" valor="−13" />
            <Metrica etiqueta="Carga NM" valor="58" />
            <Metrica etiqueta="Sesiones 7d" valor="3" />
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="rounded-[var(--radius-pill)] bg-[var(--color-text-strong)] px-3 py-1.5 text-[12px] font-semibold text-[color:var(--color-surface)] sm:px-4 sm:py-2 sm:text-[13px]">
              Añadir sesión Z2 de 45min
            </span>
            <span className="rounded-[var(--radius-pill)] border border-[var(--color-border)] px-3 py-1.5 text-[12px] font-semibold text-[color:var(--color-text-strong)] sm:px-4 sm:py-2 sm:text-[13px]">
              ¿Por qué?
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
            Tú decides
          </span>
          <span className="text-[10px] text-[var(--color-text-muted)]">
            Nada se aplica sin tu confirmación
          </span>
        </span>
      </MockupFloatCard>
    </>
  );
}

// ── 2 · Calendario ──────────────────────────────────────────────────────────
const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
// Indexado POR code de catálogo, no una lista de codes: lo que el frontend pone aquí es
// la etiqueta de cada sesión de ejemplo, no la decisión de qué deportes existen.
const SESIONES: Record<string, { dia: string; titulo: string; detalle: string }> = {
  swimming: { dia: 'Lun', titulo: 'Natación · técnica Z2', detalle: '1.500 m' },
  strength: { dia: 'Mié', titulo: 'Fuerza · 5 series', detalle: '45 min' },
  running: { dia: 'Sáb', titulo: 'Tirada larga', detalle: '18 km' },
};

export function MockCalendarFeature() {
  return (
    <>
      <MockupWindow>
        <MockupChromeBar title="Semana 32" pill={<PillEnVivo>Carga NM 82</PillEnVivo>} />
        <div className="flex flex-col gap-3 p-3 sm:p-5">
          <div className="grid grid-cols-7 gap-1">
            {DIAS.map((d, i) => (
              <div
                key={d}
                className={`flex flex-col items-center gap-1 rounded-[var(--radius-md)] py-1.5 ${
                  i === 4 ? 'bg-[var(--color-primary-soft)]' : ''
                }`}
              >
                <span className="text-[9px] font-medium uppercase text-[var(--color-text-muted)]">
                  {d}
                </span>
                <span
                  className={`text-[11px] font-semibold ${
                    i === 4
                      ? 'text-[var(--color-on-primary)]'
                      : 'text-[color:var(--color-text-strong)]'
                  }`}
                >
                  {12 + i}
                </span>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-1.5">
            {Object.entries(SESIONES).map(([code, s]) => (
              <div
                key={code}
                className="flex items-center gap-2.5 rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] px-2.5 py-2"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface)] text-[color:var(--color-text-strong)]">
                  <SportGlyph name={sportGlyphForCode(code)} size={16} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[12px] font-semibold text-[color:var(--color-text-strong)]">
                    {s.titulo}
                  </span>
                  <span className="text-[10px] text-[var(--color-text-muted)]">{s.detalle}</span>
                </span>
                <span className="shrink-0 text-[10px] font-medium text-[var(--color-text-muted)]">
                  {s.dia}
                </span>
              </div>
            ))}
          </div>
        </div>
      </MockupWindow>
      <MockupFloatCard position="bottom-left">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
          <Icon name="users" size={16} />
        </span>
        <span className="flex flex-col">
          <span className="text-[11px] font-semibold text-[color:var(--color-text-strong)]">
            Multi-equipo
          </span>
          <span className="text-[10px] text-[var(--color-text-muted)]">
            Un calendario por grupo
          </span>
        </span>
      </MockupFloatCard>
    </>
  );
}

// ── 3 · Rendimiento ─────────────────────────────────────────────────────────
export function MockPerformanceFeature() {
  return (
    <>
      <MockupWindow>
        <MockupChromeBar title="Curva de forma" pill={<PillEnVivo>42 semanas</PillEnVivo>} />
        <div className="flex flex-col gap-3 p-3 sm:p-5">
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            <Metrica etiqueta="Carga NM" valor="58" nota="↑" />
            <Metrica etiqueta="Carga CV" valor="70" />
            <Metrica etiqueta="Carga MET" valor="−12" />
          </div>
          <svg
            viewBox="0 0 456 120"
            className="h-[90px] w-full sm:h-[120px]"
            role="img"
            aria-label="Curva de forma: fondo acumulado frente a fatiga reciente"
          >
            <title>Curva de forma: fondo acumulado frente a fatiga reciente</title>
            <path
              d="M0 96 C 60 92, 110 74, 160 66 S 260 44, 320 36 S 410 24, 456 20 L456 120 L0 120 Z"
              fill="var(--color-primary)"
              opacity="0.18"
            />
            <path
              d="M0 96 C 60 92, 110 74, 160 66 S 260 44, 320 36 S 410 24, 456 20"
              fill="none"
              stroke="var(--color-primary)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M0 104 C 70 88, 120 96, 175 72 S 270 68, 330 48 S 415 46, 456 34"
              fill="none"
              stroke="var(--color-text-muted)"
              strokeWidth="2"
              strokeDasharray="5 5"
              strokeLinecap="round"
            />
          </svg>
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5 text-[10px] text-[var(--color-text-muted)]">
              <span
                className="h-0.5 w-4 rounded-full bg-[var(--color-primary)]"
                aria-hidden="true"
              />
              Carga NM
            </span>
            <span className="flex items-center gap-1.5 text-[10px] text-[var(--color-text-muted)]">
              <span
                className="h-0.5 w-4 rounded-full bg-[var(--color-text-muted)]"
                aria-hidden="true"
              />
              Carga CV
            </span>
          </div>
        </div>
      </MockupWindow>
      <MockupFloatCard position="bottom-right">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
          <Icon name="trending" size={16} />
        </span>
        <span className="flex flex-col">
          <span className="font-[family-name:var(--font-display)] text-[15px] font-extrabold text-[color:var(--color-text-strong)]">
            420 Carga
          </span>
          <span className="text-[10px] text-[var(--color-text-muted)]">carga de 7 días</span>
        </span>
      </MockupFloatCard>
    </>
  );
}

// ── 4 · Train-Link ──────────────────────────────────────────────────────────
const PROFESIONALES = [
  {
    iniciales: 'AM',
    nombre: 'Entrenador de triatlón',
    detalle: 'Verificado · KYC',
  },
  {
    iniciales: 'RS',
    nombre: 'Fisioterapeuta deportivo',
    detalle: 'Colegiación validada',
  },
];

export function MockTrainLinkFeature() {
  return (
    <>
      <MockupWindow>
        <MockupChromeBar title="Train-Link" pill={<PillEnVivo>Verificados</PillEnVivo>} />
        <div className="flex flex-col gap-2.5 p-3 sm:p-5">
          {PROFESIONALES.map((p) => (
            <div
              key={p.iniciales}
              className="flex items-center gap-2.5 rounded-[var(--radius-lg)] border border-[var(--color-border-soft)] bg-[var(--color-surface)] px-2.5 py-2.5"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-muted)] font-[family-name:var(--font-display)] text-[12px] font-bold text-[color:var(--color-text-strong)]">
                {p.iniciales}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[12px] font-semibold text-[color:var(--color-text-strong)]">
                  {p.nombre}
                </span>
                <span className="flex items-center gap-1 text-[10px] text-[var(--color-text-muted)]">
                  <Icon name="shield" size={11} />
                  {p.detalle}
                </span>
              </span>
            </div>
          ))}
          <div className="mt-1 flex flex-col gap-1.5 rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] px-3 py-2.5">
            <span className="text-[9px] font-medium uppercase tracking-[0.1em] text-[var(--color-text-muted)]">
              Verificación en 3 capas
            </span>
            <span className="text-[11px] leading-[1.45] text-[color:var(--color-text)]">
              Identidad, titulación y colegiación antes de aparecer en la red.
            </span>
          </div>
        </div>
      </MockupWindow>
      <MockupFloatCard position="bottom-left">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
          <Icon name="contract" size={16} />
        </span>
        <span className="flex flex-col">
          <span className="text-[11px] font-semibold text-[color:var(--color-text-strong)]">
            Contrato con hash
          </span>
          <span className="text-[10px] text-[var(--color-text-muted)]">Inmutable y auditable</span>
        </span>
      </MockupFloatCard>
    </>
  );
}

// ── 5 · Social ──────────────────────────────────────────────────────────────
export function MockSocialFeature() {
  return (
    <>
      <MockupWindow>
        <MockupChromeBar title="Feed" pill={<PillEnVivo>Cronológico</PillEnVivo>} />
        <div className="flex flex-col gap-2.5 p-3 sm:p-5">
          <div className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-[var(--color-border-soft)] px-3 py-2.5">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
                <SportGlyph name="cycling" size={15} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[12px] font-semibold text-[color:var(--color-text-strong)]">
                  Salida larga de domingo
                </span>
                <span className="text-[10px] text-[var(--color-text-muted)]">
                  Ciclismo · 82 km · 2 h 47 min
                </span>
              </span>
            </div>
            <div className="flex items-center gap-3 border-t border-[var(--color-border-soft)] pt-2">
              <span className="flex items-center gap-1 text-[10px] font-medium text-[var(--color-text-muted)]">
                <Icon name="heart" size={12} /> 24
              </span>
              <span className="flex items-center gap-1 text-[10px] font-medium text-[var(--color-text-muted)]">
                <Icon name="message" size={12} /> 6
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-1.5 rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] px-3 py-2.5">
            <span className="text-[9px] font-medium uppercase tracking-[0.1em] text-[var(--color-text-muted)]">
              Sin algoritmo
            </span>
            <span className="text-[11px] leading-[1.45] text-[color:var(--color-text)]">
              Orden cronológico. Y nunca se publican datos de salud: solo deporte, duración,
              distancia y fecha.
            </span>
          </div>
        </div>
      </MockupWindow>
      <MockupFloatCard position="bottom-right">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
          <Icon name="privacy" size={16} />
        </span>
        <span className="flex flex-col">
          <span className="text-[11px] font-semibold text-[color:var(--color-text-strong)]">
            Tú eliges qué se ve
          </span>
          <span className="text-[10px] text-[var(--color-text-muted)]">Visibilidad por sesión</span>
        </span>
      </MockupFloatCard>
    </>
  );
}

// ── 6 · Multi-deporte ───────────────────────────────────────────────────────
// Los ocho `code` CANÓNICOS que sirve hoy GET /api/v1/sports-catalog/sports, tal como
// los enumera shared/sports-catalog/sport-presentation.ts (donde un test obliga a
// cubrirlos todos). La lista anterior era la del handbook en inglés e incluía
// «Senderismo», que el catálogo no sirve, y omitía gimnasio y ciclismo indoor.
//
// Indexado POR code: el pictograma lo resuelve `sportGlyphForCode`, así que aquí solo
// vive la etiqueta en castellano de cada casilla, que sí es cosa del frontend.
const DEPORTES: Record<string, string> = {
  natacion: 'Natación',
  ciclismo: 'Ciclismo',
  'ciclismo-indoor': 'Ciclismo indoor',
  running: 'Running',
  gimnasio: 'Fuerza',
  triatlon: 'Triatlón',
  trailrunning: 'Trail',
  piraguismo: 'Piragüismo',
};

export function MockMultiSportFeature() {
  return (
    <>
      <MockupWindow>
        <MockupChromeBar
          title="Catálogo de deportes"
          pill={<PillEnVivo>{`${Object.keys(DEPORTES).length} activos`}</PillEnVivo>}
        />
        <div className="flex flex-col gap-3 p-3 sm:p-5">
          {/* 2 columnas hasta sm. A 360 px, cuatro casillas dejan ~57 px de texto util
              y "Ciclismo indoor" pide 63: se cortaba (medido en beta). */}
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:gap-2">
            {Object.entries(DEPORTES).map(([code, nombre]) => (
              <div
                key={code}
                className="flex flex-col items-center gap-1 rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] px-1 py-2"
              >
                <span className="text-[color:var(--color-text-strong)]">
                  <SportGlyph name={sportGlyphForCode(code)} size={18} />
                </span>
                <span className="w-full text-balance text-center text-[10px] font-medium leading-tight text-[var(--color-text-muted)] sm:text-[9px]">
                  {nombre}
                </span>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-1.5 rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] px-3 py-2.5">
            <span className="text-[9px] font-medium uppercase tracking-[0.1em] text-[var(--color-text-muted)]">
              Un modelo de datos, no ocho apps
            </span>
            <span className="text-[11px] leading-[1.45] text-[color:var(--color-text)]">
              Métricas propias de cada disciplina —potencia, ritmo por 100 m, desnivel— sobre la
              misma estructura.
            </span>
          </div>
        </div>
      </MockupWindow>
      <MockupFloatCard position="bottom-left">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
          <Icon name="download" size={16} />
        </span>
        <span className="flex flex-col">
          <span className="text-[11px] font-semibold text-[color:var(--color-text-strong)]">
            Export .FIT
          </span>
          <span className="text-[10px] text-[var(--color-text-muted)]">Tus datos son tuyos</span>
        </span>
      </MockupFloatCard>
    </>
  );
}
