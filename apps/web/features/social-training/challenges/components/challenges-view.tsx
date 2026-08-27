'use client';

// figma-frame: /social-training/challenges
//
// «Retos y ligas» — Figma S7 (19150:7769).
//
// ─────────────────────────────────────────────────────────────────────────────
// LO QUE EL FIGMA PIDE, Y QUÉ HAY DE CADA COSA
//
// El S7 tiene cuatro bloques. Dos se construyen con datos reales y dos no, y los dos que
// no se DECLARAN en pantalla en vez de rellenarse:
//
//   1. CABECERA — sí. Su frase se conserva LITERAL porque es una declaración de principios
//      del producto, no relleno: «Competir es opcional: puedes salir de una liga cuando
//      quieras y tu plan de entrenamiento no cambia».
//   2. LA LIGA (División Plata · tres zonas: ascienden / se mantienen / bajan, jornadas)
//      — NO. No existe ningún contrato de ligas: ni división, ni jornada, ni puesto, ni
//      zona. Es el bloque más grande de la pantalla y no hay un solo campo del que sacarlo.
//   3. TUS RETOS EN MARCHA — sí. `progress`, `goal`, `unit`, `endAtUtc` y `joined` existen.
//      Faltan el puesto («4º de 22») y la recompensa («Insignia + dorsal»), que no están en
//      el contrato: esas dos líneas no se pintan.
//   4. RETOS CON PREMIO DE MARCAS — NO. No hay patrocinador, ni bases, ni premios.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL COLOR DE LA BARRA DICE ALGO
//
// En el Figma las tres barras de progreso NO son del mismo color: lima cuando vas holgado,
// verde a media tabla, naranja cuando vas justo. Aquí se deriva del PORCENTAJE, que es
// dato real — no de la posición en la lista, que sería un color inventado.
//
// LA REGLA DEL VERDE: fondo lima ⇒ tinta `--color-on-primary`, nunca la del tema.

import { Icon, type IconName } from '@/components/ui/icon';
import { Button, Card, CardBody, EncabezadoSeccion, Text, WidgetVacio } from '@/shared/ui';
import type { ChallengeMetric, TrainingChallenge } from '../api/contracts/challenges.contract';
import type { ChallengesViewProps } from './challenges-view-props';

/** Los CUATRO valores del contrato. `duration` existe y antes se quedaba sin icono. */
const ICONO_METRICA: Record<ChallengeMetric, IconName> = {
  distance: 'flag',
  duration: 'clock',
  elevation: 'trophy',
  sessions: 'flame',
};

/** 1240 → «1.240». El separador de miles en español es el punto. */
function miles(n: number): string {
  return n.toLocaleString('es-ES');
}

/**
 * «200000 m» → «200 km» · «900 min» → «15 h». Nadie lee su reto en metros ni en minutos
 * sueltos, y el backend los manda así.
 */
function cantidad(valor: number, unit: string): string {
  if (unit === 'm' && Math.abs(valor) >= 1000) {
    const km = valor / 1000;
    return `${miles(Number(km.toFixed(km >= 100 ? 0 : 1)))} km`;
  }
  if (unit === 'min' && Math.abs(valor) >= 60) {
    const h = valor / 60;
    return `${miles(Number(h.toFixed(h >= 10 ? 0 : 1)))} h`;
  }
  if (unit === 'sessions') return `${miles(valor)} ${valor === 1 ? 'sesión' : 'sesiones'}`;
  return `${miles(valor)} ${unit}`;
}

/** `null` cuando el reto no informa de avance. Pintar «0 %» ahí sería mentir. */
function porcentaje(progress: number | null | undefined, goal: number): number | null {
  if (typeof progress !== 'number' || goal <= 0) return null;
  return Math.min(100, Math.max(0, Math.round((progress / goal) * 100)));
}

function plazoHasta(iso: string): string {
  const fin = new Date(iso).getTime();
  if (Number.isNaN(fin)) return '';
  const dias = Math.ceil((fin - Date.now()) / 86_400_000);
  if (dias <= 0) return 'Terminado';
  if (dias === 1) return 'Último día';
  return `Quedan ${dias} días`;
}

/** El color sale del AVANCE. Si no dijera nada, daría igual que fueran tres colores. */
function colorBarra(pct: number): string {
  if (pct >= 70) return 'var(--color-primary)';
  if (pct >= 40) return 'var(--color-success)';
  return 'var(--color-warn-strong)';
}

function Chip({
  children,
  tono = 'neutro',
}: {
  children: React.ReactNode;
  tono?: 'neutro' | 'aviso';
}) {
  const estilo =
    tono === 'aviso'
      ? 'bg-[color:var(--color-warn-soft)] text-[color:var(--color-warn-strong)]'
      : 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-muted)]';
  return (
    <span
      className={`inline-flex items-center rounded-[var(--radius-pill)] px-2.5 py-1 text-xs font-medium ${estilo}`}
    >
      {children}
    </span>
  );
}

export function ChallengesView({
  challenges,
  loading,
  error,
  pendingId,
  onJoin,
}: ChallengesViewProps) {
  const enMarcha = challenges.filter((c) => c.joined);
  const abiertos = challenges.filter((c) => !c.joined);

  return (
    <div data-page-id="PAGE-R024-challenges" data-figma-frame="S7" className="flex flex-col gap-7">
      <header className="flex flex-col gap-1">
        <Text
          as="h1"
          size="3xl"
          weight="bold"
          tone="strong"
          family="display"
          className="tracking-tight"
        >
          Retos y ligas
        </Text>
        {/* Literal del Figma. Es una declaración de principios y no se reescribe: dice que
            competir no te toca el entrenamiento. */}
        <Text as="p" size="sm" tone="muted" className="max-w-[70ch]">
          Competir es opcional: puedes salir de una liga cuando quieras y tu plan de entrenamiento
          no cambia.
        </Text>
      </header>

      {loading ? (
        <Esqueleto />
      ) : error ? (
        <Caja>
          <WidgetVacio
            icono="alert-triangle"
            titulo="Los retos no han cargado"
            instruccion="No se ha perdido nada. Vuelve a cargar la página y seguirán donde estaban."
          />
        </Caja>
      ) : (
        <>
          <section className="flex flex-col gap-3">
            <EncabezadoSeccion titulo="Tus retos en marcha" />
            {enMarcha.length === 0 ? (
              <Caja>
                <WidgetVacio
                  icono="trophy"
                  titulo="No estás en ningún reto"
                  instruccion="Un reto es una meta medible con fecha de fin: kilómetros en un mes, desnivel acumulado o días seguidos. Apúntate a uno de los abiertos y su avance aparecerá aquí."
                />
              </Caja>
            ) : (
              <Rejilla>
                {enMarcha.map((reto) => (
                  <TarjetaEnMarcha key={reto.id} reto={reto} />
                ))}
              </Rejilla>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <EncabezadoSeccion titulo="Retos abiertos" />
            {abiertos.length === 0 ? (
              <Caja>
                <WidgetVacio
                  icono="flag"
                  titulo="No hay ningún reto abierto ahora mismo"
                  instruccion="Cuando alguien abra uno lo verás aquí con su meta, su plazo y cuánta gente se ha apuntado."
                />
              </Caja>
            ) : (
              <Rejilla>
                {abiertos.map((reto) => (
                  <TarjetaAbierto
                    key={reto.id}
                    reto={reto}
                    ocupado={pendingId === reto.id}
                    onJoin={onJoin}
                  />
                ))}
              </Rejilla>
            )}
          </section>

          <Liga />
        </>
      )}
    </div>
  );
}

// ── Piezas de composición ────────────────────────────────────────────────────

function Rejilla({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">{children}</div>;
}

function Caja({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] py-6">
      {children}
    </div>
  );
}

function Tesela({ metrica }: { metrica: ChallengeMetric }) {
  return (
    <span
      className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)] text-[color:var(--color-olive)]"
      aria-hidden="true"
    >
      <Icon name={ICONO_METRICA[metrica]} size={17} />
    </span>
  );
}

function Datos({ reto, plazo }: { reto: TrainingChallenge; plazo: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Chip>
        {miles(reto.participantCount)}{' '}
        {reto.participantCount === 1 ? 'participante' : 'participantes'}
      </Chip>
      {plazo ? <Chip tono={plazo === 'Terminado' ? 'neutro' : 'aviso'}>{plazo}</Chip> : null}
    </div>
  );
}

// ── Reto en marcha ───────────────────────────────────────────────────────────

function TarjetaEnMarcha({ reto }: { reto: TrainingChallenge }) {
  const pct = porcentaje(reto.progress, reto.goal);

  return (
    <Card className="border-none shadow-sm ring-1 ring-[color:var(--color-border-soft)]">
      <CardBody className="gap-3 px-4 py-4">
        <div className="flex items-center gap-3">
          <Tesela metrica={reto.metric} />
          <Text as="h3" size="base" weight="bold" tone="strong" family="display" truncate>
            {reto.name}
          </Text>
        </div>

        {pct === null ? (
          <Text as="p" size="xs" tone="muted">
            Este reto todavía no informa de tu avance.
          </Text>
        ) : (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <Text as="span" size="sm" weight="semibold" tone="strong">
                {cantidad(reto.progress ?? 0, reto.unit)} / {cantidad(reto.goal, reto.unit)}
              </Text>
              <Text as="span" size="sm" tone="muted">
                {pct}%
              </Text>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Avance del reto ${reto.name}`}
            >
              <div
                className="h-full rounded-full transition-[width] duration-300 ease-out"
                style={{ width: `${pct}%`, backgroundColor: colorBarra(pct) }}
              />
            </div>
          </div>
        )}

        <Datos reto={reto} plazo={plazoHasta(reto.endAtUtc)} />
      </CardBody>
    </Card>
  );
}

// ── Reto abierto ─────────────────────────────────────────────────────────────

function TarjetaAbierto({
  reto,
  ocupado,
  onJoin,
}: {
  reto: TrainingChallenge;
  ocupado: boolean;
  onJoin: (reto: TrainingChallenge) => void;
}) {
  const plazo = plazoHasta(reto.endAtUtc);
  const terminado = plazo === 'Terminado';

  return (
    <Card className="border-none shadow-sm ring-1 ring-[color:var(--color-border-soft)]">
      <CardBody className="gap-3 px-4 py-4">
        <div className="flex items-start gap-3">
          <Tesela metrica={reto.metric} />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <Text as="h3" size="base" weight="bold" tone="strong" family="display">
              {reto.name}
            </Text>
            <Text as="p" size="xs" tone="muted">
              La meta son {cantidad(reto.goal, reto.unit)}.
            </Text>
          </div>
        </div>

        <Datos reto={reto} plazo={plazo} />

        <Button
          eventId="social.challenge.join"
          size="sm"
          className="w-full normal-case"
          loading={ocupado}
          disabled={terminado}
          onClick={() => onJoin(reto)}
        >
          Apuntarme
        </Button>
      </CardBody>
    </Card>
  );
}

// ── La liga: el hueco, declarado ─────────────────────────────────────────────

function Liga() {
  return (
    <section className="flex flex-col gap-3">
      <EncabezadoSeccion titulo="Tu liga" />
      <div className="rounded-[var(--radius-xl)] border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface)] py-6">
        <WidgetVacio
          icono="trophy"
          titulo="Las ligas todavía no están"
          instruccion="El Figma dibuja aquí una liga por divisiones con tres zonas —quién asciende, quién se mantiene y quién baja— y jornadas semanales. Hoy no existe ningún dato de ligas: ni división, ni jornada, ni puesto. Preferimos decirlo a dibujar una clasificación inventada."
        />
      </div>
    </section>
  );
}

function Esqueleto() {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-36 animate-pulse rounded-[var(--radius-xl)] bg-[color:var(--color-surface-inset)]"
        />
      ))}
    </div>
  );
}
