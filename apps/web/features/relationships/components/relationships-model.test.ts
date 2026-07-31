import { describe, expect, it } from 'vitest';
import type { UserRelation } from '../api/contracts/relationships.contract';
import fixture from '../api/mocks/fixtures/relationships.json';
import { hasLiveRelation, normalizedPair } from '../api/mocks/handlers';
import {
  ACTIVE_RELATION_ACCESS_LABEL,
  canRespondToRelation,
  relationsForTab,
} from './relationships-model';

const current = '00000000-0000-4000-8000-000000000001';
const other = '00000000-0000-4000-8000-000000000002';
const relations = fixture as UserRelation[];

describe('relationships view model', () => {
  it('separates received, sent, active and historical directions', () => {
    expect(relationsForTab(relations, current, 'received')).toHaveLength(1);
    expect(relationsForTab(relations, current, 'sent')).toHaveLength(0);
    expect(relationsForTab(relations, current, 'active')).toHaveLength(1);
    expect(relationsForTab(relations, current, 'history')).toHaveLength(1);
  });
  it('allows responses only for received pending relations', () => {
    expect(canRespondToRelation(relations[0]!, current)).toBe(true);
    expect(canRespondToRelation(relations[0]!, other)).toBe(false);
    expect(canRespondToRelation(relations[1]!, current)).toBe(false);
  });
  it('keeps active relations informational and grants no access', () => {
    expect(ACTIVE_RELATION_ACCESS_LABEL).toBe('Sin contratos ni accesos');
  });
});

describe('stateful relationship mock', () => {
  it('normalizes inverse pairs and detects pending or active duplicates', () => {
    expect(normalizedPair(current, other)).toBe(normalizedPair(other, current));
    expect(hasLiveRelation(relations, current, other)).toBe(true);
    expect(hasLiveRelation(relations, other, current)).toBe(true);
  });
});
