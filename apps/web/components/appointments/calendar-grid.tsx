'use client';

import { cn } from '@/lib/utils/cn';
import { AppointmentCard, type AppointmentColor } from './appointment-card';

// Mock Data
const PROVIDERS = [
  {
    id: 'p1',
    name: 'Amelia Rhodes',
    avatar: 'https://i.pravatar.cc/150?u=amelia',
    percentage: '78%',
  },
  {
    id: 'p2',
    name: 'Aarav Brahman',
    avatar: 'https://i.pravatar.cc/150?u=aarav',
    percentage: '65%',
  },
  {
    id: 'p3',
    name: 'Kathleen Price',
    avatar: 'https://i.pravatar.cc/150?u=kathleen',
    percentage: '43%',
  },
];

const TIME_SLOTS = [
  '9:00',
  '9:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
  '13:00',
  '13:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
];

type Appointment = {
  id: string;
  providerId: string;
  title: string;
  description: string;
  room: string;
  capacity: string;
  color: AppointmentColor;
  startRow: number;
  spanRows: number;
  isPast?: boolean;
};

const APPOINTMENTS: Appointment[] = [
  {
    id: '1',
    providerId: 'p1',
    title: 'Yoga for beginners',
    description: 'Good choice for beginners and experienced practitioners.',
    room: 'SMALL ROOM #2',
    capacity: '12 OF 20',
    color: 'orange',
    startRow: 1,
    spanRows: 2, // 9:00 - 10:00
  },
  {
    id: '2',
    providerId: 'p1',
    title: 'Yoga for beginners',
    description: 'Good choice for beginners and experienced practitioners.',
    room: 'SMALL ROOM #2',
    capacity: '18 OF 20',
    color: 'orange',
    startRow: 4,
    spanRows: 2, // 10:30 - 11:30
  },
  {
    id: '3',
    providerId: 'p1',
    title: 'Yoga for beginners',
    description: 'Good choice for beginners and experienced practitioners.',
    room: 'SMALL ROOM #2',
    capacity: '12 OF 20',
    color: 'gray',
    startRow: 7,
    spanRows: 2,
    isPast: true, // 12:00 - 13:00
  },
  {
    id: '4',
    providerId: 'p1',
    title: 'Yoga on hammocks',
    description:
      'Suitable for all levels but those new to yoga should start with Yoga on hammocks.',
    room: 'SMALL ROOM #1',
    capacity: '13 OF 20',
    color: 'blue',
    startRow: 13,
    spanRows: 2, // 15:00 - 16:00
  },
  {
    id: '5',
    providerId: 'p2',
    title: 'Meditation',
    description:
      'Meditation teaches us that taking charge of our minds is the most crucial human undertaking.',
    room: 'HALL ROOM',
    capacity: '20 OF 20',
    color: 'red',
    startRow: 3,
    spanRows: 4, // 10:00 - 12:00
  },
  {
    id: '6',
    providerId: 'p2',
    title: 'Power Flow',
    description: 'Suitable for all levels.',
    room: 'SMALL ROOM #3',
    capacity: '8 OF 20',
    color: 'green',
    startRow: 8,
    spanRows: 3, // 12:30 - 14:00
  },
  {
    id: '7',
    providerId: 'p3',
    title: 'Yoga on hammocks',
    description:
      'Suitable for all levels but those new to yoga should start with Yoga on hammocks.',
    room: 'SMALL ROOM #1',
    capacity: '15 OF 20',
    color: 'blue',
    startRow: 1,
    spanRows: 2, // 9:00 - 10:00
  },
  {
    id: '8',
    providerId: 'p3',
    title: 'Yoga for beginners',
    description: 'Short class description',
    room: 'SMALL ROOM #4',
    capacity: '12 OF 20',
    color: 'orange',
    startRow: 4,
    spanRows: 2, // 10:30 - 11:30
  },
  {
    id: '9',
    providerId: 'p3',
    title: 'Prenatal Yoga',
    description: 'Short class description',
    room: 'SMALL ROOM #3',
    capacity: '15 OF 20',
    color: 'purple',
    startRow: 7,
    spanRows: 3, // 12:00 - 13:30
  },
  {
    id: '10',
    providerId: 'p3',
    title: 'Meditation',
    description:
      'Meditation teaches us that taking charge of our minds is the most crucial human undertaking.',
    room: 'HALL ROOM',
    capacity: '26 OF 30',
    color: 'red',
    startRow: 12,
    spanRows: 3, // 14:30 - 16:00
  },
];

import { useEffect, useState } from 'react';

export function CalendarGrid() {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Calculate top offset for current time line
  // Calendar starts at 9:00. 30 minutes = 60px -> 1 min = 2px.
  const hours = currentTime.getHours();
  const minutes = currentTime.getMinutes();
  const minutesFrom9 = (hours - 9) * 60 + minutes;
  const showTimeIndicator = hours >= 9 && hours < 17;
  const timeTopPx = minutesFrom9 * 2;
  const timeString = currentTime.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="flex flex-col mt-4 bg-[color:var(--color-surface)] border border-[color:var(--color-border)] rounded-[var(--radius-lg)] overflow-hidden shadow-sm">
      {/* Header Row */}
      <div className="grid grid-cols-[60px_1fr_1fr_1fr] border-b border-[color:var(--color-border)] bg-[color:var(--color-surface-hover)]">
        <div className="border-r border-[color:var(--color-border)]" />
        {PROVIDERS.map((provider, i) => (
          <div
            key={provider.id}
            className={cn(
              'p-4 flex items-center justify-between',
              i !== PROVIDERS.length - 1 && 'border-r border-[color:var(--color-border)]',
            )}
          >
            <div className="flex items-center gap-3">
              <img
                src={provider.avatar}
                alt={provider.name}
                className="w-8 h-8 rounded-full bg-[color:var(--color-border)]"
              />
              <span className="text-sm font-medium text-[color:var(--color-text)]">
                {provider.name}
              </span>
            </div>
            <span className="text-sm font-semibold text-orange-500">{provider.percentage}</span>
          </div>
        ))}
      </div>

      {/* Grid Body */}
      <div className="flex relative">
        {/* Time Column */}
        <div className="w-[60px] shrink-0 border-r border-[color:var(--color-border)] flex flex-col relative bg-[color:var(--color-surface)] z-10">
          {TIME_SLOTS.map((time, i) => (
            <div key={time} className="h-[60px] relative">
              <span className="absolute -top-2.5 right-2 text-xs text-[color:var(--color-text-dim)] bg-[color:var(--color-surface)] px-1">
                {time}
              </span>
            </div>
          ))}

          {/* Current Time Indicator */}
          {showTimeIndicator && (
            <div
              className="absolute left-0 right-0 z-20 flex items-center"
              style={{ top: `${timeTopPx}px` }}
            >
              <span className="text-[10px] text-red-500 font-bold bg-[color:var(--color-surface)] pr-1">
                {timeString}
              </span>
              <div className="h-[1px] bg-red-500 flex-1 w-screen -mr-[100vw]" />
            </div>
          )}
        </div>

        {/* Content Area */}
        <div className="flex-1 grid grid-cols-3 relative bg-[color:var(--color-surface)]">
          {/* Background grid lines */}
          <div className="absolute inset-0 grid grid-cols-3 pointer-events-none">
            <div className="border-r border-[color:var(--color-border)]" />
            <div className="border-r border-[color:var(--color-border)]" />
            <div />
          </div>

          <div className="absolute inset-0 flex flex-col pointer-events-none">
            {TIME_SLOTS.slice(0, -1).map((_, i) => (
              <div
                key={`timeslot-divider-${TIME_SLOTS[i]}`}
                className="h-[60px] border-b border-[color:var(--color-border-dim)] border-dashed"
              />
            ))}
          </div>

          {/* Columns for Providers */}
          {PROVIDERS.map((provider, colIdx) => {
            const providerAppointments = APPOINTMENTS.filter((a) => a.providerId === provider.id);

            return (
              <div key={provider.id} className="relative z-10">
                {providerAppointments.map((apt) => {
                  // h-[60px] per slot. startRow 1 is 9:00.
                  const top = (apt.startRow - 1) * 60;
                  const height = apt.spanRows * 60;

                  return (
                    <div
                      key={apt.id}
                      className="absolute left-0 right-0 p-1"
                      style={{
                        top: `${top}px`,
                        height: `${height}px`,
                      }}
                    >
                      <AppointmentCard {...apt} />
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
