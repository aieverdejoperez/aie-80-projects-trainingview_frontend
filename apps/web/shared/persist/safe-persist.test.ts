// Tests de safe-persist: cadena de migraciones, backup previo y fail-open.

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { noop } from '@/tests/shared/noop';
import { type PersistMigration, safeMigrate } from './safe-persist';

const KEY = 'tv:test-store:v1';

interface Persisted {
  items?: string[];
  label?: string;
}

function backupKeys(): string[] {
  const keys: string[] = [];
  for (let i = 0; i < window.localStorage.length; i += 1) {
    const k = window.localStorage.key(i);
    if (k?.startsWith(`${KEY}:bak:`)) keys.push(k);
  }
  return keys;
}

describe('safeMigrate', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('devuelve el estado tal cual si la versión coincide (sin backup)', () => {
    const migrate = safeMigrate<Persisted>({ name: KEY, version: 2 });
    const state = { items: ['a'] };

    expect(migrate(state, 2)).toBe(state);
    expect(backupKeys()).toHaveLength(0);
  });

  it('encadena los pasos intermedios en orden (v1→v3)', () => {
    const migrate = safeMigrate<Persisted>({
      name: KEY,
      version: 3,
      migrations: {
        2: (s) => ({ ...(s as Persisted), label: 'v2' }),
        3: (s) => ({
          ...(s as Persisted),
          items: [...((s as Persisted).items ?? []), 'v3'],
        }),
      },
    });

    expect(migrate({ items: ['a'] }, 1)).toEqual({
      items: ['a', 'v3'],
      label: 'v2',
    });
  });

  it('hace backup del payload crudo antes de migrar', () => {
    window.localStorage.setItem(KEY, '{"state":{"items":["a"]},"version":1}');
    const migrate = safeMigrate<Persisted>({
      name: KEY,
      version: 2,
      migrations: { 2: (s) => s },
    });

    migrate({ items: ['a'] }, 1);

    const backups = backupKeys();
    expect(backups).toHaveLength(1);
    expect(backups[0]).toContain(':bak:v1:');
    expect(window.localStorage.getItem(backups[0] as string)).toBe(
      '{"state":{"items":["a"]},"version":1}',
    );
  });

  it('sin paso conocido para una versión intermedia → defaults ({}), con backup', () => {
    window.localStorage.setItem(KEY, '{"state":{},"version":1}');
    const migrate = safeMigrate<Persisted>({ name: KEY, version: 2 });

    expect(migrate({ items: ['a'] }, 1)).toEqual({});
    expect(backupKeys()).toHaveLength(1);
  });

  it('downgrade (versión persistida > actual) → defaults ({}), con backup', () => {
    window.localStorage.setItem(KEY, '{"state":{},"version":9}');
    const migrate = safeMigrate<Persisted>({ name: KEY, version: 2 });

    expect(migrate({ items: ['futuro'] }, 9)).toEqual({});
    expect(backupKeys()).toHaveLength(1);
  });

  it('una migración que lanza → defaults ({}), sin propagar la excepción', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(noop);
    const boom: PersistMigration = () => {
      throw new Error('boom');
    };
    const migrate = safeMigrate<Persisted>({
      name: KEY,
      version: 2,
      migrations: { 2: boom },
    });

    expect(() => migrate({ items: ['a'] }, 1)).not.toThrow();
    expect(migrate({ items: ['a'] }, 1)).toEqual({});
    spy.mockRestore();
  });

  it('conserva solo las 2 copias de backup más recientes por store', () => {
    const migrate = safeMigrate<Persisted>({
      name: KEY,
      version: 2,
      migrations: { 2: (s) => s },
    });
    const now = vi.spyOn(Date, 'now');
    for (const [i, ts] of [1000, 2000, 3000].entries()) {
      now.mockReturnValue(ts);
      window.localStorage.setItem(KEY, `{"state":{"run":${i}},"version":1}`);
      migrate({}, 1);
    }
    now.mockRestore();

    const backups = backupKeys().sort();
    expect(backups).toEqual([`${KEY}:bak:v1:2000`, `${KEY}:bak:v1:3000`]);
  });
});
