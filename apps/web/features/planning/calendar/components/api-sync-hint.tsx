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

export function ApiSyncHint({
	apiSync,
	apiEventCount,
}: {
	apiSync: CalendarViewProps["apiSync"];
	apiEventCount: number;
}) {
	const t = useDict(PLANNING_DICTIONARIES).calendar;
	const label =
		apiSync === "loading"
			? t.hint_loading
			: apiSync === "error"
				? t.hint_error
				: `${t.hint_ok} · ${apiEventCount} ${t.events_other}`;
	return (
		<span
			className="font-mono text-3xs uppercase tracking-widest text-[color:var(--color-text-faint)]"
			title="Estado de los endpoints del calendario (MSW en dev)"
		>
			{label}
		</span>
	);
}
