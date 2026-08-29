import { describe, expect, it } from 'vitest';

import {
  MAX_MESSAGE_LEN,
  redact,
  sanitizeDigest,
  sanitizeMessage,
  sanitizeRoute,
  sanitizeStack,
} from './redact';

describe('redact', () => {
  it('elimina emails', () => {
    expect(redact('login failed for carles.siles@aieverdejoperez.com')).toBe(
      'login failed for [email]',
    );
  });

  it('elimina JWT y cabeceras Bearer', () => {
    expect(redact('token eyJhbGciOiJIUzI1.eyJzdWIiOiIxMjM0.SflKxwRJSM')).toContain('[jwt]');
    expect(redact('Authorization: Bearer abc.def-ghi')).toBe('Authorization: Bearer [token]');
  });

  it('elimina el query string completo (puede llevar un magic-link)', () => {
    expect(redact('GET /auth/callback?token=secreto&email=a@b.com 401')).toBe(
      'GET /auth/callback?[query] 401',
    );
  });

  it('elimina blobs opacos largos y runs de dígitos', () => {
    expect(redact('key sk_live_0123456789abcdef0123456789abcdef')).toBe('key [opaque]');
    expect(redact('phone 600123456')).toBe('phone [num]');
  });

  it('conserva lo que sirve para depurar', () => {
    const msg = redact("Cannot read properties of undefined (reading 'sessions')");
    expect(msg).toBe("Cannot read properties of undefined (reading 'sessions')");
  });
});

describe('sanitizeMessage', () => {
  it('trunca mensajes largos dejando marca', () => {
    const long = 'error de red '.repeat(40); // 520 chars, sin nada que redactar
    const out = sanitizeMessage(long);
    expect(out.length).toBeLessThan(MAX_MESSAGE_LEN + 20);
    expect(out).toContain(`[+${long.length - MAX_MESSAGE_LEN}]`);
  });

  it('devuelve un texto por defecto si no hay mensaje', () => {
    expect(sanitizeMessage(undefined)).toBe('error sin mensaje');
  });
});

describe('sanitizeStack', () => {
  it('recorta a 20 frames y sanea', () => {
    const stack = ['Error: boom', ...Array.from({ length: 40 }, (_, i) => `  at frame${i}`)].join(
      '\n',
    );
    const out = sanitizeStack(stack);
    expect(out?.split('\n')).toHaveLength(20);
  });

  it('devuelve undefined si no hay stack', () => {
    expect(sanitizeStack(undefined)).toBeUndefined();
  });
});

describe('sanitizeRoute', () => {
  it('descarta el query string y el hash', () => {
    expect(sanitizeRoute('/es/auth/callback?token=abc#frag')).toBe('/es/auth/callback');
  });
});

describe('sanitizeDigest', () => {
  it('deja solo caracteres de hash y acota longitud', () => {
    expect(sanitizeDigest('1234567890abcdef')).toBe('1234567890abcdef');
    expect(sanitizeDigest('<script>alert(1)</script>')).toBe('scriptalert1script');
    expect(sanitizeDigest('<>')).toBeUndefined();
  });
});
