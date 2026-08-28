'use client';

// Alta de un grupo de entrenamiento.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL AGUJERO QUE TAPA
//
// «Crear grupo» era un `<button>` SIN `onClick` y SIN `disabled`: lima macizo, en la
// cabecera, el control que más llama la atención de la pantalla… y no hacía absolutamente
// nada. El comentario de al lado lo decía —«no tiene a dónde ir: falta POST
// athletes/groups»— pero el botón seguía pintado como si funcionara, que es la peor de las
// dos opciones: un botón apagado al menos no miente.
//
// ─────────────────────────────────────────────────────────────────────────────
// DE DÓNDE SALE CADA COSA, Y QUÉ NO ESTÁ
//
//   · Nombre, descripción y visibilidad — los mismos tres campos que ya edita el diálogo
//     de ajustes (`athlete-group-settings-dialog.tsx`). A propósito: si el alta pidiera
//     campos que luego no se pueden cambiar, habría que borrar el grupo para corregirlos.
//   · Deporte — del CATÁLOGO REAL (`useSportsQuery`), nunca de una lista escrita a mano.
//     Se manda el `code`, no el GUID: el catálogo de beta se cargó por CSV y los GUID no
//     son predecibles.
//   · INVITAR GENTE NO ESTÁ AQUÍ, y no es un olvido: invitar ya tiene su propio camino
//     (`athletes/invitations`) y meterlo en el alta obliga a elegir a quién invitas antes
//     de que el grupo exista.
//
// El backend NO tiene alta de grupos: `GetAthleteGroupsComposer.cs` los fabrica con un
// hash del id del coach y no hay tabla que escribir. MSW lo sirve mientras tanto —los
// mocks son la spec ejecutable de este repo— y la petición está abierta en
// `PLAN-Y-ENCARGOS.md` §3. Lo que NO se hace es dejar el botón muerto esperando.

import * as Dialog from '@radix-ui/react-dialog';
import { Globe, Lock, X } from 'lucide-react';
import { useEffect, useState } from 'react';

import { ATHLETES_DICTIONARIES } from '@/lib/i18n/dictionaries/athletes';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { useSportsQuery } from '@/shared/sports-catalog';
import type { GroupVisibility } from '../api/contracts/athletes.contract';
import { useCrearGrupoMutation } from '../api/queries';

export interface CrearGrupoDialogProps {
  open: boolean;
  onClose: () => void;
  /** Se llama con el grupo ya creado por el servidor, para poder saltar a él. */
  onCreado?: (groupId: string) => void;
}

export function CrearGrupoDialog({ open, onClose, onCreado }: CrearGrupoDialogProps) {
  const t = useDict(ATHLETES_DICTIONARIES).groups;
  const sports = useSportsQuery();
  const crear = useCrearGrupoMutation();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [sport, setSport] = useState('');
  const [visibility, setVisibility] = useState<GroupVisibility>('private');

  // Al cerrar se vacía todo. Sin esto, abres, escribes medio nombre, cierras, y al volver
  // a abrir te encuentra el formulario a medio rellenar de la vez anterior.
  useEffect(() => {
    if (!open) {
      setName('');
      setDescription('');
      setSport('');
      setVisibility('private');
      crear.reset();
    }
  }, [open, crear.reset]);

  const nombreVacio = name.trim().length === 0;
  const sinDeporte = sport.length === 0;
  const puedeCrear = !nombreVacio && !sinDeporte && !crear.isPending;

  // El 409 del servidor es «ya tienes un grupo con ese nombre», y se dice con esas
  // palabras: un «Error 409» no le dice nada a quien acaba de escribir un nombre.
  const errorTexto = crear.isError
    ? crear.error instanceof Error && crear.error.message.includes('409')
      ? t.create_error_name_taken
      : t.create_error
    : null;

  const enviar = () => {
    if (!puedeCrear) return;
    crear.mutate(
      {
        name: name.trim(),
        sport,
        description: description.trim() || null,
        visibility,
      },
      {
        onSuccess: (grupo) => {
          onCreado?.(grupo.id);
          onClose();
        },
      },
    );
  };

  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/30 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[92vh] w-[min(94vw,460px)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-y-auto rounded-[var(--radius-xl)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-lg)]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <Dialog.Title className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[color:var(--color-text-strong)]">
                {t.create_title}
              </Dialog.Title>
              <Dialog.Description className="text-xs text-[color:var(--color-text-muted)]">
                {t.create_subtitle}
              </Dialog.Description>
            </div>
            <Dialog.Close
              aria-label={t.settings_cancel}
              className="flex size-8 shrink-0 items-center justify-center rounded-full text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]"
            >
              <X size={16} strokeWidth={2.2} />
            </Dialog.Close>
          </div>

          <div className="mt-4 flex flex-col gap-4">
            <Campo label={t.settings_name}>
              <input
                type="text"
                value={name}
                maxLength={80}
                autoFocus
                onChange={(e) => setName(e.target.value)}
                aria-label={t.settings_name}
                aria-invalid={nombreVacio}
                className="w-full rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2.5 text-sm font-semibold text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-label)]"
              />
            </Campo>

            <Campo label={t.create_sport} hint={t.create_sport_hint}>
              {/* EL CATÁLOGO PUEDE NO HABER LLEGADO, y entonces el desplegable se
							    apaga y lo dice, en vez de salir vacío como si no hubiera
							    deportes. Un selector vacío y uno que aún carga se ven igual. */}
              <select
                value={sport}
                disabled={sports.isPending || sports.isError}
                onChange={(e) => setSport(e.target.value)}
                aria-label={t.create_sport}
                aria-invalid={sinDeporte}
                className="w-full rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2.5 text-sm font-semibold text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-label)] disabled:opacity-60"
              >
                <option value="">
                  {sports.isPending
                    ? t.create_sport_loading
                    : sports.isError
                      ? t.create_sport_error
                      : t.create_sport_placeholder}
                </option>
                {(sports.data ?? [])
                  .filter((s) => s.isActive)
                  .map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name}
                    </option>
                  ))}
              </select>
            </Campo>

            <Campo label={t.settings_description} hint={t.settings_description_hint}>
              <textarea
                value={description}
                maxLength={280}
                rows={3}
                onChange={(e) => setDescription(e.target.value)}
                aria-label={t.settings_description}
                className="w-full resize-none rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2.5 text-sm text-[color:var(--color-text-strong)] outline-none placeholder:text-[color:var(--color-label)] focus:border-[color:var(--color-label)]"
              />
            </Campo>

            <Campo label={t.settings_visibility}>
              <div className="grid grid-cols-2 gap-2">
                <Opcion
                  activo={visibility === 'private'}
                  Icon={Lock}
                  titulo={t.settings_private}
                  hint={t.settings_private_hint}
                  onClick={() => setVisibility('private')}
                />
                <Opcion
                  activo={visibility === 'public'}
                  Icon={Globe}
                  titulo={t.settings_public}
                  hint={t.settings_public_hint}
                  onClick={() => setVisibility('public')}
                />
              </div>
            </Campo>

            {errorTexto && (
              <p role="alert" className="text-xs font-semibold text-[color:var(--color-danger)]">
                {errorTexto}
              </p>
            )}
          </div>

          <div className="mt-5 flex items-center justify-end gap-2">
            <button
              type="button"
              data-event-id="athletes.groups.create.cancel"
              onClick={onClose}
              className="rounded-full px-3.5 py-2 text-xs font-bold text-[color:var(--color-text-muted)] transition-colors hover:text-[color:var(--color-text-strong)]"
            >
              {t.settings_cancel}
            </button>
            <button
              type="button"
              data-event-id="athletes.groups.create.submit"
              onClick={enviar}
              disabled={!puedeCrear}
              // El botón DICE por qué está apagado. Sin el título, un control
              // deshabilitado sin explicación es indistinguible de uno roto — que es
              // justo lo que pasaba con el «Crear grupo» de la cabecera.
              title={
                nombreVacio ? t.create_needs_name : sinDeporte ? t.create_needs_sport : undefined
              }
              className="rounded-full bg-[color:var(--color-primary)] px-4 py-2.5 text-xs font-bold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {crear.isPending ? t.create_saving : t.create_submit}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Campo({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">{label}</span>
      {children}
      {hint && <span className="text-2xs text-[color:var(--color-text-muted)]">{hint}</span>}
    </label>
  );
}

function Opcion({
  activo,
  Icon,
  titulo,
  hint,
  onClick,
}: {
  activo: boolean;
  Icon: typeof Lock;
  titulo: string;
  hint: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activo}
      data-event-id="athletes.groups.create.visibility"
      className={cn(
        'flex flex-col items-start gap-1 rounded-[var(--radius-md)] border px-3 py-2.5 text-left transition-colors',
        // Lima PÁLIDO con borde lima y tinta oliva cuando está elegida: nunca lima
        // macizo, que es el relleno del botón de crear y significa otra cosa.
        activo
          ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-olive)]'
          : 'border-[color:var(--color-border)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-label)]',
      )}
    >
      <span className="flex items-center gap-1.5 text-xs font-bold">
        <Icon size={13} strokeWidth={2.2} />
        {titulo}
      </span>
      <span className="text-2xs leading-snug opacity-80">{hint}</span>
    </button>
  );
}
