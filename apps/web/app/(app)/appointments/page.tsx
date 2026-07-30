import { CalendarGrid } from '@/components/appointments/calendar-grid';
import { DateSelector } from '@/components/appointments/date-selector';
import { Button } from '@/components/ui/button';
import { Plus, Printer, RotateCcw, SlidersHorizontal, User } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Appointments',
};

export default function AppointmentsPage() {
  return (
    <div className="flex flex-col h-full w-full p-4 md:p-6 lg:p-8 bg-[color:var(--color-bg)]">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            className="relative h-10 px-4 rounded-[var(--radius-full)] bg-[color:var(--color-surface)]"
          >
            <User className="mr-2 h-4 w-4" />
            Request Approval
            {/* Notification Badge */}
            <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white border-2 border-[color:var(--color-surface)]">
              10
            </span>
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            className="h-10 w-10 shrink-0 rounded-[var(--radius-lg)] bg-[color:var(--color-surface)]"
          >
            <RotateCcw className="h-4 w-4 text-[color:var(--color-text)]" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-10 w-10 shrink-0 rounded-[var(--radius-lg)] bg-[color:var(--color-surface)]"
          >
            <Printer className="h-4 w-4 text-[color:var(--color-text)]" />
          </Button>
          <Button
            variant="outline"
            className="h-10 rounded-[var(--radius-lg)] bg-[color:var(--color-surface)]"
          >
            <SlidersHorizontal className="mr-2 h-4 w-4 text-[color:var(--color-text-dim)]" />
            Schedule settings
          </Button>
          <Button className="h-10 rounded-[var(--radius-lg)]">
            <Plus className="mr-2 h-4 w-4" />
            New Appointment
          </Button>
        </div>
      </div>

      {/* Date Selector Row */}
      <DateSelector className="mb-4" />

      {/* Main Calendar Grid */}
      <div className="flex-1 overflow-auto">
        <div className="min-w-[800px]">
          <CalendarGrid />
        </div>
      </div>
    </div>
  );
}
