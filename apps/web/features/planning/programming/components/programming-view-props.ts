// programming-view-props.ts — contrato visual de la pantalla planning/programming.
// Archivo propio (guard B10): toda pantalla es view + props + container, y el tipo de
// props vive aparte para que un re-generado de diseño no pise el contrato.
//
// POR QUÉ ES UN ALIAS Y NO UN TIPO NUEVO. Programación y Calendario son la MISMA
// pantalla vista con dos intenciones —el mes que se está montando y el mes que ya está
// montado— y comparten hasta el último dato: la rejilla, el detalle del día, el estado
// de sincronización. Duplicar aquí la forma de las props sólo garantizaría que las dos
// se separen a la primera que alguien toque una: dos verdades sobre el mismo hecho.
//
// El día en que Programación necesite algo que Calendario no tiene, este alias se
// convierte en `CalendarViewProps & { … }` y el sitio donde añadirlo es éste.

export type { CalendarViewProps as ProgrammingViewProps } from '../../calendar/components/calendar-view-props';
