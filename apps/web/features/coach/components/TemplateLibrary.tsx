'use client';
import type { CoachTemplate } from '../api/contracts/coach.contract';

interface TemplateLibraryProps {
  templates: CoachTemplate[];
}

export function TemplateLibrary({ templates }: TemplateLibraryProps) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {templates.map((template) => (
        <div
          key={template.id}
          className="group relative flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-md hover:border-emerald-500/40 hover:bg-slate-800/40 transition-all duration-200"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400 border border-emerald-500/20">
                {template.sessionType}
              </span>
              <span className="text-xs text-slate-400 font-medium">
                {template.durationMinutes} min
              </span>
            </div>
            <h3 className="mt-3 font-bold text-slate-100 text-base group-hover:text-emerald-400 transition-colors">
              {template.title}
            </h3>
            {template.description && (
              <p className="mt-1.5 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                {template.description}
              </p>
            )}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-3">
            <span className="text-[11px] font-medium text-slate-400">
              Intensidad: <strong className="text-slate-300">{template.intensityLevel}</strong>
            </span>
            <button
              type="button"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              <span>Asignar a Atleta</span>
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
