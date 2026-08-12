'use client';

import { InviteAthleteModal, RosterTable, useCoachRosterQuery } from '@/features/coach';
import { ContextSwitcher } from '@/features/identity';
import Link from 'next/link';
import { useState } from 'react';

export default function CoachAthletesPage() {
  const { data: roster, isLoading, refetch } = useCoachRosterQuery();
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 mb-1">
              <Link href="/coach/dashboard">Entrenador</Link>
              <span>/</span>
              <span className="text-slate-400">Atletas</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Gestión de Deportistas
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Supervisa la cartera de atletas con contrato activo en Train-Link.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsInviteModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-all shadow-md shadow-emerald-500/20"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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

        {isLoading ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-12 text-center text-slate-400">
            Cargando roster de atletas...
          </div>
        ) : (
          <RosterTable athletes={roster?.athletes ?? []} />
        )}

        <InviteAthleteModal
          isOpen={isInviteModalOpen}
          onClose={() => setIsInviteModalOpen(false)}
          onSuccess={() => refetch()}
        />
      </div>
    </div>
  );
}
