'use client';

// live-view.tsx — visual PURO del visor en vivo por PIN (público). Recibe la
// telemetría ya resuelta; NO toca api/ (B8, salvo el tipo). Estilo TV/consola:
// panel oscuro a pantalla completa con tiles grandes, legible a distancia.
//
// Tres estados: cargando · sin sesión (404) · en directo.
// Copy 100% por diccionario (useDict) — sin literales de usuario en JSX (VIEW_AUTHORING §2).

import { MONITORING_LIVE_DICTIONARIES } from '@/lib/i18n/dictionaries/monitoring-live';
import { useDict } from '@/lib/i18n/provider';
import type { LiveTelemetry } from '../api/contracts/live-telemetry.contract';

interface LiveViewProps {
  pin: string;
  telemetry: LiveTelemetry | null;
  loading: boolean;
  error: boolean;
}

function formatElapsed(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Formatea un número para display: entero si no hay decimales relevantes. */
function fmt(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '—';
  return value.toFixed(decimals);
}

// Paleta local del visor (oscura, independiente de los tokens light del shell
// marketing): un tablero de telemetría se lee mejor en oscuro a distancia.
const SHELL = 'min-h-[calc(100vh-4rem)] w-full bg-slate-950 text-slate-100';

export function LiveView({ pin, telemetry, loading, error }: LiveViewProps) {
  const t = useDict(MONITORING_LIVE_DICTIONARIES);
  return (
    <div className={SHELL}>
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl flex-col gap-8 px-6 py-10">
        <Header pin={pin} telemetry={telemetry} />
        {loading ? (
          <DashboardSkeleton />
        ) : error ? (
          <CenteredNotice title={t.error_title} body={t.error_body} />
        ) : telemetry === null ? (
          <CenteredNotice title={t.notice_title} body={t.notice_body.replace('{pin}', pin)} />
        ) : (
          <Dashboard telemetry={telemetry} />
        )}
      </div>
    </div>
  );
}

function Header({ pin, telemetry }: { pin: string; telemetry: LiveTelemetry | null }) {
  const t = useDict(MONITORING_LIVE_DICTIONARIES);
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-col gap-1">
        <span className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-lime-400">
          {t.brand_eyebrow}
        </span>
        <div className="flex items-baseline gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-white">{t.title}</h1>
          <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-sm tracking-widest text-slate-200">
            {t.pin_label} {pin}
          </span>
        </div>
      </div>
      <StatusBadge telemetry={telemetry} />
    </header>
  );
}

function StatusBadge({ telemetry }: { telemetry: LiveTelemetry | null }) {
  const t = useDict(MONITORING_LIVE_DICTIONARIES);
  if (telemetry === null) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1.5 text-xs font-medium uppercase tracking-wider text-slate-400">
        <span className="h-2.5 w-2.5 rounded-full bg-slate-500" />
        {t.status_no_signal}
      </span>
    );
  }
  const paused = telemetry.isPaused || !telemetry.isRunning;
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-wider ${
        paused ? 'bg-amber-400/15 text-amber-300' : 'bg-lime-400/15 text-lime-300'
      }`}
    >
      <span
        className={`h-2.5 w-2.5 rounded-full ${
          paused ? 'bg-amber-400' : 'animate-pulse bg-lime-400'
        }`}
      />
      {paused ? t.status_paused : t.status_live}
    </span>
  );
}

function Dashboard({ telemetry }: { telemetry: LiveTelemetry }) {
  const t = useDict(MONITORING_LIVE_DICTIONARIES);
  return (
    <div className="flex flex-1 flex-col gap-6">
      <ProgressBar telemetry={telemetry} />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        <Tile label={t.tile_power} value={fmt(telemetry.power)} unit="W" accent="lime" big />
        <Tile label={t.tile_target} value={fmt(telemetry.targetPower)} unit="W" accent="slate" />
        <Tile label={t.tile_heart_rate} value={fmt(telemetry.heartRate)} unit="bpm" accent="red" />
        <Tile label={t.tile_cadence} value={fmt(telemetry.cadence)} unit="rpm" accent="cyan" />
        <Tile label={t.tile_smo2} value={fmt(telemetry.smO2, 1)} unit="%" accent="violet" big />
        <Tile label={t.tile_thb} value={fmt(telemetry.thb, 2)} unit="g/dL" accent="amber" />
        <Tile label={t.tile_time} value={formatElapsed(telemetry.elapsedSeconds)} accent="slate" />
        <Tile label={t.tile_interval} value={`#${fmt(telemetry.intervalIndex)}`} accent="slate" />
      </div>
    </div>
  );
}

function ProgressBar({ telemetry }: { telemetry: LiveTelemetry }) {
  const t = useDict(MONITORING_LIVE_DICTIONARIES);
  // `progress` puede venir como fracción (0–1) o como porcentaje (0–100).
  const raw = telemetry.progress;
  const asPercent = raw <= 1 ? raw * 100 : raw;
  const pct = Math.min(100, Math.max(0, asPercent));
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-xs uppercase tracking-widest text-slate-400">
        <span>{t.progress_label}</span>
        <span className="font-mono text-slate-300">{pct.toFixed(0)}%</span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-lime-400 transition-[width] duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

const ACCENTS: Record<string, string> = {
  lime: 'text-lime-300',
  red: 'text-red-300',
  cyan: 'text-cyan-300',
  violet: 'text-violet-300',
  amber: 'text-amber-300',
  slate: 'text-slate-100',
};

function Tile({
  label,
  value,
  unit,
  accent = 'slate',
  big = false,
}: {
  label: string;
  value: string;
  unit?: string;
  accent?: keyof typeof ACCENTS | string;
  big?: boolean;
}) {
  return (
    <div
      className={`flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5 ${
        big ? 'sm:col-span-1' : ''
      }`}
    >
      <span className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">
        {label}
      </span>
      <span className="flex items-baseline gap-1.5">
        <span
          className={`font-mono font-semibold leading-none tracking-tight ${
            ACCENTS[accent] ?? ACCENTS.slate
          } ${big ? 'text-6xl' : 'text-5xl'}`}
        >
          {value}
        </span>
        {unit ? <span className="text-base font-medium text-slate-400">{unit}</span> : null}
      </span>
    </div>
  );
}

function CenteredNotice({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-1 items-center justify-center">
      <div className="flex max-w-md flex-col items-center gap-4 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-8 py-14 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5">
          <span className="h-3.5 w-3.5 rounded-full bg-slate-500" />
        </span>
        <h2 className="text-xl font-semibold text-white">{title}</h2>
        <p className="text-sm leading-relaxed text-slate-400">{body}</p>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="h-2.5 w-full animate-pulse rounded-full bg-white/10" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <div
            key={i}
            className="h-[128px] animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]"
          />
        ))}
      </div>
    </div>
  );
}
