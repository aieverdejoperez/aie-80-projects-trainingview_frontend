'use client';

import { SikuCoachAssistantModal } from '@/components/coach/siku-coach-assistant-modal';
import {
  type CoachTemplate,
  InviteAthleteModal,
  RosterTable,
  useCoachRosterQuery,
} from '@/features/coach';
import { ContextSwitcher } from '@/features/identity';
import Link from 'next/link';
import { useState } from 'react';

export default function CoachDashboardPage() {
  const { data: roster, isLoading, refetch } = useCoachRosterQuery();
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [isSikuModalOpen, setIsSikuModalOpen] = useState(false);

  const handleTemplateCreated = (_newTmpl: CoachTemplate) => {
    // Refresh templates or trigger notification
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Header con Context Switcher e Invitar Atleta */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Panel de Entrenador
              </h1>
              <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-400 border border-emerald-500/20">
                PRO COACH
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              Supervisión de atletas vinculados, cumplimiento de entrenamiento y prescripciones.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsSikuModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:from-emerald-400 hover:to-teal-400 transition-all shadow-md shadow-emerald-500/20"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
              <span>SIKU AI</span>
            </button>
            <button
              type="button"
              onClick={() => setIsInviteModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-800 border border-slate-700 px-4 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700 transition-all"
            >
              <svg
                className="h-4 w-4 text-emerald-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              <span>Invitar Atleta</span>
            </button>
            <ContextSwitcher />
          </div>
        </div>

        {/* Métrica KPI Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-md">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Atletas Activos
            </div>
            <div className="mt-2 text-3xl font-extrabold text-slate-100">
              {roster?.activeAthletesCount ?? 0}
            </div>
            <div className="mt-1 text-xs text-emerald-400 font-medium">100% cuota cubierta</div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-md">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Cumplimiento Medio
            </div>
            <div className="mt-2 text-3xl font-extrabold text-emerald-400">82.5%</div>
            <div className="mt-1 text-xs text-slate-400">+4.2% respecto a la semana pasada</div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-md">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Atletas que requieren atención
            </div>
            <div className="mt-2 text-3xl font-extrabold text-rose-400">1</div>
            <div className="mt-1 text-xs text-rose-400 font-medium">
              Elena Prieto (Cumplimiento &lt; 50%)
            </div>
          </div>
        </div>

        {/* Centro de Alertas de Fatiga y Cumplimiento (Bloque 3) */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-md space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 rounded-full bg-rose-500 animate-ping" />
              <h3 className="text-sm font-bold text-slate-100">
                Centro de Alertas de Fatiga y Cumplimiento
              </h3>
            </div>
            <span className="text-xs text-slate-400 font-medium">Monitoreo en tiempo real</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5">
              <div className="mt-0.5 rounded-lg bg-rose-500/20 p-1.5 text-rose-400">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-rose-300">
                    Elena Prieto · Omisión de entrenamientos
                  </span>
                  <span className="text-[10px] text-rose-400">Hace 2 horas</span>
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  Cumplimiento del 42% en los últimos 14 días. 3 sesiones no completadas
                  consecutivas.
                </p>
                <div className="mt-2 flex gap-2">
                  <Link
                    href="/coach/athletes/a1010101-0000-0000-0000-000000000004/calendar"
                    className="text-[11px] font-bold text-rose-400 hover:text-rose-300 underline"
                  >
                    Revisar Calendario &rarr;
                  </Link>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
              <div className="mt-0.5 rounded-lg bg-amber-500/20 p-1.5 text-amber-400">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-300">
                    Lucía Fernández · Alerta de Fatiga / RPE Alto
                  </span>
                  <span className="text-[10px] text-amber-400">Ayer</span>
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  Reportó RPE 9/10 en rodaje Z2 recuperación. Posible fatiga acumulada / necesidad
                  de semana de descarga.
                </p>
                <div className="mt-2 flex gap-2">
                  <Link
                    href="/coach/athletes/a1010101-0000-0000-0000-000000000002/calendar"
                    className="text-[11px] font-bold text-amber-400 hover:text-amber-300 underline"
                  >
                    Ajustar Carga &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sección de Roster de Atletas */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-100">Cartera de Deportistas</h2>
            <Link
              href="/coach/athletes"
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300"
            >
              Ver todos los atletas &rarr;
            </Link>
          </div>

          {isLoading ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-12 text-center text-slate-400">
              Cargando roster de entrenadores...
            </div>
          ) : (
            <RosterTable athletes={roster?.athletes ?? []} />
          )}
        </div>

        <InviteAthleteModal
          isOpen={isInviteModalOpen}
          onClose={() => setIsInviteModalOpen(false)}
          onSuccess={() => refetch()}
        />

        <SikuCoachAssistantModal
          isOpen={isSikuModalOpen}
          onClose={() => setIsSikuModalOpen(false)}
          onTemplateCreated={handleTemplateCreated}
        />
      </div>
    </div>
  );
}
