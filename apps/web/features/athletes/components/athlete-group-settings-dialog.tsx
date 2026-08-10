'use client';

// Ajustes del grupo — el segundo de los dos botones muertos de la cabecera.
//
// "Ajustes" existía, se pulsaba y no pasaba nada, porque el contrato de grupos era de
// SÓLO LECTURA: un grupo mal nombrado o abierto por error se quedaba así para siempre.
// Ahora hay `PATCH athletes/groups/{id}` y este diálogo es su única puerta.
//
// TRES DECISIONES QUE NO SON DE MAQUETACIÓN
//
// · SÓLO SE MANDA LO QUE HA CAMBIADO. El botón de guardar se apaga mientras no toques
//   nada, y el cuerpo del PATCH lleva exclusivamente los campos tocados. Reenviar el
//   objeto entero haría que dos pestañas abiertas se pisaran el ajuste que la otra
//   acaba de cambiar, sin que nadie se enterara.
// · EL DEPORTE NO ESTÁ AQUÍ, y no es un olvido. Define la unidad de volumen del grupo
//   (`volumeUnit`) y todas las cifras ya registradas: cambiarlo convertiría 420 km en
//   420 m sin avisar. Es una migración, no un campo de un formulario.
// · LA VISIBILIDAD SE EXPLICA, no se etiqueta. "Público" y "Privado" a secas no dicen
//   que uno aparece en Descubrir y el otro sólo admite invitados, y esa es justo la
//   diferencia que hay que entender antes de tocarlo.

import { ATHLETES_DICTIONARIES, type AthletesDict } from '@/lib/i18n/dictionaries/athletes';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { Globe, Lock, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  AthleteGroupDetail,
  AthleteGroupUpdate,
  GroupVisibility,
} from '../api/contracts/athletes.contract';
import { useUpdateAthleteGroupMutation } from '../api/queries';

type GDict = AthletesDict['group_detail'];

export interface AthleteGroupSettingsDialogProps {
  open: boolean;
  onClose: () => void;
  /** Grupo que se está ajustando. `null` mientras el detalle carga. */
  group: AthleteGroupDetail | null;
}

export function AthleteGroupSettingsDialog({
  open,
  onClose,
  group,
}: AthleteGroupSettingsDialogProps) {
  const t = useDict(ATHLETES_DICTIONARIES).group_detail;
  const guardar = useUpdateAthleteGroupMutation();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<GroupVisibility>('private');

  // Al abrir se recargan los valores DEL SERVIDOR. Si no, reabrir el diálogo tras una
  // edición ajena enseñaría lo que escribiste tú la vez anterior y lo guardarías encima.
  useEffect(() => {
    if (!open || !group) return;
    setName(group.name);
    setDescription(group.description ?? '');
    setVisibility(group.visibility);
    guardar.reset();
  }, [open, group, guardar.reset]);

  if (!group) return null;

  const nombreLimpio = name.trim();
  const descripcionLimpia = description.trim();
  const descripcionOriginal = group.description ?? '';

  /** Sólo lo tocado. Ver el porqué en la cabecera. */
  const patch: AthleteGroupUpdate = {
    ...(nombreLimpio && nombreLimpio !== group.name ? { name: nombreLimpio } : {}),
    ...(descripcionLimpia !== descripcionOriginal
      ? { description: descripcionLimpia || null }
      : {}),
    ...(visibility !== group.visibility ? { visibility } : {}),
  };
  const sinCambios = Object.keys(patch).length === 0;
  const nombreVacio = nombreLimpio.length === 0;

  const errorTexto = (() => {
    if (nombreVacio) return t.settings_error_name;
    if (!guardar.isError) return null;
    const status = (guardar.error as { response?: { status?: number } } | null)?.response?.status;
    if (status === 409) return t.settings_error_taken;
    if (status === 403) return t.settings_error_forbidden;
    return t.settings_error_generic;
  })();

  const enviar = () => {
    if (sinCambios || nombreVacio || guardar.isPending) return;
    guardar.mutate({ groupId: group.id, patch }, { onSuccess: onClose });
  };

  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/30 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(94vw,460px)] -translate-x-1/2 -translate-y-1/2 rounded-[18px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-lg)]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <Dialog.Title className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[color:var(--color-text-strong)]">
                {t.settings_title}
              </Dialog.Title>
              <Dialog.Description className="text-xs text-[color:var(--color-text-muted)]">
                {t.settings_subtitle}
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
                onChange={(e) => setName(e.target.value)}
                aria-label={t.settings_name}
                aria-invalid={nombreVacio}
                className="w-full rounded-[10px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2.5 text-sm font-semibold text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-primary)]"
              />
            </Campo>

            <Campo label={t.settings_description} hint={t.settings_description_hint}>
              <textarea
                value={description}
                maxLength={280}
                rows={3}
                onChange={(e) => setDescription(e.target.value)}
                aria-label={t.settings_description}
                className="w-full resize-none rounded-[10px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2.5 text-sm text-[color:var(--color-text-strong)] outline-none placeholder:text-[color:var(--color-label)] focus:border-[color:var(--color-primary)]"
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
              data-event-id="athletes.group.settings.cancel"
              onClick={onClose}
              className="rounded-full px-3.5 py-2 text-xs font-bold text-[color:var(--color-text-muted)] transition-colors hover:text-[color:var(--color-text-strong)]"
            >
              {t.settings_cancel}
            </button>
            <button
              type="button"
              data-event-id="athletes.group.settings.save"
              onClick={enviar}
              // Guardar sin cambios mandaría un PATCH vacío, que el contrato rechaza:
              // el botón dice la verdad en vez de dejar que reviente la validación.
              disabled={sinCambios || nombreVacio || guardar.isPending}
              title={sinCambios ? t.settings_no_changes : undefined}
              className="rounded-full bg-[color:var(--color-primary)] px-4 py-2.5 text-xs font-bold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {guardar.isPending ? t.settings_saving : t.settings_save}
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
      <span className="font-mono text-3xs font-bold uppercase tracking-widest text-[color:var(--color-label)]">
        {label}
      </span>
      {children}
      {hint && <span className="text-2xs text-[color:var(--color-text-muted)]">{hint}</span>}
    </label>
  );
}

/** Opción de visibilidad. Se marca con el BORDE, igual que el destino de la invitación. */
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
      aria-label={`${titulo}: ${hint}`}
      className={cn(
        'flex flex-col items-start gap-1 rounded-[10px] border px-3 py-2 text-left transition-colors',
        activo
          ? 'border-[color:var(--color-text-strong)] bg-[color:var(--color-surface-inset)]'
          : 'border-[color:var(--color-border)] hover:border-[color:var(--color-label)]',
      )}
    >
      <span className="flex items-center gap-1.5 text-xs font-bold text-[color:var(--color-text-strong)]">
        <Icon size={13} strokeWidth={2} />
        {titulo}
      </span>
      <span className="text-2xs text-[color:var(--color-text-muted)]">{hint}</span>
    </button>
  );
}
