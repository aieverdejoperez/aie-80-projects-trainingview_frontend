'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { Button, Icon, Input, Label } from '@shared/ui';
import { useState } from 'react';
import { useCreateDistributorMutation } from '../api/mutations/useCreateDistributorMutation';

export function CreateDistributorDrawer() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [licenses, setLicenses] = useState<number>(0);
  const [credentials, setCredentials] = useState<{
    email: string;
    password?: string;
  } | null>(null);

  const createMutation = useCreateDistributorMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || licenses <= 0) return;

    try {
      const response = await createMutation.mutateAsync({
        name,
        contactEmail: email,
        totalLicensesGranted: licenses,
      });

      setCredentials({
        email: email,
        password: response.initialPassword,
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleReset = () => {
    setOpen(false);
    setName('');
    setEmail('');
    setLicenses(0);
    setCredentials(null);
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button variant="primary" eventId={'backoffice.kyc.distributor.create.open'}>
          Crear Fundación / ESAL
        </Button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/30 backdrop-blur-[1px]" />
        <Dialog.Content className="fixed right-0 top-0 z-50 flex h-screen w-full max-w-[420px] flex-col bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]">
          <header className="flex items-start justify-between gap-3 border-b border-[color:var(--color-border-soft)] px-5 py-3.5">
            <Dialog.Title className="font-[family-name:var(--font-display)] text-[16px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]">
              Crear Nuevo Distribuidor
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                onClick={handleReset}
                aria-label="Cerrar"
                className="flex h-8 w-8 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-primary)]"
              >
                <Icon name="x" size={14} strokeWidth={2.25} />
              </button>
            </Dialog.Close>
          </header>

          <div className="flex-1 overflow-y-auto px-5 py-4">
            {credentials ? (
              <div className="flex flex-col gap-4">
                <div className="rounded-md bg-green-50 p-4 border border-green-200">
                  <h3 className="text-sm font-medium text-green-800">
                    ¡Distribuidor creado con éxito!
                  </h3>
                  <div className="mt-2 text-sm text-green-700">
                    <p>
                      Por favor, copia las credenciales y envíalas a la fundación de forma segura.
                    </p>
                    <div className="mt-3 p-3 bg-white rounded border border-green-100 font-mono text-xs break-all">
                      <p>
                        <strong>Email:</strong> {credentials.email}
                      </p>
                      <p>
                        <strong>Contraseña temporal:</strong>{' '}
                        {credentials.password || '(Solo se mostró una vez)'}
                      </p>
                    </div>
                  </div>
                </div>
                <Button
                  onClick={handleReset}
                  variant="ghost"
                  className="w-full"
                  eventId={'backoffice.kyc.distributor.create.close'}
                >
                  Cerrar
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="name">Nombre de la Fundación</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Fundación Johan Cruyff"
                    required
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="email">Email de Contacto</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@fundacion.org"
                    required
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="licenses">Licencias Asignadas (Cupo)</Label>
                  <Input
                    id="licenses"
                    type="number"
                    min="1"
                    value={licenses || ''}
                    onChange={(e) => setLicenses(Number.parseInt(e.target.value) || 0)}
                    placeholder="Cantidad de licencias"
                    required
                  />
                </div>

                <div className="mt-4 flex justify-end gap-3">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleReset}
                    eventId={'backoffice.kyc.distributor.create.cancel'}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={createMutation.isPending}
                    eventId={'backoffice.kyc.distributor.create.submit'}
                  >
                    {createMutation.isPending ? 'Creando...' : 'Crear y Generar Clave'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
