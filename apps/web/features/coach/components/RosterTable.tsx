'use client';
import Link from 'next/link';
import type { CoachAthlete } from '../api/contracts/coach.contract';
import { TrafficLightBadge } from './TrafficLightBadge';

interface RosterTableProps {
  athletes: CoachAthlete[];
}

export function RosterTable({ athletes }: RosterTableProps) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur-md">
      <table className="w-full text-left text-sm text-slate-300">
        <thead className="border-b border-slate-800 bg-slate-900/80 text-xs uppercase text-slate-400">
          <tr>
            <th scope="col" className="px-6 py-4 font-semibold">
              Deportista
            </th>
            <th scope="col" className="px-6 py-4 font-semibold">
              Deporte Principal
            </th>
            <th scope="col" className="px-6 py-4 font-semibold">
              Plan Activo
            </th>
            <th scope="col" className="px-6 py-4 font-semibold">
              Cumplimiento (30 días)
            </th>
            <th scope="col" className="px-6 py-4 font-semibold">
              Última Sesión
            </th>
            <th scope="col" className="px-6 py-4 text-right font-semibold">
              Acciones
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/60">
          {athletes.map((athlete) => (
            <tr key={athlete.id} className="hover:bg-slate-800/40 transition-colors duration-150">
              <td className="px-6 py-4 font-medium text-white">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-sm">
                    {athlete.displayName.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="font-semibold text-slate-100">{athlete.displayName}</div>
                    <div className="text-xs text-slate-400">{athlete.email}</div>
                  </div>
                </div>
              </td>
              <td className="px-6 py-4 text-slate-300 font-medium">{athlete.primarySport}</td>
              <td className="px-6 py-4">
                <span className="rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-300 ring-1 ring-slate-700">
                  {athlete.activePlanName}
                </span>
              </td>
              <td className="px-6 py-4">
                <TrafficLightBadge
                  status={athlete.complianceStatus}
                  percentage={athlete.complianceRatePercentage}
                />
              </td>
              <td className="px-6 py-4 text-xs text-slate-400">
                {athlete.lastSessionDate || 'Sin registro'}
              </td>
              <td className="px-6 py-4 text-right">
                <Link
                  href={`/coach/athletes/${athlete.athleteId}/calendar`}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-400 ring-1 ring-emerald-500/30 hover:bg-emerald-500/20 transition-all duration-150"
                >
                  <span>Ver Calendario</span>
                  <svg
                    className="h-3.5 w-3.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
