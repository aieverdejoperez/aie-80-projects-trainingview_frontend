import type { UserRelation } from '../api/contracts/relationships.contract';
import type { RelationshipTab } from './relationships-view';
export const ACTIVE_RELATION_ACCESS_LABEL = 'Sin contratos ni accesos';
export function relationBelongsToUser(relation: UserRelation, userId: string) {
  return relation.requesterUserId === userId || relation.recipientUserId === userId;
}
export function getOtherUserId(relation: UserRelation, userId: string) {
  return relation.requesterUserId === userId ? relation.recipientUserId : relation.requesterUserId;
}
export function canRespondToRelation(relation: UserRelation, userId: string) {
  return relation.status === 'pending' && relation.recipientUserId === userId;
}
export function relationsForTab(relations: UserRelation[], userId: string, tab: RelationshipTab) {
  return relations.filter((relation) =>
    tab === 'received'
      ? canRespondToRelation(relation, userId)
      : tab === 'sent'
        ? relation.status === 'pending' && relation.requesterUserId === userId
        : tab === 'active'
          ? relation.status === 'active' && relationBelongsToUser(relation, userId)
          : relation.status === 'rejected' && relationBelongsToUser(relation, userId),
  );
}
