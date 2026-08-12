// notifications-view-props.ts — contrato visual de settings/notifications (R049).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { NotifPreferences } from "../api/contracts/notifications.contract";

/** Categoría de notificación = una fila; canal = una columna (push/email/sms). */
export type NotifCategoryKey = keyof NotifPreferences;
export type NotifChannelKey = "push" | "email" | "sms";

export interface NotificationsViewProps {
	/** null mientras carga / en error — el view decide el estado a pintar. */
	preferences: NotifPreferences | null;
	loading: boolean;
	error: boolean;
	saving: boolean;
	/** true cuando hay cambios sin guardar respecto al estado del servidor. */
	dirty: boolean;
	onToggle: (
		category: NotifCategoryKey,
		channel: NotifChannelKey,
		next: boolean,
	) => void;
	onSave: () => void;
}
