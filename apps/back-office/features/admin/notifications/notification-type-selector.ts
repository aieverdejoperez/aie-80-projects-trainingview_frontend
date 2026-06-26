import type {
  NotificationTemplateNotificationType,
  NotificationTemplateType,
} from '../api/contracts/notification-templates.contract';

export function resolveNotificationTypeSelection(
  currentType: NotificationTemplateNotificationType,
  types: NotificationTemplateType[],
): NotificationTemplateNotificationType | null {
  return (
    types.find((item) => item.notificationType === currentType)?.notificationType ??
    types[0]?.notificationType ??
    null
  );
}

export type NotificationTypeSelectorState = {
  displayValue: string;
  emptyLabel: string | null;
  isDisabled: boolean;
  resolvedType: NotificationTemplateNotificationType | null;
  showRetryAction: boolean;
};

export function buildNotificationTypeSelectorState(
  currentType: NotificationTemplateNotificationType,
  types: NotificationTemplateType[],
  options: {
    errorMessage: string | null;
    loading: boolean;
  },
): NotificationTypeSelectorState {
  if (options.loading) {
    return {
      displayValue: '',
      emptyLabel: 'Cargando catálogo de tipos de notificación...',
      isDisabled: true,
      resolvedType: null,
      showRetryAction: false,
    };
  }

  if (options.errorMessage) {
    return {
      displayValue: '',
      emptyLabel: options.errorMessage,
      isDisabled: true,
      resolvedType: null,
      showRetryAction: true,
    };
  }

  if (types.length === 0) {
    return {
      displayValue: '',
      emptyLabel: 'No hay tipos configurados desde backend.',
      isDisabled: true,
      resolvedType: null,
      showRetryAction: false,
    };
  }

  const resolvedType = resolveNotificationTypeSelection(currentType, types);
  return {
    displayValue: resolvedType ?? '',
    emptyLabel: null,
    isDisabled: false,
    resolvedType,
    showRetryAction: false,
  };
}
