import { cn } from '@/lib/utils/cn';
import { Icon } from '@/shared/ui';
import { Trash2 } from 'lucide-react';
import { cloneElement, isValidElement, useEffect, useState } from 'react';
import type { ActivityVisibilityResponse } from '../../api/contracts/activity-visibility.contract';
import { DayDetail, SessionRow } from '../programming-day-detail';
import { DayBarsChart } from '../programming-header';
import type { ProgrammingDayDetailVM, ProgrammingDaySessionVM } from '../programming-view-props';
import { ProgrammingSidebarActivity } from './programming-sidebar-activity';

interface ProgrammingSidebarProps {
  dayDetail: ProgrammingDayDetailVM | null;
  dayLoading: boolean;
  openedSessionId?: string | null;
  selectedActivityId?: string | null;
  selectedSessionDetail: ProgrammingDaySessionVM | null | undefined;
  activityVisibility: ActivityVisibilityResponse | undefined;
  activityVisibilityLoading: boolean;
  activityVisibilityChanging: boolean;
  activityVisibilityError: boolean;
  t: any;
  onChangeActivityVisibility?: (v: boolean | null) => void;
  onOpenSession: (id: string) => void;
  onSelectActivity?: (id: string | null) => void;
  onCloseDayDetail?: () => void;
  onPrevPeriod: () => void;
  onNextPeriod: () => void;
  currentWeek: import('../programming-view-props').ProgrammingWeekInfo | undefined;
  sikuSlot: React.ReactNode;
  librarySlot: React.ReactNode;
  onDeleteEvent?: (id: string) => void;
  sidebarTab: 'resumen' | 'siku' | 'biblioteca';
  setSidebarTab: (tab: 'resumen' | 'siku' | 'biblioteca') => void;
  showResumen: boolean;
}

export function ProgrammingSidebar({
  dayDetail,
  dayLoading,
  openedSessionId,
  selectedActivityId,
  selectedSessionDetail,
  activityVisibility,
  activityVisibilityLoading,
  activityVisibilityChanging,
  activityVisibilityError,
  t,
  onChangeActivityVisibility,
  onOpenSession,
  onSelectActivity,
  onCloseDayDetail,
  onPrevPeriod,
  onNextPeriod,
  currentWeek,
  sikuSlot,
  librarySlot,
  onDeleteEvent,
  sidebarTab,
  setSidebarTab,
  showResumen,
}: ProgrammingSidebarProps) {
  const [isDragOverSidebar, setIsDragOverSidebar] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isDeletingEffect, setIsDeletingEffect] = useState(false);

  useEffect(() => {
    const handleDragStart = () => setIsDragging(true);
    const handleDragEnd = () => {
      setIsDragging(false);
      setIsDragOverSidebar(false);
    };

    document.addEventListener('dragstart', handleDragStart);
    document.addEventListener('dragend', handleDragEnd);
    document.addEventListener('drop', handleDragEnd);
    document.addEventListener('mouseup', handleDragEnd);
    document.addEventListener('touchend', handleDragEnd);

    return () => {
      document.removeEventListener('dragstart', handleDragStart);
      document.removeEventListener('dragend', handleDragEnd);
      document.removeEventListener('drop', handleDragEnd);
      document.removeEventListener('mouseup', handleDragEnd);
      document.removeEventListener('touchend', handleDragEnd);
    };
  }, []);

  return (
    <div
      className="flex flex-col gap-4 w-full"
      style={{
        height: 'calc(100dvh - 11rem)',
        position: 'sticky',
        top: '1.5rem',
      }}
    >
      {!openedSessionId && !showResumen && (
        <div className="flex w-full rounded-lg bg-[color:var(--color-surface-muted)] p-1 text-xs font-bold text-[color:var(--color-text-soft)]">
          <button
            type="button"
            onClick={() => setSidebarTab('siku')}
            className={cn(
              'flex-1 rounded-md px-3 py-1.5 text-center transition-colors',
              sidebarTab === 'siku'
                ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-sm'
                : 'hover:text-[color:var(--color-text-strong)]',
            )}
          >
            SIKU
          </button>
          <button
            type="button"
            onClick={() => setSidebarTab('biblioteca')}
            className={cn(
              'flex-1 rounded-md px-3 py-1.5 text-center transition-colors',
              sidebarTab === 'biblioteca'
                ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-sm'
                : 'hover:text-[color:var(--color-text-strong)]',
            )}
          >
            Biblioteca
          </button>
        </div>
      )}

      <div
        onDragOver={(e) => {
          const types = Array.from(e.dataTransfer.types);
          if (types.includes('text/plain') && !types.includes('application/json')) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
          }
        }}
        onDragEnter={() => setIsDragOverSidebar(true)}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setIsDragOverSidebar(false);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOverSidebar(false);
          setIsDragging(false);
          setIsDeletingEffect(true);

          const eventId = e.dataTransfer.getData('text/plain');
          if (eventId && onDeleteEvent) {
            onDeleteEvent(eventId);
          }

          setTimeout(() => setIsDeletingEffect(false), 800);
        }}
        className={cn(
          'flex flex-col w-full flex-1 min-h-0 bg-[color:var(--color-surface)] rounded-2xl shadow-sm border border-[color:var(--color-border-soft)] relative transition-all duration-200',
          sidebarTab === 'siku' ? 'overflow-hidden' : 'p-5 overflow-y-auto',
          sidebarTab !== 'siku' && 'gap-4',
          isDragging && !isDragOverSidebar && 'border-dashed border-gray-400',
          isDragOverSidebar &&
            'border-dashed border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.15)]',
        )}
      >
        {/* Overlay de basura */}
        {(isDragging || isDragOverSidebar || isDeletingEffect) && (
          <div
            className={cn(
              'absolute inset-0 z-50 flex flex-col items-center justify-center backdrop-blur-sm rounded-2xl transition-colors duration-200 overflow-hidden',
              isDragOverSidebar || isDeletingEffect
                ? 'bg-red-500/10'
                : 'bg-[color:var(--color-surface-muted)]/80',
            )}
          >
            {isDeletingEffect && (
              <style>{`
                @keyframes fallIn {
                  0% { transform: translate(-50%, -120px) scale(1) rotate(-5deg); opacity: 1; }
                  50% { transform: translate(-50%, -60px) scale(0.8) rotate(5deg); opacity: 1; }
                  100% { transform: translate(-50%, -15px) scale(0) rotate(15deg); opacity: 0; }
                }
                .animate-fall-in { animation: fallIn 0.35s cubic-bezier(0.2, 0, 1, 1) forwards; }
                
                @keyframes trashChomp {
                  0% { transform: scale(1); }
                  20% { transform: scale(1.15) translateY(-5px); }
                  40% { transform: scale(1.05) translateY(2px); }
                  60% { transform: scale(1.1) translateY(-2px); }
                  100% { transform: scale(1) translateY(0); }
                }
                .animate-trash-chomp { animation: trashChomp 0.4s ease-out forwards; animation-delay: 0.15s; }
              `}</style>
            )}

            {isDeletingEffect && (
              <div className="absolute top-1/2 left-1/2 flex items-center justify-start px-2 gap-1.5 w-24 h-8 bg-[color:var(--color-surface)] border border-[color:var(--color-border-soft)] rounded-md shadow-md animate-fall-in z-10 origin-bottom">
                <div className="w-2 h-2 rounded-full bg-blue-500" />
                <div className="w-12 h-1.5 bg-gray-300 rounded-full" />
              </div>
            )}

            <div
              className={cn(
                'flex h-20 w-20 items-center justify-center rounded-full mb-4 shadow-sm transition-colors duration-200 relative z-20',
                isDragOverSidebar || isDeletingEffect
                  ? 'bg-red-100 text-red-600'
                  : 'bg-gray-200 text-gray-500',
                isDeletingEffect ? 'animate-trash-chomp' : '',
              )}
            >
              <Trash2 size={40} strokeWidth={1.5} />
            </div>
            <span
              className={cn(
                'text-sm font-bold uppercase tracking-wider transition-colors duration-200',
                isDragOverSidebar || isDeletingEffect ? 'text-red-600' : 'text-gray-600',
              )}
            >
              {isDeletingEffect ? 'Eliminando...' : 'Soltar para eliminar'}
            </span>
          </div>
        )}

        {sidebarTab === 'resumen' &&
          (!dayDetail && !dayLoading ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-10 px-4 text-[color:var(--color-text-soft)]">
              <Icon name="calendar" size={32} className="mb-4 opacity-50" />
              <p className="text-sm font-medium">
                Selecciona un día en el calendario para ver el resumen de la jornada.
              </p>
            </div>
          ) : (
            <>
              {selectedActivityId && selectedSessionDetail ? (
                <ProgrammingSidebarActivity
                  selectedActivityId={selectedActivityId}
                  selectedSessionDetail={selectedSessionDetail}
                  activityVisibility={activityVisibility}
                  activityVisibilityLoading={activityVisibilityLoading}
                  activityVisibilityChanging={activityVisibilityChanging}
                  activityVisibilityError={activityVisibilityError}
                  t={t}
                  onChangeActivityVisibility={onChangeActivityVisibility || (() => undefined)}
                  onOpenSession={onOpenSession}
                  onSelectActivity={onSelectActivity || (() => undefined)}
                />
              ) : (
                <div className="flex flex-col gap-6">
                  <DayDetail
                    detail={dayDetail}
                    loading={dayLoading}
                    onOpenSession={onOpenSession}
                    onCloseDayDetail={onCloseDayDetail || (() => undefined)}
                    chartSlot={
                      <DayBarsChart
                        weekDays={currentWeek?.days}
                        onPrevPeriod={onPrevPeriod}
                        onNextPeriod={onNextPeriod}
                      />
                    }
                  />
                </div>
              )}
            </>
          ))}

        {sidebarTab === 'siku' &&
          (isValidElement(sikuSlot)
            ? cloneElement(
                sikuSlot as React.ReactElement<{
                  contextElement?: React.ReactNode;
                }>,
                {
                  contextElement: selectedSessionDetail ? (
                    <div className="pointer-events-none mb-1">
                      <SessionRow session={selectedSessionDetail} onOpen={() => undefined} />
                    </div>
                  ) : undefined,
                },
              )
            : sikuSlot)}

        {sidebarTab === 'biblioteca' && librarySlot}
      </div>
    </div>
  );
}
