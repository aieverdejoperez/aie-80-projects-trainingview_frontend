'use client';

// client-form-modal.tsx — alta de un cliente. R030.
//
// «Nuevo cliente» era un botón que emitía su analítica y no llevaba a ninguna parte: no se
// podía dar de alta a nadie desde la aplicación. Este es ese formulario, y es
// deliberadamente CORTO.
//
// POR QUÉ PIDE SÓLO NOMBRE Y CORREO
//
// La tentación es pedir aquí el plan, el estado y hasta el valor del cliente, porque son las
// columnas que la tabla enseña. Sería un error: casi todo eso no se teclea, se DERIVA.
//
// · El ESTADO no se elige: todo cliente nace `lead`. `activo` es la consecuencia de tener un
//   servicio contratado, no una casilla; si se pudiera marcar aquí, el embudo contaría un
//   cliente activo que aporta 0 € al MRR y las dos cifras que el coach mira juntas dejarían
//   de cuadrar el primer día. El razonamiento completo está en la cabecera del contrato.
// · El PLAN y el LTV salen de sus suscripciones y sus facturas. Un LTV tecleado sería dinero
//   inventado en la cifra de cartera.
//
// Por eso el formulario termina diciendo qué pasa DESPUÉS: se le contrata un servicio desde
// su ficha, y ahí es donde deja de ser un contacto y pasa a ser un cliente que paga.

import { BUSINESS_DICTIONARIES, type BusinessDict } from '@/lib/i18n/dictionaries/business';
import { useDict } from '@/lib/i18n/provider';
import { BloqueDeFormulario, Button } from '@/shared/ui';
import { useEffect, useState } from 'react';
import { Field, FormModal, FormNotice, fieldInputClass } from '../../ui/form-modal';

type ClientsDict = BusinessDict['clients'];

/** Validación de correo del lado del cliente: la misma forma que exige el schema Zod. */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ClientFormSubmit {
  name: string;
  email: string;
  invite: boolean;
}

export interface ClientFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  submitting: boolean;
  /** `true` cuando el último envío falló por algo que no es el correo repetido. */
  submitError: boolean;
  /** `true` cuando el backend respondió 409: ya hay un cliente con ese correo. */
  emailTaken: boolean;
  onSubmit: (draft: ClientFormSubmit) => void;
}

export function ClientFormModal({
  open,
  onOpenChange,
  submitting,
  submitError,
  emailTaken,
  onSubmit,
}: ClientFormModalProps) {
  const t = useDict(BUSINESS_DICTIONARIES).clients;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [invite, setInvite] = useState(true);

  // Al abrir se limpia: si no, la segunda alta arrastra el correo de la primera y se
  // dispara un 409 que parece un fallo del sistema y es un fallo del formulario.
  useEffect(() => {
    if (!open) return;
    setName('');
    setEmail('');
    setInvite(true);
  }, [open]);

  const emailValid = EMAIL_RE.test(email.trim());
  const valid = name.trim() !== '' && emailValid;

  const submit = () => {
    if (!valid || submitting) return;
    onSubmit({ name: name.trim(), email: email.trim().toLowerCase(), invite });
  };

  return (
    <FormModal
      open={open}
      onOpenChange={onOpenChange}
      componentId="CMP-R030-ClientFormModal"
      title={t.form_title}
      closeLabel={t.form_close}
      width={520}
      footer={
        <>
          <span className="mr-auto text-2xs text-[color:var(--color-text-muted)]">
            {t.form_born_lead}
          </span>
          <Button
            eventId="business.clients.form.cancel"
            variant="secondary"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            {t.form_cancel}
          </Button>
          <Button
            eventId="business.clients.create"
            variant="primary"
            size="sm"
            disabled={!valid}
            loading={submitting}
            onClick={submit}
          >
            {t.form_create}
          </Button>
        </>
      }
    >
      <BloqueDeFormulario titulo="Quién es">
        <Field label={t.form_name}>
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t.form_name_placeholder}
            className={fieldInputClass}
          />
        </Field>

        <Field
          label={t.form_email}
          hint={
            // El correo es la identidad del cliente: es por donde le llega la invitación y por
            // donde se le mandan las facturas. Un dedazo aquí no se nota hasta que algo no
            // llega, así que el aviso sale mientras se escribe y no al pulsar Crear.
            email.trim() !== '' && !emailValid ? t.form_email_invalid : t.form_email_hint
          }
        >
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={t.form_email_placeholder}
            aria-invalid={email.trim() !== '' && !emailValid}
            className={fieldInputClass}
          />
        </Field>

        {emailTaken && <FormNotice tone="danger">{t.form_email_taken}</FormNotice>}
      </BloqueDeFormulario>

      {/* Invitar o no es lo ÚNICO que cambia entre un alta manual y una por invitación: en
          los dos casos el cliente existe ya y nace lead; lo que cambia es quién rellena
          la ficha. */}
      <BloqueDeFormulario
        titulo="Cómo entra"
        ayuda="Entra como contacto: pasa a ser cliente cuando le contratas un servicio."
      >
        <Field label={t.form_invite}>
          <label className="flex cursor-pointer items-start gap-2.5 rounded-[var(--radius-md)] border border-[color:var(--color-border)] px-3.5 py-2.5">
            <input
              type="checkbox"
              checked={invite}
              data-event-id="business.clients.form.invite"
              onChange={(event) => setInvite(event.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-[color:var(--color-primary)]"
            />
            <span className="flex flex-col gap-0.5">
              <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
                {t.form_invite_label}
              </span>
              <span className="text-2xs leading-relaxed text-[color:var(--color-text-muted)]">
                {invite ? t.form_invite_on : t.form_invite_off}
              </span>
            </span>
          </label>
        </Field>

        {/* Qué pasa después: sin esto, el coach crea el contacto y se queda mirando una fila
          en gris sin saber que el paso que le falta está en la ficha. */}
        <FormNotice>{t.form_next_step}</FormNotice>
      </BloqueDeFormulario>

      {submitError && <FormNotice tone="danger">{t.form_error}</FormNotice>}
    </FormModal>
  );
}
