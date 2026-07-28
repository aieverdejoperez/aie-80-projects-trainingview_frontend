// figma-frame: https://www.figma.com/design/YYxnM1ZL3VM9VXW3c0NPYj/TrainingView?node-id=18927-37670&m=dev

import { Button, Heading, Icon, Text } from '@/shared/ui';
import { SeasonSelector } from '../../seasons/components/season-selector';
import type { WeeklyPlannerViewProps } from './weekly-planner-view-props';

const WEEKDAY_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

export function WeeklyPlannerView({
  currentSeasonName,
  seasons,
  nextSession,
  load,
  sessions,
  todayIndex,
  selectedSessionId,
  onSelectSession,
  onCreateSession,
  creating,
}: WeeklyPlannerViewProps) {
  return (
    <div className="flex h-full w-full flex-col overflow-y-auto pr-2 gap-6 bg-surface/50 rounded-xl">
      {/* Header (Temporada, Selectores) */}
      <div className="flex flex-row items-center justify-between">
        <SeasonSelector currentSeasonName={currentSeasonName} seasons={seasons} />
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
          <Button
            eventId="planning.session.create"
            variant="primary"
            size="sm"
            onClick={onCreateSession}
            disabled={!onCreateSession || creating}
          >
            <Icon name="plus" className="h-4 w-4 mr-2" />
            {creating ? 'Creando…' : 'Nueva sesión'}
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
            <Heading level={4}>{nextSession ? nextSession.title : 'Sin sesiones próximas'}</Heading>
            {nextSession && (
              <Text tone="muted" className="text-sm">
                {nextSession.meta}
              </Text>
            )}
          </div>
          <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center">
            <Icon name="activity" className="h-6 w-6 text-primary" />
          </div>
        </div>

        {/* Selector de días */}
        <div className="flex flex-row justify-between pt-2 border-t border-border">
          {WEEKDAY_LABELS.map((day, i) => (
            <div
              key={day}
              className={`flex flex-col items-center justify-center w-8 h-10 rounded-md ${i === todayIndex ? 'bg-primary text-primary-foreground font-bold' : 'text-muted-foreground hover:bg-muted'}`}
            >
              <Text className="text-xs">{day}</Text>
            </div>
          ))}
        </div>
      </div>

      {/* Progreso de la temporada */}
      {load && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {load.label}
            </Text>
            <div className="flex h-2 w-full bg-muted/30 rounded-full overflow-hidden mt-1">
              <div
                className="bg-primary h-full rounded-full"
                style={{ width: `${load.percent}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>{load.done}</span>
              <span>{load.hint}</span>
            </div>
          </div>
        </div>
      )}

      {/* Lista de sesiones */}
      <div className="flex flex-col gap-3 flex-1 overflow-y-auto pb-4">
        {sessions.map((session) => (
          <button
            type="button"
            key={session.id}
            onClick={() => onSelectSession?.(session.id)}
            aria-current={session.id === selectedSessionId ? 'true' : undefined}
            className={`flex flex-col p-3 border rounded-lg bg-surface text-left hover:border-primary transition-colors ${
              session.id === selectedSessionId ? 'border-primary' : 'border-border'
            }`}
          >
            <div className="flex justify-between items-center mb-2">
              <Text className="font-semibold text-sm">{session.title}</Text>
              <Text className="text-xs text-muted-foreground">{session.time}</Text>
            </div>
            <div className="flex justify-between items-center gap-2">
              <Text className="text-xs text-muted-foreground line-clamp-2">{session.detail}</Text>
              <Text className="text-xs font-medium text-muted-foreground shrink-0">
                {session.statusLabel}
              </Text>
            </div>
          </button>
        ))}
        {sessions.length === 0 && (
          <div className="flex items-center justify-center h-24 border border-dashed border-border rounded-lg text-muted-foreground text-sm">
            No hay sesiones
          </div>
        )}
      </div>
    </div>
  );
}
