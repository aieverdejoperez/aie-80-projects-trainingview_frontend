import { resolveActiveSubItemId } from '@/lib/nav/top-nav-config';
import { describe, expect, it } from 'vitest';

const ATLETAS = [
  { id: 'atl-todos', route: '/athletes' },
  { id: 'atl-grupos', route: '/athletes/groups' },
  { id: 'atl-solicitudes', route: '/athletes/requests' },
  { id: 'atl-rendimiento', route: '/athletes/performance' },
];

describe('resolveActiveSubItemId', () => {
  it('en la raíz de la sección activa el item padre', () => {
    expect(resolveActiveSubItemId('/es/athletes', ATLETAS)).toBe('atl-todos');
  });

  // El fallo real: `/athletes` es prefijo de `/athletes/groups`, así que el match por
  // prefijo encendía DOS pestañas a la vez.
  it('en una hija gana la más específica, no el padre', () => {
    expect(resolveActiveSubItemId('/es/athletes/groups', ATLETAS)).toBe('atl-grupos');
    expect(resolveActiveSubItemId('/es/athletes/requests', ATLETAS)).toBe('atl-solicitudes');
    expect(resolveActiveSubItemId('/es/athletes/performance', ATLETAS)).toBe('atl-rendimiento');
  });

  it('una ruta más profunda mantiene activa a su sección', () => {
    expect(resolveActiveSubItemId('/es/athletes/groups/grp-triatlon-elite', ATLETAS)).toBe(
      'atl-grupos',
    );
  });

  it('fuera de la sección no activa nada', () => {
    expect(resolveActiveSubItemId('/es/home', ATLETAS)).toBeNull();
  });
});
