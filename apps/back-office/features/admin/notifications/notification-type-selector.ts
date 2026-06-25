import type {
  NotificationTemplateNotificationType,
  NotificationTemplateType,
} from '@/features/admin/api/contracts/notification-templates.contract';

export function resolveNotificationTypeSelection(
  currentType: NotificationTemplateNotificationType,
  types: NotificationTemplateType[],
): NotificationTemplateNotificationType {
  return (
    types.find((item) => item.notificationType === currentType)?.notificationType ??
    types[0]?.notificationType ??
    currentType
  );
}
