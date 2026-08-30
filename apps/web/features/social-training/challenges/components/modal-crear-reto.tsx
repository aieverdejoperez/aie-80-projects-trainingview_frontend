'use client';

// CREAR UN RETO — Figma S7, botón `19150:7777`.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL BOTÓN ESTABA DIBUJADO Y NO CREABA NADA
//
// El nodo pone «Crear un reto» en la cabecera y ahí se acaba: no dibuja el formulario. Así
// que el formulario es una decisión, y la decisión es pedir LO MÍNIMO con lo que un reto se
// sostiene —cómo se llama, con qué se mide, cuánto y hasta cuándo—, más la recompensa, que
// es opcional. Todo lo demás (participantes, avance, puesto) lo pone el servidor: pedirlo
// aquí sería pedirle a quien crea el reto que se invente su propio estado.
//
// LA UNIDAD NO SE ESCRIBE, SE DEDUCE DE LA MÉTRICA. Un campo libre de unidad es cómo se
// acaba con un reto en «kms», otro en «Km» y otro en «kilometros», y con tres retos que no
// se pueden comparar. La métrica manda: distancia en km, desnivel en m+, días y sesiones a
// pelo. Lo que se manda al servidor son SIEMPRE metros o minutos, que es lo que dice el
// contrato; la conversión pasa aquí y se ve escrita debajo del campo.

import { Icon } from '@/components/ui/icon';
import { Button, Input, Label, Text } from '@/shared/ui';
import { useEffect, useRef, useState } from 'react';
import type { ChallengeMetric, CreateChallengeInput } from '../api/contracts/challenges.contract';

/** Qué se escribe y en qué se convierte, por métrica. */
interface ConfigDeMetrica {
  clave: ChallengeMetric;
  rotulo: string;
  unidadQueSeEscribe: string;
  /** La unidad del contrato, que es la que viaja. */
  unidadDelContrato: string;
  factor: number;
}

/** La de por defecto, y la que se usa si llegara una métrica desconocida. */
const DISTANCIA: ConfigDeMetrica = {
  clave: 'distance',
  rotulo: 'Distancia',
  unidadQueSeEscribe: 'km',
  unidadDelContrato: 'm',
  factor: 1000,
};

const METRICAS: ConfigDeMetrica[] = [
  DISTANCIA,
  {
    clave: 'elevation',
    rotulo: 'Desnivel',
    unidadQueSeEscribe: 'm+',
    unidadDelContrato: 'm',
    factor: 1,
  },
  {
    clave: 'duration',
    rotulo: 'Tiempo',
    unidadQueSeEscribe: 'horas',
    unidadDelContrato: 'min',
    factor: 60,
  },
  {
    clave: 'sessions',
    rotulo: 'Sesiones',
    unidadQueSeEscribe: 'sesiones',
    unidadDelContrato: 'sesiones',
    factor: 1,
  },
];

export interface ModalCrearRetoProps {
  guardando: boolean;
  onCerrar: () => void;
  onCrear: (input: CreateChallengeInput) => void;
}

export function ModalCrearReto({ guardando, onCerrar, onCrear }: ModalCrearRetoProps) {
  const [nombre, setNombre] = useState('');
  const [metrica, setMetrica] = useState<ChallengeMetric>('distance');
  const [meta, setMeta] = useState('');
  const [fin, setFin] = useState(dentroDe(30));
  const [premio, setPremio] = useState('');
  const cajaRef = useRef<HTMLDivElement>(null);

  // ESC cierra y el foco entra. Sin esto el diálogo se abre y el teclado se queda fuera.
  useEffect(() => {
    cajaRef.current?.focus();
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [onCerrar]);

  const config = METRICAS.find((m) => m.clave === metrica) ?? DISTANCIA;
  const metaNumero = Number(meta.replace(',', '.'));
  const metaValida = Number.isFinite(metaNumero) && metaNumero > 0;
  const finValido = fin.length === 10 && new Date(fin).getTime() > Date.now();
  const listo = nombre.trim().length > 0 && metaValida && finValido;

  const enviar = () => {
    if (!listo || guardando) return;
    onCrear({
      name: nombre.trim(),
      metric: metrica,
      goal: Math.round(metaNumero * config.factor),
      unit: config.unidadDelContrato,
      // El plazo acaba al final del día elegido, no a las 00:00 de ese día.
      endAtUtc: new Date(`${fin}T23:59:59Z`).toISOString(),
      reward: premio.trim() ? premio.trim() : null,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 px-4 py-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="crear-reto-titulo"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onCerrar();
      }}
    >
      <div
        ref={cajaRef}
        tabIndex={-1}
        data-component-id="CMP-S7-CrearReto"
        data-figma-frame="19150:7777"
        className="flex max-h-full w-full max-w-[520px] flex-col gap-4 overflow-y-auto rounded-[var(--radius-xl)] bg-[color:var(--color-surface)] p-5 shadow-xl outline-none"
      >
        <div className="flex items-start gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <Text
              as="h2"
              id="crear-reto-titulo"
              size="lg"
              weight="bold"
              tone="strong"
              family="display"
            >
              Crear un reto
            </Text>
            <Text as="p" size="xs" tone="muted">
              Un reto es una meta medible con fecha de fin. Quien lo crea entra dentro
              automáticamente.
            </Text>
          </div>
          <Button
            eventId="social.community.scope"
            variant="ghost"
            size="sm"
            onClick={onCerrar}
            aria-label="Cerrar"
            className="size-8 shrink-0 p-0"
          >
            <Icon name="x" size={16} />
          </Button>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="reto-nombre">Cómo se llama</Label>
          <Input
            id="reto-nombre"
            value={nombre}
            maxLength={80}
            placeholder="500 km en noviembre"
            onChange={(e) => setNombre(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="reto-metrica">Con qué se mide</Label>
          <div
            className="flex flex-wrap gap-2"
            role="group"
            id="reto-metrica"
            aria-label="Con qué se mide"
          >
            {METRICAS.map((m) => (
              <button
                key={m.clave}
                type="button"
                onClick={() => setMetrica(m.clave)}
                aria-pressed={metrica === m.clave}
                data-event-id="social.community.scope"
                className={
                  metrica === m.clave
                    ? 'inline-flex h-[28px] items-center rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] px-3 text-2xs font-bold text-[color:var(--color-on-primary)]'
                    : 'inline-flex h-[28px] items-center rounded-[var(--radius-pill)] border border-[color:var(--color-card-border)] px-3 text-2xs font-semibold text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)]'
                }
              >
                {m.rotulo}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="reto-meta">Cuánto, en {config.unidadQueSeEscribe}</Label>
            <Input
              id="reto-meta"
              inputMode="decimal"
              value={meta}
              placeholder="500"
              onChange={(e) => setMeta(e.target.value)}
            />
            {metaValida && config.factor !== 1 ? (
              <Text as="p" size="xs" tone="faint">
                Se guarda como {Math.round(metaNumero * config.factor)} {config.unidadDelContrato}
              </Text>
            ) : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="reto-fin">Hasta cuándo</Label>
            <Input id="reto-fin" type="date" value={fin} onChange={(e) => setFin(e.target.value)} />
            {!finValido ? (
              <Text as="p" size="xs" tone="faint">
                Tiene que ser una fecha futura.
              </Text>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="reto-premio">Qué se lleva quien lo termine</Label>
          <Input
            id="reto-premio"
            value={premio}
            maxLength={120}
            placeholder="Insignia de constancia"
            onChange={(e) => setPremio(e.target.value)}
          />
          <Text as="p" size="xs" tone="faint">
            Opcional. Si lo dejas vacío, el reto no promete nada.
          </Text>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button
            eventId="social.community.scope"
            variant="ghost"
            size="sm"
            onClick={onCerrar}
            className="normal-case"
          >
            Cancelar
          </Button>
          <Button
            eventId="social.challenges.join"
            size="sm"
            disabled={!listo}
            loading={guardando}
            onClick={enviar}
            className="normal-case"
          >
            Crear el reto
          </Button>
        </div>
      </div>
    </div>
  );
}

/** `yyyy-mm-dd` de dentro de N días — el valor por defecto del campo de fecha. */
function dentroDe(dias: number): string {
  const d = new Date(Date.now() + dias * 86_400_000);
  return d.toISOString().slice(0, 10);
}
