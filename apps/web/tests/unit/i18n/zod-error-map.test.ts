import { installZodSpanishErrors } from '@/lib/i18n/zod-error-map';
import { beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';

describe('zod-error-map español', () => {
  beforeAll(() => {
    installZodSpanishErrors();
  });

  it('email inválido → mensaje español', () => {
    const r = z.string().email().safeParse('no-es-email');
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0]?.message).toBe('Introduce un email válido');
  });

  it('string vacío con min(1) → campo obligatorio', () => {
    const r = z.string().min(1).safeParse('');
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0]?.message).toBe('Este campo es obligatorio');
  });

  it('campo ausente (undefined) → obligatorio', () => {
    const schema = z.object({ name: z.string() });
    const r = schema.safeParse({});
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0]?.message).toBe('Este campo es obligatorio');
  });

  it('string corto con min(8) → cuenta caracteres', () => {
    const r = z.string().min(8).safeParse('abc');
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0]?.message).toBe('Debe tener al menos 8 caracteres');
  });

  it('replica el caso real del login (email + password)', () => {
    const login = z.object({
      email: z.string().email(),
      password: z.string().min(1),
    });
    const r = login.safeParse({ email: 'malo', password: '' });
    expect(r.success).toBe(false);
    if (!r.success) {
      const byPath = Object.fromEntries(r.error.issues.map((i) => [i.path[0], i.message]));
      expect(byPath.email).toBe('Introduce un email válido');
      expect(byPath.password).toBe('Este campo es obligatorio');
    }
  });
});
