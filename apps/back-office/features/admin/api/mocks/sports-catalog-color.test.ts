import { describe, expect, it } from 'vitest';
import { readMockSportColor } from './handlers';

// El mock es el que decide qué ve la pantalla con MOCK_API=true. Si su semántica
// se separa de la del backend, los tests dejan de medir la realidad y solo dicen
// que el mock hace lo que el mock hace — que es exactamente como se coló mandar
// `null` para quitar el color. Estos casos son los de SportColorInput.Validate
// (SportsCatalog/Application/Sports/Shared/SportColorInput.cs), uno a uno.
describe('readMockSportColor · espejo de SportColorInput.Validate', () => {
  it('ausente o null es "no hables del color" (Omitted)', () => {
    expect(readMockSportColor(undefined)).toEqual({ state: 'omitted' });
    expect(readMockSportColor(null)).toEqual({ state: 'omitted' });
  });

  it('cadena vacia es "quitale el color" (Cleared)', () => {
    expect(readMockSportColor('')).toEqual({ state: 'cleared' });
    // El backend hace Trim() antes de medir la longitud: solo espacios también vacía.
    expect(readMockSportColor('   ')).toEqual({ state: 'cleared' });
  });

  it('un #RRGGBB valido sustituye, normalizado a mayusculas (Valid)', () => {
    expect(readMockSportColor('#ff6b35')).toEqual({
      state: 'valid',
      colorHex: '#FF6B35',
    });
    expect(readMockSportColor(' #FF6B35 ')).toEqual({
      state: 'valid',
      colorHex: '#FF6B35',
    });
  });

  it('cualquier otra cosa es invalida (Invalid)', () => {
    for (const invalid of ['rojo', '#GGG', '#12345', '#1234567', 'FF6B35', 42, {}]) {
      expect(readMockSportColor(invalid)).toEqual({ state: 'invalid' });
    }
  });
});
