// figma-frame: https://www.figma.com/design/YYxnM1ZL3VM9VXW3c0NPYj/TrainingView?node-id=18927-37670&m=dev

import { Button, Heading, Icon, Text } from '@/shared/ui';
import { SeasonSelector } from '../../seasons/components/season-selector';
import type { WeeklyPlannerViewProps } from './weekly-planner-view-props';

// Datos mock de layout (hasta cablear el contrato real de sesiones semanales).
const MOCK_NEXT_SESSION = {
  sport: 'Natación',
  loadDone: '420 / 450 Uds',
  loadHint: 'al ritmo actual lo cierras el sábado',
};

export function WeeklyPlannerView({ sessions, seasonSlug }: WeeklyPlannerViewProps) {
  return (
    <div className="flex h-full w-full flex-col overflow-y-auto pr-2 gap-6 bg-surface/50 rounded-xl">
      {/* Header (Temporada, Selectores) */}
      <div className="flex flex-row items-center justify-between">
        <SeasonSelector
          currentSeasonName="TRIATLÓN 2026"
          seasons={[
            { id: '1', name: 'TRIATLÓN 2026', slug: 'triatlon-2026' },
            { id: '2', name: 'MARATÓN 2027', slug: 'maraton-2027' },
          ]}
        />
        <div className="flex gap-2">
          <Button
            eventId="planning.season.export_pdf"
            variant="secondary"
            size="sm"
            className="hidden xl:flex"
          >
            <Icon name="download" className="h-4 w-4 mr-2" />
            Descargar PDF
          </Button>
          <Button eventId="planning.session.create" variant="primary" size="sm">
            <Icon name="plus" className="h-4 w-4 mr-2" />
            Nueva sesión
          </Button>
        </div>
      </div>

      {/* Hero / Próxima sesión */}
      <div className="flex flex-col p-4 bg-muted/10 rounded-xl border border-border">
        <div className="flex justify-between mb-4">
          <div className="flex flex-col gap-1">
            <Text className="text-xs font-bold text-[color:var(--color-primary)] uppercase tracking-wider">
              PRÓXIMA SESIÓN
            </Text>
            <Heading level={4}>{MOCK_NEXT_SESSION.sport}</Heading>
            <Text tone="muted" className="text-sm">
              mañana • 07:00 • 45 min
            </Text>
          </div>
          <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center">
            <Icon name="activity" className="h-6 w-6 text-primary" />
          </div>
        </div>

        {/* Selector de días */}
        <div className="flex flex-row justify-between pt-2 border-t border-border">
          {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((day, i) => (
            <div
              key={day}
              className={`flex flex-col items-center justify-center w-8 h-10 rounded-md ${i === 3 ? 'bg-primary text-primary-foreground font-bold' : 'text-muted-foreground hover:bg-muted'}`}
            >
              <Text className="text-xs">{day}</Text>
            </div>
          ))}
        </div>
      </div>

      {/* Fase de temporada */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            FASE DE CARGA • SEMANA 3 DE 4
          </Text>
          <div className="flex h-2 w-full bg-muted/30 rounded-full overflow-hidden mt-1">
            <div className="w-3/4 bg-primary h-full rounded-full" />
          </div>
          <div className="flex justify-between text-xs text-muted-foreground mt-1">
            <span>{MOCK_NEXT_SESSION.loadDone}</span>
            <span>{MOCK_NEXT_SESSION.loadHint}</span>
          </div>
        </div>
      </div>

      {/* Lista de sesiones (mock para layout) */}
      <div className="flex flex-col gap-3 flex-1 overflow-y-auto pb-4">
        {sessions.map((session, i) => (
          <div
            key={i}
            className="flex flex-col p-3 border border-border rounded-lg bg-surface hover:border-primary cursor-pointer transition-colors"
          >
            <div className="flex justify-between items-center mb-2">
              <Text className="font-semibold text-sm">Sesión {i + 1}</Text>
              <Text className="text-xs text-muted-foreground">07:00</Text>
            </div>
            <Text className="text-xs text-muted-foreground line-clamp-2">
              Detalle de la sesión con zonas y bloques...
            </Text>
          </div>
        ))}
        {/* Placeholder si hay muy pocas */}
        {sessions.length === 0 && (
          <div className="flex items-center justify-center h-24 border border-dashed border-border rounded-lg text-muted-foreground text-sm">
            No hay sesiones
          </div>
        )}
      </div>
    </div>
  );
}
