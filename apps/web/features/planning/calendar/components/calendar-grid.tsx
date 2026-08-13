"use client";

import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils/cn";
import { useState } from "react";
import { ActivityVisibilityControl } from "./activity-visibility-control";
// figma-frame: /season/[seasonSlug]/calendar
// calendar-view.tsx — visual PURO de la pantalla calendar (Figma node 17183-36319).
//
// Recibe CalendarViewProps y emite eventos; NO importa store ni api/ (guard B8). El diseño
// es de dos columnas: grid de MES (cabeceras L M X J V S D + celdas de día con chips de
// sesión) a la izquierda + sidebar de DETALLE del día a la derecha (sesiones, KPIs, zonas,
// estado de forma, resumen de semana). Copy por useDict, tokens var(--*), primitivas
// canónicas. Geometría/colores fieles al frame (sidebar 380px, grid 6×7, chip icono+texto).

import { PLANNING_DICTIONARIES } from "@/lib/i18n/dictionaries/planning";
import { useDict } from "@/lib/i18n/provider";
import {
	Button,
	Card,
	Heading,
	Icon,
	KpiStrip,
	SessionCard,
	SessionDayColumn,
	SportGlyph,
	TabBar,
	Text,
	tabPanelProps,
} from "@/shared/ui";
import { calendarChipToSessionCard } from "./calendar-view-props";
import type {
	CalendarDayCell,
	CalendarDayChip,
	CalendarDayDetailVM,
	CalendarDaySessionVM,
	CalendarLoadLevel,
	CalendarViewProps,
	CalendarViewTab,
} from "./calendar-view-props";

import { DayCell } from "./calendar-day-cell";

export function MonthGrid({
	grid,
	dayDetail,
	onSelectDay,
	onExpandDay,
	onCreate,
	onOpenSession,
	onMoveEvent,
	onSelectActivity,
}: {
	grid: CalendarViewProps["monthGrid"];
	dayDetail: CalendarViewProps["dayDetail"];
	onSelectDay: (dateISO: string) => void;
	onExpandDay: (dateISO: string) => void;
	onCreate: (dateISO?: string) => void;
	onOpenSession: (sessionId: string) => void;
	onMoveEvent?: (eventId: string, targetDateISO: string) => void;
	onSelectActivity?: (activityId: string) => void;
}) {
	return (
		<div className="flex flex-col w-full gap-4">
			{/* Cabecera de días (L M X J V S D) */}
			<div className="grid grid-cols-7 gap-4 mb-2">
				{grid.weekdayLabels.map((label, i) => (
					<Text
						key={`${label}-${i}`}
						tone="faint"
						className="text-center text-xs font-bold uppercase tracking-wider text-[color:var(--color-text-faint)]"
					>
						{label}
					</Text>
				))}
			</div>

			{/* Grid de días (6 semanas) */}
			<div className="grid grid-cols-7 gap-4">
				{grid.weeks.flatMap((week) =>
					week.map((cell) => (
						<DayCell
							key={cell.dateISO}
							cell={cell}
							dayDetail={dayDetail}
							onSelectDay={onSelectDay}
							onExpandDay={onExpandDay}
							onCreate={onCreate}
							onOpenSession={onOpenSession}
							onMoveEvent={onMoveEvent}
							onSelectActivity={onSelectActivity}
						/>
					)),
				)}
			</div>
		</div>
	);
}
