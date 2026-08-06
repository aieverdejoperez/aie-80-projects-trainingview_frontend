'use client';

import type React from 'react';
import { useState } from 'react';
import type { CoachTemplate } from '../api/contracts/coach.contract';
import { SikuChatInterface } from '@/features/siku/components/siku-chat-interface';

interface SikuCoachAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTemplateCreated?: (template: CoachTemplate) => void;
}

const QUICK_PROMPTS = [
  {
    label: '⚡ HIIT vO2Max Ciclismo',
    prompt:
      'Diseña una sesión de alta intensidad HIIT de 75 min para ciclismo de carretera enfocado a vO2Max con 5 intervalos de 3 min al 110% FTP.',
  },
  {
    label: '🏃 Plan 4 Semanas 10K Sub-40',
    prompt:
      'Genera un microciclo semanal de running para atleta avanzado buscando marca Sub-40 en 10K con 4 días de entrenamiento.',
  },
  {
    label: '🏋️ Fuerza Específica Ciclismo',
    prompt:
      'Circuito de fuerza y core para ciclistas en gimnasio de 45 minutos enfocado a potencia de cuádriceps y estabilidad lumbar.',
  },
  {
    label: '🚵 Umbral Anaeróbico Trail',
    prompt:
      'Sesión de cuestas de trail running con 6 repeticiones de 4 min en Z4 con desnivel positivo.',
  },
];

export function SikuCoachAssistantModal({
  isOpen,
  onClose,
  onTemplateCreated,
}: SikuCoachAssistantModalProps) {
  const [promptText, setPromptText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedTemplate, setGeneratedTemplate] = useState<CoachTemplate | null>(null);

  if (!isOpen) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptText) return;

    setIsGenerating(true);
    setGeneratedTemplate(null);

    // Simulate SIKU AI processing
    setTimeout(() => {
      const mockResult: CoachTemplate = {
        id: `siku-tmpl-${Date.now()}`,
        title: promptText.length > 40 ? `${promptText.substring(0, 40)}...` : promptText,
        description: `Sesión estructurada por SIKU AI. Calentamiento 15m Z1-Z2 + Bloque principal según prescripción + Enfriamiento 10m.`,
        sportCode: promptText.toLowerCase().includes('ciclismo') ? 'cycling' : 'running',
        sessionType: promptText.toLowerCase().includes('fuerza') ? 'Fuerza' : 'HIIT / vO2Max',
        durationMinutes: 60,
        intensityLevel: 'Alta',
        createdAt: new Date().toISOString().split('T')[0] ?? '2026-08-03',
      };
      setGeneratedTemplate(mockResult);
      setIsGenerating(false);
    }, 1800);
  };

  const handleSaveToLibrary = () => {
    if (generatedTemplate) {
      onTemplateCreated?.(generatedTemplate);
      onClose();
      setGeneratedTemplate(null);
      setPromptText('');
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
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20">
              SIKU
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-slate-100">SIKU AI Coach Assistant</h2>
                <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400">
                  PRO AI
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Generador inteligente de sesiones y microciclos para entrenadores.
              </p>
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

        <div className="h-[400px] mt-4">
          <SikuChatInterface mode="inline" context={{ surface: 'coach_assistant' }} />
        </div>

        {/* Live Generated Preview */}
        {generatedTemplate && (
          <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 backdrop-blur-md animate-fadeIn">
            <div className="flex items-center justify-between border-b border-emerald-500/20 pb-2">
              <span className="text-xs font-extrabold text-emerald-400 uppercase tracking-wider">
                ✓ Entrenamiento Generado por SIKU AI
              </span>
              <span className="rounded bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                {generatedTemplate.durationMinutes} min · {generatedTemplate.sessionType}
              </span>
            </div>
            <h4 className="mt-3 text-sm font-bold text-slate-100">{generatedTemplate.title}</h4>
            <p className="mt-1 text-xs text-slate-300 leading-relaxed">
              {generatedTemplate.description}
            </p>

            <div className="mt-4 flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handleSaveToLibrary}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-all shadow-md"
              >
                <span>Guardar en mi Biblioteca</span>
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
