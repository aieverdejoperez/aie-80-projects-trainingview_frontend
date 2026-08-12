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

export function SessionChip({
	chip,
	onClick,
	onOpenSession,
}: {
	chip: CalendarDayChip;
	isSelected?: boolean;
	dayDetail?: CalendarDayDetailVM | null;
	onClick: (e: React.MouseEvent<HTMLElement>) => void;
	onOpenSession?: (sessionId: string) => void;
	onSelectActivity?: (activityId: string) => void;
}) {
	return (
		<SessionCard
			// Sin título, el chip se queda con su código de deporte. Antes caía a un mapa de
			// nombres escrito a mano dentro del propio view —el que se ha retirado con la barra
			// de resumen—, que es la lista de deportes que el front no debe decidir.
			session={calendarChipToSessionCard(chip, chip.title || chip.sport || "")}
			onClick={onClick}
			onDoubleClick={(e) => {
				e.stopPropagation();
				onOpenSession?.(chip.sessionId ?? chip.eventId);
			}}
			draggable
			onDragStart={(e) => {
				e.dataTransfer.setData("text/plain", chip.eventId);
				e.dataTransfer.effectAllowed = "move";
			}}
			className="cursor-grab active:cursor-grabbing"
		/>
	);
}

// ── Sidebar de detalle del día ───────────────────────────────────────────────────
