import type {
  NotificationTemplateNotificationType,
  NotificationTemplateType,
} from '@/features/admin/api/contracts/notification-templates.contract';
import { Icon, type IconName } from '@shared/ui';
import { EMAIL_TEMPLATE_PAGE_CONFIGS, type EmailTemplateNotificationTypeKey } from '../types';

type EmailTemplateTypeTabsProps = {
  selectedType: string;
  templateTypes: NotificationTemplateType[];
  onSelectType: (type: NotificationTemplateNotificationType) => void;
};

export function EmailTemplateTypeTabs({
  selectedType,
  templateTypes,
  onSelectType,
}: EmailTemplateTypeTabsProps) {
  // Fallback keys if backend templateTypes list is empty or loading
  const availableTypes =
    templateTypes.length > 0
      ? templateTypes
      : Object.keys(EMAIL_TEMPLATE_PAGE_CONFIGS).map((key) => ({
          notificationType: key as NotificationTemplateNotificationType,
          label: EMAIL_TEMPLATE_PAGE_CONFIGS[key as EmailTemplateNotificationTypeKey]?.title ?? key,
          availablePlaceholders: [],
        }));

  return (
    <nav className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-start overflow-x-auto rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-1.5 shadow-[var(--shadow-sm)]">
      {availableTypes.map((item) => {
        const key = item.notificationType as EmailTemplateNotificationTypeKey;
        const config = EMAIL_TEMPLATE_PAGE_CONFIGS[key];
        const isActive = selectedType === item.notificationType;
        const iconName: IconName = (config?.icon as IconName) ?? 'mail';

        return (
          <button
            key={item.notificationType}
            type="button"
            onClick={() => onSelectType(item.notificationType)}
            className={`group flex items-center gap-2.5 rounded-lg px-4 py-2.5 text-xs font-semibold transition-all ${
              isActive
                ? 'bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] shadow-xs'
                : 'text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]'
            }`}
          >
            <Icon
              name={iconName}
              size={16}
              className={
                isActive
                  ? 'text-white'
                  : 'text-[color:var(--color-text-faint)] group-hover:text-[color:var(--color-text-strong)]'
              }
            />
            <span>{config?.title ?? item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
