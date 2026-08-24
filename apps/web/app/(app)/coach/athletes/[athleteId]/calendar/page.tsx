'use client';

import { Icon } from '@/components/ui/icon';
import { useCoachRosterQuery, useCoachTemplatesQuery } from '@/features/coach';
import { ContextSwitcher } from '@/features/identity';
import Link from 'next/link';
import { use, useState } from 'react';

interface AthleteCalendarPageProps {
  params: Promise<{
    athleteId: string;
  }>;
}

export default function AthleteCalendarPage({ params }: AthleteCalendarPageProps) {
  const resolvedParams = use(params);
  const athleteId = resolvedParams.athleteId;

  const { data: roster } = useCoachRosterQuery();
  const { data: templatesData } = useCoachTemplatesQuery();
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [prescribeSuccess, setPrescribeSuccess] = useState<string | null>(null);

  const athlete = roster?.athletes.find((a) => a.athleteId === athleteId) ?? {
    id: athleteId,
    athleteId: athleteId,
    displayName: 'Carlos Mendoza',
    email: 'carlos.mendoza@example.com',
    primarySport: 'Ciclismo de Ruta',
    activePlanName: 'Preparación Quebrantahuesos 2026',
    complianceStatus: 'green' as const,
    complianceRatePercentage: 94,
    lastSessionDate: '2026-08-02',
    contractStatus: 'active' as const,
  };

  // 14-day training calendar preview
  const days = [
    {
      dayNumber: 1,
      date: '01 Ago',
      title: 'Series HIIT Vo2Max',
      type: 'Prescripto',
      status: 'completed',
      compliance: 'green',
    },
    {
      dayNumber: 2,
      date: '02 Ago',
      title: 'Rodaje Z2 Recuperación',
      type: 'Prescripto',
      status: 'completed',
      compliance: 'green',
    },
    {
      dayNumber: 3,
      date: '03 Ago',
      title: 'Descanso Activo',
      type: 'Rest',
      status: 'completed',
      compliance: 'green',
    },
    {
      dayNumber: 4,
      date: '04 Ago',
      title: 'Fuerza Core Específica',
      type: 'Prescripto',
      status: 'pending',
      compliance: 'pending',
    },
    {
      dayNumber: 5,
      date: '05 Ago',
      title: 'Rodaje Z2 90 min',
      type: 'Prescripto',
      status: 'pending',
      compliance: 'pending',
    },
    {
      dayNumber: 6,
      date: '06 Ago',
      title: 'Series FTP 3x15 min',
      type: 'Prescripto',
      status: 'pending',
      compliance: 'pending',
    },
    {
      dayNumber: 7,
      date: '07 Ago',
      title: 'Tirada Larga 3h 30m',
      type: 'Prescripto',
      status: 'pending',
      compliance: 'pending',
    },
    {
      dayNumber: 8,
      date: '08 Ago',
      title: 'Descanso Total',
      type: 'Rest',
      status: 'pending',
      compliance: 'pending',
    },
    {
      dayNumber: 9,
      date: '09 Ago',
      title: 'Bloque Umbral Anaeróbico',
      type: 'Prescripto',
      status: 'pending',
      compliance: 'pending',
    },
    {
      dayNumber: 10,
      date: '10 Ago',
      title: 'Recuperación Activa 45m',
      type: 'Prescripto',
      status: 'pending',
      compliance: 'pending',
    },
    {
      dayNumber: 11,
      date: '11 Ago',
      title: 'Transición Bici-Run',
      type: 'Prescripto',
      status: 'pending',
      compliance: 'pending',
    },
    {
      dayNumber: 12,
      date: '12 Ago',
      title: 'Simulación de Competición',
      type: 'Prescripto',
      status: 'pending',
      compliance: 'pending',
    },
    {
      dayNumber: 13,
      date: '13 Ago',
      title: 'Descanso',
      type: 'Rest',
      status: 'pending',
      compliance: 'pending',
    },
    {
      dayNumber: 14,
      date: '14 Ago',
      title: 'Rodaje Z2 Tapering',
      type: 'Prescripto',
      status: 'pending',
      compliance: 'pending',
    },
  ];

  const handlePrescribeTemplate = (dayNumber: number) => {
    if (!selectedTemplateId) return;
    const template = templatesData?.templates.find((t) => t.id === selectedTemplateId);
    setPrescribeSuccess(
      `Plantilla "${template?.title ?? 'Sesión'}" prescripta para el día ${dayNumber} de Agosto.`,
    );
    setSelectedDay(null);
    setTimeout(() => setPrescribeSuccess(null), 3000);
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Breadcrumb & Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 mb-1">
              <Link href="/coach/dashboard">Entrenador</Link>
              <span>/</span>
              <Link href="/coach/athletes">Atletas</Link>
              <span>/</span>
              <span className="text-slate-400">{athlete.displayName}</span>
            </div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Calendario Prescriptivo
              </h1>
              <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-400 border border-emerald-500/20">
                {athlete.primarySport}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              Deportista: <strong className="text-slate-200">{athlete.displayName}</strong> (
              {athlete.email}) · Plan:{' '}
              <strong className="text-slate-200">{athlete.activePlanName}</strong>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <ContextSwitcher />
          </div>
        </div>

        {prescribeSuccess && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs font-bold text-emerald-400 shadow-lg">
            <Icon name="check" size={14} strokeWidth={3} className="mr-1.5 inline-block" />
            {prescribeSuccess}
          </div>
        )}

        {/* Panel de Asignación Rápida de Plantilla */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-md space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-100">
                Prescribir Sesión de Plantilla Privada
              </h3>
              <p className="text-xs text-slate-400">
                Selecciona una plantilla de tu librería para asignarla al calendario del deportista.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <select
                value={selectedTemplateId}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                className="rounded-xl border border-slate-700/80 bg-slate-950 px-3.5 py-2 text-xs text-slate-100 outline-none focus:border-emerald-500"
              >
                <option value="">-- Seleccionar Plantilla --</option>
                {templatesData?.templates.map((tmpl) => (
                  <option key={tmpl.id} value={tmpl.id}>
                    {tmpl.title} ({tmpl.durationMinutes}m - {tmpl.sessionType})
                  </option>
                ))}
              </select>
              <Link
                href="/coach/templates"
                className="text-xs font-semibold text-emerald-400 hover:text-emerald-300"
              >
                + Gestionar Plantillas
              </Link>
            </div>
          </div>
        </div>

        {/* Grid de Días de Entrenamiento */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-100">Programación Agosto 2026</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {days.map((day) => (
              <div
                key={day.dayNumber}
                className="group relative flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-4 backdrop-blur-md hover:border-slate-700 transition-all"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-400">{day.date}</span>
                    {day.status === 'completed' ? (
                      <span className="rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                        Completado
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-400">
                        Pendiente
                      </span>
                    )}
                  </div>
                  <h4 className="mt-2 text-sm font-bold text-slate-100 group-hover:text-emerald-400 transition-colors">
                    {day.title}
                  </h4>
                  <p className="mt-1 text-[11px] text-slate-400">{day.type}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedTemplateId) {
                        handlePrescribeTemplate(day.dayNumber);
                      } else {
                        setSelectedDay(day.dayNumber);
                      }
                    }}
                    className="text-xs font-semibold text-emerald-400 hover:text-emerald-300"
                  >
                    + Asignar
                  </button>
                  {selectedDay === day.dayNumber && !selectedTemplateId && (
                    <span className="text-[10px] text-amber-400 font-medium">
                      Selecciona plantilla arriba
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
