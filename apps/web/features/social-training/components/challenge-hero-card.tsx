// Tarjeta de un reto — Figma S7 «Retos y ligas» (19150:7769).
//
// ─────────────────────────────────────────────────────────────────────────────
// LO QUE ESTABA MAL, MEDIDO
//
// 1. `Icon name="time"` NO EXISTE en `ICON_MAP`. `Icon` acepta `string`, así que caía a
//    su reserva —un cuadrado vacío— y junto a «0 días restantes» se veía un cuadradito
//    gris. El nombre real es `clock`. Es el mismo fallo que ya apareció en el panel de
//    inicio (`watch`, `share-2`) y en el muro (`alert`): un nombre inventado compila,
//    pasa el esquema y falla en silencio en pantalla.
//
// 2. LA META SE PINTABA EN CRUDO: «Completa 200000 m para ganar la insignia». Doscientos
//    mil metros son 200 km, y nadie lee su reto en metros. Ahora la tarjeta recibe los
//    campos del reto y los formatea ella, en vez de recibir una frase ya montada.
//
// 3. ERA AZUL ENTERA (`--color-planning-blue-*`). El azul es el color de PLANIFICACIÓN
//    en este producto; un reto social pintado de azul dice que pertenece a otro sitio.
//    El Figma usa lima para el progreso, y lima es lo que se usa aquí.
//
// 4. «¡Unido!» iba en `--color-success` (63 % de luminosidad): verde claro sobre blanco,
//    por debajo del contraste mínimo para texto pequeño. La tinta correcta es
//    `--color-success-strong` (43 %), que existe justo para esto (ver theme.css:72-80).
//
// 5. `gap-[color:var(--space-progress-hint)]` NO EMITE NINGUNA REGLA. Comprobado contra
//    el CSS compilado: `color:` solo es válido en utilidades de color, y `gap-` no lo es
//    (`h-`, `w-`, `rounded-`, `px-` y `ease-` sí la emiten; `gap-`, `duration-`,
//    `tracking-` y `leading-` no). Ese hueco no existía.
//
// LA REGLA DEL VERDE: fondo lima ⇒ tinta `--color-on-primary`. Nunca verde sobre verde.

import { Icon } from '@/components/ui/icon';
import { Button, Card, CardBody, Text } from '@/shared/ui';

interface ChallengeHeroCardProps {
  title: string;
  /** Qué mide el reto: `distance`, `elevation`, `sessions`… Se usa como antetítulo. */
  metric: string;
  /** Meta a alcanzar, en la unidad del reto. */
  goal: number;
  /** Avance actual. `null` cuando el reto no lo reporta. */
  progress: number | null;
  /** Unidad cruda del backend: `m`, `km`, `sessions`… */
  unit: string;
  daysLeft: number;
  participantsCount: number;
  onJoin?: () => void;
  joined?: boolean;
}

const ANTETITULO: Record<string, string> = {
  distance: 'Reto de distancia',
  elevation: 'Reto de desnivel',
  sessions: 'Reto de constancia',
};

export function ChallengeHeroCard({
  title,
  metric,
  goal,
  progress,
  unit,
  daysLeft,
  participantsCount,
  onJoin,
  joined = false,
}: ChallengeHeroCardProps) {
  const pct = porcentaje(progress, goal);
  const hecho = pct !== null && pct >= 100;

  return (
    <Card className="mb-4 overflow-hidden border-none shadow-sm ring-1 ring-[color:var(--color-border-soft)]">
      <CardBody className="gap-4 px-5 py-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-1 flex-col gap-1">
            <Text
              as="span"
              size="xs"
              weight="semibold"
              className="uppercase tracking-[0.1em] text-[color:var(--color-olive)]"
            >
              {ANTETITULO[metric] ?? 'Reto'}
            </Text>
            <Text
              as="h3"
              size="xl"
              weight="bold"
              tone="strong"
              className="leading-tight tracking-tight"
            >
              {title}
            </Text>
            <Text as="p" size="sm" tone="muted">
              La meta son {cantidad(goal, unit)}.
            </Text>
          </div>
          <span
            className="flex size-12 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-olive)]"
            aria-hidden="true"
          >
            <Icon name="trophy" size={24} />
          </span>
        </div>

        {/* ── Progreso ────────────────────────────────────────────────────── */}
        {pct === null ? (
          // El backend manda `progress: null` cuando el reto no lo reporta. Pintar «0 %»
          // ahí es MENTIR: no es que lleves cero, es que no se sabe.
          <Text as="p" size="xs" tone="muted">
            Este reto todavía no informa de tu avance.
          </Text>
        ) : (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-end justify-between gap-2">
              <Text as="span" size="sm" weight="semibold" tone="strong">
                Llevas {cantidad(progress ?? 0, unit)}
              </Text>
              <Text as="span" size="sm" tone="muted">
                {pct}% · quedan {cantidad(Math.max(0, goal - (progress ?? 0)), unit)}
              </Text>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Avance del reto ${title}`}
            >
              <div
                className="h-full rounded-full bg-[color:var(--color-primary)] transition-[width] duration-300 ease-out"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )}

        <div className="mt-1 flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--color-border-soft)] pt-4">
          <div className="flex flex-wrap gap-4">
            <Dato icono="clock" texto={plazo(daysLeft)} />
            <Dato
              icono="group"
              texto={`${participantsCount} ${participantsCount === 1 ? 'participante' : 'participantes'}`}
            />
          </div>

          {joined ? (
            <span className="inline-flex items-center gap-1.5 text-[color:var(--color-success-strong)]">
              <Icon name="check" size={14} />
              <Text
                as="span"
                size="sm"
                weight="bold"
                className="text-[color:var(--color-success-strong)]"
              >
                {hecho ? 'Reto completado' : 'Ya estás dentro'}
              </Text>
            </span>
          ) : (
            <Button eventId="social.challenge.join" size="sm" onClick={onJoin}>
              Unirme al reto
            </Button>
          )}
        </div>
      </CardBody>
    </Card>
  );
}

function Dato({ icono, texto }: { icono: 'clock' | 'group'; texto: string }) {
  return (
    <span className="flex items-center gap-1.5 text-[color:var(--color-text-muted)]">
      <Icon name={icono} size={16} />
      <Text as="span" size="xs" weight="medium">
        {texto}
      </Text>
    </span>
  );
}

/** `null` si el reto no reporta avance; si no, 0–100 redondeado. */
function porcentaje(progress: number | null, goal: number): number | null {
  if (progress === null || goal <= 0) return null;
  return Math.min(100, Math.max(0, Math.round((progress / goal) * 100)));
}

/**
 * «200000 m» → «200 km». Nadie lee su reto en metros, y el backend los manda así.
 * Las unidades que no son de longitud se dejan tal cual pero con su plural en español.
 */
function cantidad(valor: number, unit: string): string {
  if (unit === 'm' && Math.abs(valor) >= 1000) {
    const km = valor / 1000;
    return `${miles(Number(km.toFixed(km >= 100 ? 0 : 1)))} km`;
  }
  if (unit === 'sessions') {
    return `${miles(valor)} ${valor === 1 ? 'sesión' : 'sesiones'}`;
  }
  return `${miles(valor)} ${unit}`;
}

/** 1340 → «1.340». El separador de miles en español es el punto. */
function miles(n: number): string {
  return n.toLocaleString('es-ES');
}

/** «Quedan 12 días» · «Último día» · «Terminado». `0 días restantes` no dice nada. */
function plazo(dias: number): string {
  if (dias <= 0) return 'Terminado';
  if (dias === 1) return 'Último día';
  return `Quedan ${dias} días`;
}
