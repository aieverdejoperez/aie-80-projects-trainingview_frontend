'use client';

import { SikuCoachAssistantModal } from '@/components/coach/siku-coach-assistant-modal';
import { type CoachTemplate, TemplateLibrary, useCoachTemplatesQuery } from '@/features/coach';
import { ContextSwitcher } from '@/features/identity';
import Link from 'next/link';
import { useState } from 'react';

export default function CoachTemplatesPage() {
  const { data: templatesData, isLoading } = useCoachTemplatesQuery();
  const [isSikuModalOpen, setIsSikuModalOpen] = useState(false);
  const [customTemplates, setCustomTemplates] = useState<CoachTemplate[]>([]);

  const handleTemplateCreated = (newTmpl: CoachTemplate) => {
    setCustomTemplates((prev) => [newTmpl, ...prev]);
  };

  const allTemplates = [...customTemplates, ...(templatesData?.templates ?? [])];

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 mb-1">
              <Link href="/coach/dashboard">Entrenador</Link>
              <span>/</span>
              <span className="text-slate-400">Plantillas</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Biblioteca de Plantillas Privadas
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Guarda y reutiliza sesiones tipo y estructuras semanales para tus deportistas.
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
              <span>Generar con SIKU AI</span>
            </button>
            <ContextSwitcher />
          </div>
        </div>

        {isLoading ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-12 text-center text-slate-400">
            Cargando biblioteca de plantillas...
          </div>
        ) : (
          <TemplateLibrary templates={allTemplates} />
        )}

        <SikuCoachAssistantModal
          isOpen={isSikuModalOpen}
          onClose={() => setIsSikuModalOpen(false)}
          onTemplateCreated={handleTemplateCreated}
        />
      </div>
    </div>
  );
}
