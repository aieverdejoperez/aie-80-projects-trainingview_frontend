import type { ActivityRead } from '../api/contracts/activity-read.contract';
import type { PlanificationRead } from '../api/contracts/planification-read.contract';
import type { SeasonRead } from '../api/contracts/season-read.contract';
import type { TrainingReadScope } from '../api/contracts/training-scope.contract';

export type ExplorerResource = 'season' | 'planification' | 'activity';
export type ExplorerItem = SeasonRead | PlanificationRead | ActivityRead;

export function dedupeExplorerItems(items: ExplorerItem[]): ExplorerItem[] {
  const byId = new Map<string, ExplorerItem>();
  for (const item of items) {
    const current = byId.get(item.id);
    if (!current || (current.access_mode === 'public' && item.access_mode === 'owner')) {
      byId.set(item.id, item);
    }
  }
  return [...byId.values()];
}

export interface TrainingExplorerViewProps {
  resource: ExplorerResource;
  scope: TrainingReadScope;
  items: ExplorerItem[];
  loading: boolean;
  error: boolean;
  hasNextPage: boolean;
  onResourceChange: (resource: ExplorerResource) => void;
  onScopeChange: (scope: TrainingReadScope) => void;
  onLoadMore: () => void;
  onRetry: () => void;
  onOpen: (item: ExplorerItem) => void;
}
