'use client';

// Pestaña MATERIAL del detalle de sesión — "qué me llevo".
//
// Es una LISTA DE COMPROBACIÓN antes de salir, no un catálogo. De ahí las tres
// decisiones que la ordenan:
//
//  1. Lo que falta va ARRIBA A LA DERECHA, con nombre y todo. Una lista de diez
//     cosas con ocho tildadas obliga a repasarla entera para ver qué queda; el
//     resumen lo dice de un vistazo, que es justo para lo que se abre esto.
//  2. La CANTIDAD es un número con − y +, no el texto "×3". Llevar cuatro geles en
//     vez de tres es la corrección más habitual y antes no había forma de hacerla.
//  3. Añadir material abre un panel EN LA MISMA COLUMNA, no un modal encima. Esto ya
//     vive dentro del modal de la sesión: un segundo diálogo taparía la lista justo
//     cuando quieres ver dónde ha caído lo que acabas de añadir.
//
// De dónde sale cada cosa se dice con la chapa: `SIKU` lo propuso el asistente,
// `sesión` viene del plan y `extra` lo has puesto tú. Y sólo lo tuyo se puede borrar:
// lo que propone el plan no se elimina, se desmarca — si desapareciera, la próxima
// vez que abras la sesión no sabrías que alguna vez estuvo.
//
// ESTADO LOCAL a propósito. No hay endpoint de material (ninguna de las ocho pestañas
// de este modal lo tiene) e inventarle uno a ésta sola dejaría la mitad del modal
// hablando con un backend y la otra mitad no. Lo que se marca aquí se pierde al
// cerrar; cuando exista `GET/PATCH activities/{id}/material`, la sustitución es el
// `useState` de abajo y nada más.

import { Button, Input } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import {
  Battery,
  CheckCircle2,
  Circle,
  Compass,
  Droplet,
  Flag,
  Flame,
  Gauge,
  Minus,
  Package,
  Plus,
  Settings,
  Shirt,
  Sun,
  Thermometer,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { type ComponentType, useMemo, useState } from 'react';

// ─── Modelo ──────────────────────────────────────────────────────────────────

type MaterialCategory = 'nutricion' | 'mecanica' | 'condiciones';

/** De dónde sale la pieza. Manda en qué chapa lleva y en si se puede borrar. */
type MaterialSource = 'session' | 'siku' | 'extra';

type MaterialIconKey = keyof typeof MATERIAL_ICONS;

interface MaterialItem {
  id: string;
  category: MaterialCategory;
  name: string;
  /** Por qué lo llevas: "1 cada 45 min", "viento NE de cara a la vuelta". */
  note: string;
  /** Unidades. NÚMERO, no "×3": es lo que permite que − y + hagan algo. */
  qty: number;
  source: MaterialSource;
  ready: boolean;
  icon: MaterialIconKey;
}

const MATERIAL_ICONS = {
  droplet: Droplet,
  zap: Zap,
  flame: Flame,
  compass: Compass,
  gauge: Gauge,
  wrench: Wrench,
  flag: Flag,
  sun: Sun,
  package: Package,
  shirt: Shirt,
  battery: Battery,
  thermometer: Thermometer,
} satisfies Record<string, ComponentType<{ size?: number; className?: string }>>;

const CATEGORIES: ReadonlyArray<{
  id: MaterialCategory;
  label: string;
  short: string;
  icon: ComponentType<{ size?: number; className?: string }>;
}> = [
  {
    id: 'nutricion',
    label: 'Nutrición e hidratación',
    short: 'Nutrición',
    icon: Droplet,
  },
  {
    id: 'mecanica',
    label: 'Mecánica y recambios',
    short: 'Mecánica',
    icon: Settings,
  },
  {
    id: 'condiciones',
    label: 'Por las condiciones de hoy',
    short: 'Condiciones',
    icon: Flag,
  },
];

/** Icono por defecto de cada sección, para no obligar a elegir uno al añadir. */
const DEFAULT_ICON: Record<MaterialCategory, MaterialIconKey> = {
  nutricion: 'droplet',
  mecanica: 'wrench',
  condiciones: 'flag',
};

const SOURCE_LABEL: Record<MaterialSource, string> = {
  siku: 'SIKU',
  session: 'sesión',
  extra: 'extra',
};

const INITIAL_ITEMS: MaterialItem[] = [
  {
    id: 'mat-1',
    category: 'nutricion',
    name: 'Bidón 750 ml · agua',
    note: 'hidratación base',
    qty: 1,
    source: 'session',
    ready: true,
    icon: 'droplet',
  },
  {
    id: 'mat-2',
    category: 'nutricion',
    name: 'Bidón 750 ml · electrolitos',
    note: 'sales para 2:40 de salida',
    qty: 1,
    source: 'session',
    ready: true,
    icon: 'droplet',
  },
  {
    id: 'mat-3',
    category: 'nutricion',
    name: 'Gel energético · 40 g CH',
    note: '1 cada 45 min',
    qty: 3,
    source: 'siku',
    ready: true,
    icon: 'zap',
  },
  {
    id: 'mat-4',
    category: 'nutricion',
    name: 'Barrita energética',
    note: 'en la primera mitad',
    qty: 2,
    source: 'session',
    ready: true,
    icon: 'flame',
  },
  {
    id: 'mat-5',
    category: 'mecanica',
    name: 'Cámara de recambio 700×28',
    note: 'obligatorio en salidas de más de 2 h',
    qty: 2,
    source: 'session',
    ready: true,
    icon: 'compass',
  },
  {
    id: 'mat-6',
    category: 'mecanica',
    name: 'Inflador CO₂ + bomba mini',
    note: 'salida grupal',
    qty: 1,
    source: 'session',
    ready: true,
    icon: 'gauge',
  },
  {
    id: 'mat-7',
    category: 'mecanica',
    name: 'Multiherramienta',
    note: 'con tronchacadenas',
    qty: 1,
    source: 'siku',
    ready: true,
    icon: 'wrench',
  },
  {
    id: 'mat-8',
    category: 'mecanica',
    name: 'Desmontables',
    note: '',
    qty: 2,
    source: 'session',
    ready: false,
    icon: 'package',
  },
  {
    id: 'mat-9',
    category: 'condiciones',
    name: 'Cortavientos plegable',
    note: 'viento NE 14 km/h de cara a la vuelta',
    qty: 1,
    source: 'siku',
    ready: false,
    icon: 'shirt',
  },
  {
    id: 'mat-10',
    category: 'condiciones',
    name: 'Gafas + crema solar',
    note: 'despejado · 16,1 °C',
    qty: 1,
    source: 'session',
    ready: true,
    icon: 'sun',
  },
];

// ─── Pestaña ─────────────────────────────────────────────────────────────────

export function SessionDetailMaterialTab() {
  const [items, setItems] = useState<MaterialItem[]>(INITIAL_ITEMS);
  const [adding, setAdding] = useState(false);

  const pending = useMemo(() => items.filter((i) => !i.ready), [items]);
  const readyCount = items.length - pending.length;

  const toggle = (id: string) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ready: !i.ready } : i)));

  // Nunca baja de 1: "llevo cero desmontables" es quitarlo de la lista, no una
  // cantidad. Para eso está desmarcarlo (o borrarlo, si es tuyo).
  const changeQty = (id: string, delta: number) =>
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, qty: Math.max(1, i.qty + delta) } : i)),
    );

  const remove = (id: string) => setItems((prev) => prev.filter((i) => i.id !== id));

  const markAllReady = () => setItems((prev) => prev.map((i) => ({ ...i, ready: true })));

  const addItem = (draft: Omit<MaterialItem, 'id' | 'source'>) => {
    setItems((prev) => [
      ...prev,
      { ...draft, id: `mat-extra-${Date.now()}`, source: 'extra' as const },
    ]);
    setAdding(false);
  };

  return (
    <div
      className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_360px]"
      data-component-id="CMP-SessionDetailMaterialTab"
    >
      {/* ── Lista ── */}
      <div className="flex flex-col gap-6">
        {CATEGORIES.map((category) => {
          const list = items.filter((i) => i.category === category.id);
          if (list.length === 0) return null;
          return (
            <MaterialSection
              key={category.id}
              label={category.label}
              icon={category.icon}
              items={list}
              onToggle={toggle}
              onChangeQty={changeQty}
              onRemove={remove}
            />
          );
        })}
      </div>

      {/* ── Estado y acciones ── */}
      <div className="flex flex-col gap-4">
        <ReadyPanel total={items.length} ready={readyCount} pending={pending} />

        <Button
          eventId="planning.calendar.session_detail.material_ready_all"
          variant="primary"
          size="md"
          disabled={pending.length === 0}
          onClick={markAllReady}
          className="flex items-center justify-center gap-2 rounded-full border-0 bg-[color:var(--color-accent)] py-3 text-xs font-black text-[color:var(--color-on-primary)] shadow-xs"
        >
          <CheckCircle2 size={16} />
          {pending.length === 0 ? 'Todo preparado' : 'Marcar todo preparado'}
        </Button>

        {adding ? (
          <AddMaterialForm onCancel={() => setAdding(false)} onSubmit={addItem} />
        ) : (
          <Button
            eventId="planning.calendar.session_detail.material_add_open"
            variant="ghost"
            size="md"
            onClick={() => setAdding(true)}
            className="flex items-center justify-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] py-3 text-xs font-extrabold text-[color:var(--color-text-strong)] shadow-xs hover:bg-[color:var(--color-surface-muted)]"
          >
            <Plus size={16} /> Añadir material extra
          </Button>
        )}
      </div>
    </div>
  );
}

// ─── Sección ─────────────────────────────────────────────────────────────────

function MaterialSection({
  label,
  icon: SectionIcon,
  items,
  onToggle,
  onChangeQty,
  onRemove,
}: {
  label: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  items: MaterialItem[];
  onToggle: (id: string) => void;
  onChangeQty: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <section className="flex flex-col gap-3.5 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
      <div className="flex items-center gap-2">
        <SectionIcon size={16} className="text-[color:var(--color-text-faint)]" />
        <h3 className="text-xs font-bold uppercase tracking-wider text-[color:var(--color-text-faint)]">
          {label}
        </h3>
      </div>

      <ul className="flex flex-col">
        {items.map((item) => (
          <MaterialRow
            key={item.id}
            item={item}
            onToggle={onToggle}
            onChangeQty={onChangeQty}
            onRemove={onRemove}
          />
        ))}
      </ul>
    </section>
  );
}

// ─── Fila ────────────────────────────────────────────────────────────────────

function MaterialRow({
  item,
  onToggle,
  onChangeQty,
  onRemove,
}: {
  item: MaterialItem;
  onToggle: (id: string) => void;
  onChangeQty: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
}) {
  const ItemIcon = MATERIAL_ICONS[item.icon];

  return (
    <li className="flex items-center gap-2 border-b border-[color:var(--color-border-soft)] py-2 last:border-b-0">
      {/*
        La marca de verificación va DELANTE y es lo que se pulsa, con la etiqueta
        dentro: así se lee "☑ Gel energético" y se llega con el tabulador. Antes el
        clic estaba en un <div> sin rol ni foco — con el teclado la lista no se podía
        marcar, que en una lista de comprobación es no poder usarla.
      */}
      <Button
        eventId="planning.calendar.session_detail.material_toggle"
        variant="ghost"
        size="md"
        role="checkbox"
        aria-checked={item.ready}
        onClick={() => onToggle(item.id)}
        eventProps={{ itemId: item.id }}
        className="h-auto min-w-0 flex-1 justify-start gap-3 rounded-2xl px-2 py-1.5 text-left font-normal"
      >
        {item.ready ? (
          <CheckCircle2 size={18} className="shrink-0 text-[color:var(--color-text-strong)]" />
        ) : (
          <Circle size={18} className="shrink-0 text-[color:var(--color-border)]" />
        )}
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
          <ItemIcon size={16} />
        </span>
        <span className="flex min-w-0 flex-col">
          <span
            className={cn(
              'truncate text-xs font-bold',
              item.ready
                ? 'text-[color:var(--color-text-strong)]'
                : 'text-[color:var(--color-text-muted)]',
            )}
          >
            {item.name}
          </span>
          {item.note && (
            <span className="truncate text-xs font-semibold text-[color:var(--color-text-faint)]">
              {item.note}
            </span>
          )}
        </span>
      </Button>

      <QuantityStepper item={item} onChangeQty={onChangeQty} />

      <span
        className={cn(
          'shrink-0 rounded-full px-2.5 py-0.5 text-xs font-extrabold',
          item.source === 'siku'
            ? 'bg-[color:var(--color-accent)] text-[color:var(--color-on-primary)]'
            : 'border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]',
        )}
      >
        {SOURCE_LABEL[item.source]}
      </span>

      {/* Sólo se borra lo que has puesto tú. Lo que propone el plan se DESMARCA: si
          desapareciera, al volver a abrir la sesión no sabrías que estuvo. */}
      {item.source === 'extra' && (
        <Button
          eventId="planning.calendar.session_detail.material_remove"
          variant="ghost"
          size="sm"
          aria-label={`Quitar ${item.name}`}
          onClick={() => onRemove(item.id)}
          className="size-7 shrink-0 rounded-full p-0 text-[color:var(--color-text-faint)] hover:text-[color:var(--color-danger)]"
        >
          <X size={14} />
        </Button>
      )}
    </li>
  );
}

function QuantityStepper({
  item,
  onChangeQty,
}: {
  item: MaterialItem;
  onChangeQty: (id: string, delta: number) => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-0.5 rounded-full border border-[color:var(--color-border-soft)] px-0.5">
      <Button
        eventId="planning.calendar.session_detail.material_qty"
        variant="ghost"
        size="sm"
        disabled={item.qty <= 1}
        aria-label={`Quitar una unidad de ${item.name}`}
        onClick={() => onChangeQty(item.id, -1)}
        className="size-6 rounded-full p-0 text-[color:var(--color-text-muted)]"
      >
        <Minus size={12} />
      </Button>
      <span className="min-w-6 text-center text-xs font-bold tabular-nums text-[color:var(--color-text-strong)]">
        ×{item.qty}
      </span>
      <Button
        eventId="planning.calendar.session_detail.material_qty"
        variant="ghost"
        size="sm"
        aria-label={`Añadir una unidad de ${item.name}`}
        onClick={() => onChangeQty(item.id, 1)}
        className="size-6 rounded-full p-0 text-[color:var(--color-text-muted)]"
      >
        <Plus size={12} />
      </Button>
    </div>
  );
}

// ─── Resumen ─────────────────────────────────────────────────────────────────

/**
 * "8 de 10 preparados" y, sobre todo, QUÉ falta por nombre. Ése es el resultado que
 * se viene a buscar: con la lista tildada al 80 %, lo único que importa son las dos
 * cosas que no lo están.
 */
function ReadyPanel({
  total,
  ready,
  pending,
}: {
  total: number;
  ready: number;
  pending: MaterialItem[];
}) {
  const percent = total === 0 ? 0 : Math.round((ready / total) * 100);
  const done = pending.length === 0;

  return (
    <div className="flex flex-col gap-3 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-[color:var(--color-text-faint)]">
          Preparado
        </span>
        <span className="text-xs font-black tabular-nums text-[color:var(--color-text-strong)]">
          {ready} de {total}
        </span>
      </div>

      <div
        role="img"
        aria-label={`${percent}% preparado`}
        className="h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]"
      >
        <span
          className="block h-full rounded-full bg-[color:var(--color-text-strong)]"
          style={{ width: `${percent}%` }}
        />
      </div>

      {done ? (
        <p className="flex items-center gap-2 text-xs font-semibold text-[color:var(--color-text-muted)]">
          <CheckCircle2 size={14} className="text-[color:var(--color-text-strong)]" />
          No te dejas nada.
        </p>
      ) : (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-[color:var(--color-text-muted)]">
            Te falta{pending.length === 1 ? '' : 'n'}:
          </span>
          <ul className="flex flex-col gap-1">
            {pending.map((item) => (
              <li
                key={item.id}
                className="truncate text-xs font-bold text-[color:var(--color-text-strong)]"
              >
                · {item.name}
                {item.qty > 1 && (
                  <span className="font-semibold text-[color:var(--color-text-faint)]">
                    {' '}
                    ×{item.qty}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ─── Alta de material extra ──────────────────────────────────────────────────

/**
 * Panel de alta, en la columna de acciones y no en un diálogo aparte: la lista sigue
 * a la vista mientras se rellena, y al añadir se ve dónde ha caído.
 *
 * Pide lo que hace falta para que la pieza nueva se lea IGUAL que las del plan —
 * sección, nombre, por qué lo llevas, cuántos y con qué icono— y nada más. Sin el
 * icono, todo lo añadido a mano se distinguiría a un metro por su cajita vacía.
 */
function AddMaterialForm({
  onCancel,
  onSubmit,
}: {
  onCancel: () => void;
  onSubmit: (draft: Omit<MaterialItem, 'id' | 'source'>) => void;
}) {
  const [category, setCategory] = useState<MaterialCategory>('nutricion');
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [qty, setQty] = useState(1);
  const [icon, setIcon] = useState<MaterialIconKey>(DEFAULT_ICON.nutricion);
  const [ready, setReady] = useState(false);
  const [touched, setTouched] = useState(false);

  const nameError = touched && name.trim().length === 0;

  function pickCategory(next: MaterialCategory) {
    setCategory(next);
    // El icono sigue a la sección mientras no lo toques a mano: elegir "Mecánica" y
    // que se quede la gota de agua es el error que nadie corrige.
    setIcon(DEFAULT_ICON[next]);
  }

  function submit() {
    setTouched(true);
    if (name.trim().length === 0) return;
    onSubmit({
      category,
      name: name.trim(),
      note: note.trim(),
      qty,
      ready,
      icon,
    });
  }

  return (
    <div className="flex flex-col gap-4 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-[color:var(--color-text-faint)]">
          Material extra
        </span>
        <Button
          eventId="planning.calendar.session_detail.material_add_cancel"
          variant="ghost"
          size="sm"
          aria-label="Cerrar"
          onClick={onCancel}
          className="size-7 rounded-full p-0 text-[color:var(--color-text-faint)]"
        >
          <X size={14} />
        </Button>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-bold text-[color:var(--color-text-strong)]">Sección</span>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((option) => {
            const on = category === option.id;
            return (
              <Button
                key={option.id}
                eventId="planning.calendar.session_detail.material_add_open"
                variant={on ? 'primary' : 'ghost'}
                size="sm"
                role="radio"
                aria-checked={on}
                onClick={() => pickCategory(option.id)}
                className={cn(
                  'rounded-full px-3 text-xs font-bold normal-case',
                  on
                    ? 'bg-[color:var(--color-accent)] text-[color:var(--color-on-primary)]'
                    : 'border border-[color:var(--color-border)]',
                )}
              >
                {option.short}
              </Button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="material-name"
          className="text-xs font-bold text-[color:var(--color-text-strong)]"
        >
          Qué llevas
        </label>
        <Input
          id="material-name"
          value={name}
          placeholder="Chaleco reflectante"
          invalid={nameError}
          onChange={(e) => setName(e.target.value)}
        />
        {nameError && (
          <span className="text-xs font-semibold text-[color:var(--color-danger)]">
            Ponle nombre para poder reconocerlo en la lista.
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="material-note"
          className="text-xs font-bold text-[color:var(--color-text-strong)]"
        >
          Por qué lo llevas{' '}
          <span className="font-semibold text-[color:var(--color-text-faint)]">(opcional)</span>
        </label>
        <Input
          id="material-note"
          value={note}
          placeholder="Vuelta de noche"
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-bold text-[color:var(--color-text-strong)]">Icono</span>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(MATERIAL_ICONS) as MaterialIconKey[]).map((key) => {
            const OptionIcon = MATERIAL_ICONS[key];
            const on = icon === key;
            return (
              <Button
                key={key}
                eventId="planning.calendar.session_detail.material_add_open"
                variant="ghost"
                size="sm"
                role="radio"
                aria-checked={on}
                aria-label={key}
                onClick={() => setIcon(key)}
                className={cn(
                  'size-8 rounded-full border p-0',
                  on
                    ? 'border-[color:var(--color-text-strong)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]'
                    : 'border-[color:var(--color-border-soft)] text-[color:var(--color-text-faint)]',
                )}
              >
                <OptionIcon size={14} />
              </Button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-bold text-[color:var(--color-text-strong)]">Cantidad</span>
        <div className="flex items-center gap-0.5 rounded-full border border-[color:var(--color-border-soft)] px-0.5">
          <Button
            eventId="planning.calendar.session_detail.material_qty"
            variant="ghost"
            size="sm"
            disabled={qty <= 1}
            aria-label="Quitar una unidad"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="size-6 rounded-full p-0 text-[color:var(--color-text-muted)]"
          >
            <Minus size={12} />
          </Button>
          <span className="min-w-6 text-center text-xs font-bold tabular-nums text-[color:var(--color-text-strong)]">
            ×{qty}
          </span>
          <Button
            eventId="planning.calendar.session_detail.material_qty"
            variant="ghost"
            size="sm"
            aria-label="Añadir una unidad"
            onClick={() => setQty((q) => q + 1)}
            className="size-6 rounded-full p-0 text-[color:var(--color-text-muted)]"
          >
            <Plus size={12} />
          </Button>
        </div>
      </div>

      {/* Se añade SIN marcar por defecto: lo normal es apuntar lo que aún tienes que
          meter en la mochila. Marcarlo aquí ahorra el segundo clic a quien ya lo tiene. */}
      <Button
        eventId="planning.calendar.session_detail.material_toggle"
        variant="ghost"
        size="md"
        role="checkbox"
        aria-checked={ready}
        onClick={() => setReady((r) => !r)}
        className="h-auto w-full justify-start gap-2 rounded-2xl px-0 py-0 text-xs font-bold text-[color:var(--color-text-strong)]"
      >
        {ready ? (
          <CheckCircle2 size={16} className="text-[color:var(--color-text-strong)]" />
        ) : (
          <Circle size={16} className="text-[color:var(--color-border)]" />
        )}
        Ya lo tengo preparado
      </Button>

      <div className="flex gap-2">
        <Button
          eventId="planning.calendar.session_detail.material_add_cancel"
          variant="ghost"
          size="md"
          onClick={onCancel}
          className="flex-1 rounded-full border border-[color:var(--color-border)] py-3 text-xs font-extrabold"
        >
          Cancelar
        </Button>
        <Button
          eventId="planning.calendar.session_detail.material_add_submit"
          variant="primary"
          size="md"
          onClick={submit}
          className="flex-1 rounded-full border-0 bg-[color:var(--color-accent)] py-3 text-xs font-black text-[color:var(--color-on-primary)]"
        >
          Añadir
        </Button>
      </div>
    </div>
  );
}
