'use client';

import { apiClient } from '@/lib/api/client';
import type React from 'react';
import { useState } from 'react';

interface InviteAthleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function InviteAthleteModal({ isOpen, onClose, onSuccess }: InviteAthleteModalProps) {
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      // `apiClient` y no `fetch` a pelo. La ruta escrita a mano era `/api/v1/user-relations`
      // y NO EXISTE en ninguno de los dos transportes: en modo `direct` la API vive en
      // `NEXT_PUBLIC_API_BASE_URL` y en modo `proxy` en `/bff/api/v1/*` (ver
      // `lib/api/base-url.ts`). Es decir, esta petición fallaba SIEMPRE, y por eso alguien
      // le puso encima un falso éxito. La causa no era la red: era la URL.
      await apiClient.post('user-relations', {
        json: { email, notes },
        headers: { 'X-Active-Role': 'coach' },
      });

      setSuccessMessage(`Solicitud de vinculación enviada con éxito a ${email}`);
      setEmail('');
      setNotes('');
      setTimeout(() => {
        onSuccess?.();
        onClose();
        setSuccessMessage(null);
      }, 1500);
    } catch (err) {
      // NUNCA se anuncia éxito desde aquí. Antes el `else` de un 4xx/5xx y este mismo
      // `catch` ponían «Solicitud enviada correctamente» y cerraban el modal: el usuario
      // se iba convencido de haber invitado a alguien que nunca recibió nada.
      //
      // Se distingue 4xx de lo demás porque son dos situaciones distintas para quien está
      // delante: un 4xx lo puede arreglar él (email mal escrito, ya vinculado), un 5xx o
      // un fallo de red no. Y NO se limpia el email: si hay que reintentar, que no haya
      // que volver a teclearlo.
      // Se lee el estado por FORMA y no con `instanceof HTTPError`: si acaban conviviendo
      // dos copias de ky en el grafo de módulos, el `instanceof` falla en silencio y todo
      // 4xx se degrada al mensaje genérico. Preguntar por `response.status` no depende de
      // qué copia de la clase construyó el error.
      const estado = (err as { response?: { status?: number } })?.response?.status ?? 0;
      if (estado >= 400 && estado < 500) {
        setErrorMessage(
          estado === 409
            ? `${email} ya está vinculado o tiene una invitación pendiente.`
            : `No se ha podido invitar a ${email}. Revisa que el correo sea correcto.`,
        );
      } else {
        setErrorMessage('No se ha podido enviar la invitación. Inténtalo de nuevo.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
                />
              </svg>
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">Invitar Atleta al Roster</h2>
              <p className="text-xs text-slate-400">Vínculo prescriptivo en Train-Link</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {successMessage && (
            <div
              role="status"
              className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-400"
            >
              {successMessage}
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs font-semibold text-rose-400"
            >
              {errorMessage}
            </div>
          )}

          <div>
            <label
              htmlFor="athlete-email"
              className="block text-xs font-semibold text-slate-300 mb-1.5"
            >
              Email del Deportista
            </label>
            <input
              id="athlete-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ejemplo.deportista@email.com"
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950 px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
            />
          </div>

          <div>
            <label
              htmlFor="invite-notes"
              className="block text-xs font-semibold text-slate-300 mb-1.5"
            >
              Nota Personalizada (Opcional)
            </label>
            <textarea
              id="invite-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Hola, me gustaría vincularte a mi roster de entrenamiento para enviarte la planificación..."
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950 px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all resize-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || !email}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition-all shadow-md shadow-emerald-500/20"
            >
              {loading ? 'Enviando...' : 'Enviar Invitación'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
