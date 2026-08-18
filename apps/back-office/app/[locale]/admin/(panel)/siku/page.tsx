'use client';

import { SikuAgentTab } from '@/components/admin/siku/siku-agent-tab';
import { SikuAutolearningTab } from '@/components/admin/siku/siku-autolearning-tab';
import { SikuConversationsTab } from '@/components/admin/siku/siku-conversations-tab';
import { SikuMemoryTab } from '@/components/admin/siku/siku-memory-tab';
import { SikuOverviewTab } from '@/components/admin/siku/siku-overview-tab';
import { SikuProfilesTab } from '@/components/admin/siku/siku-profiles-tab';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { cn } from '@shared/utils/cn';
import { useState } from 'react';

// PAGE-R025.C09-siku — Administración del motor SIKU REAL (apps/siku-service).
//
// Sustituye al panel FE-first anterior (config ficticia de modelos/planes): ahora
// habla con los endpoints admin reales del motor vía el proxy BFF /bff-siku
// (server-side, SIKU_ADMIN_SECRET jamás en el browser). En mock, los handlers MSW
// de siku-admin.handlers.ts sirven fixtures realistas; con `siku` en
// NEXT_PUBLIC_REAL_BACKOFFICE_MODULES el panel pega al motor de verdad.
//
// 4 pestañas (client-side, sin sub-rutas — el módulo es una sola página del nav):
//   Resumen        → KPIs de hoy, presupuestos §11, kill switch REAL (siku.kill_switch)
//   Conversaciones → turnos de siku_turns con detalle (raw_request gateado, siku.read)
//   Autolearning   → feedback semanal + pattern cache con retiro (siku.write)
//   Memoria        → memoria por atleta F4 + borrado RGPD (siku.write, CRITICAL)
//   Perfiles       → configuración de chat types para unificar la llamada de Siku (siku.write)

type SikuTab = 'overview' | 'conversations' | 'autolearning' | 'memory' | 'agent' | 'profiles';

const TABS: Array<{ id: SikuTab; label: string }> = [
  { id: 'overview', label: 'Resumen' },
  { id: 'conversations', label: 'Conversaciones' },
  { id: 'autolearning', label: 'Autolearning' },
  { id: 'memory', label: 'Memoria' },
  { id: 'agent', label: 'Agente' },
  { id: 'profiles', label: 'Perfiles' },
];

export default function AdminSikuPage() {
  const { allowed, hydrated } = useRequirePermission('siku.read');
  const [tab, setTab] = useState<SikuTab>('overview');

  if (!hydrated || !allowed) {
    return (
      <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        Cargando…
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4" data-component-id="PAGE-R025.C09-siku">
      <nav
        aria-label="Secciones del panel SIKU"
        className="flex gap-1 border-b border-[color:var(--color-border-soft)]"
        data-component-id="CMP-R025.C09-SIKU-Tabs"
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            aria-current={tab === t.id ? 'page' : undefined}
            className={cn(
              'border-b-2 px-3 py-2 text-[12.5px] font-semibold transition-colors',
              tab === t.id
                ? 'border-[color:var(--color-primary)] text-[color:var(--color-text-strong)]'
                : 'border-transparent text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
            )}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {tab === 'overview' && <SikuOverviewTab />}
      {tab === 'conversations' && <SikuConversationsTab />}
      {tab === 'autolearning' && <SikuAutolearningTab />}
      {tab === 'memory' && <SikuMemoryTab />}
      {tab === 'agent' && <SikuAgentTab />}
      {tab === 'profiles' && <SikuProfilesTab />}
    </div>
  );
}
