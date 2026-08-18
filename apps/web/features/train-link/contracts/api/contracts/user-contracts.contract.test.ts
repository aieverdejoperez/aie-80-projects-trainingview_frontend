import { describe, expect, it } from 'vitest';
import {
  addUserContractRule,
  confirmMyUserContractRules,
  createUserContract,
  getUserContract,
  getUserContracts,
  revokeUserContract,
  revokeUserContractRule,
} from './user-contracts.contract';

describe('UserContracts API Contract', () => {
  it('should export all required contract functions', () => {
    expect(typeof getUserContracts).toBe('function');
    expect(typeof createUserContract).toBe('function');
    expect(typeof getUserContract).toBe('function');
    expect(typeof addUserContractRule).toBe('function');
    expect(typeof confirmMyUserContractRules).toBe('function');
    expect(typeof revokeUserContract).toBe('function');
    expect(typeof revokeUserContractRule).toBe('function');
  });
});
