// Tests unitarios — entity-slug.ts (Linear / Notion slug standard)

import {
  buildEntitySlug,
  extractSlugHash,
  idSuffix,
  isEntityMatchSlug,
  resolveEntityIdFromSlug,
  slugify,
} from '@/lib/slug/entity-slug';
import { describe, expect, it } from 'vitest';

describe('extractSlugHash (Regla determinista SDD: último token tras el último -)', () => {
  it('extrae el hash de un slug estándar nombre-hash', () => {
    expect(extractSlugHash('marc-vidal-6e9063')).toBe('6e9063');
    expect(extractSlugHash('ana-serrano-a08d44')).toBe('a08d44');
  });

  it('extrae el hash ignorando múltiples guiones en el nombre', () => {
    expect(extractSlugHash('pre-temporada-sub-3-triatlon-6e9063')).toBe('6e9063');
    expect(extractSlugHash('jean-luc-picard-a08d44')).toBe('a08d44');
  });

  it('si no contiene guiones, devuelve el slug completo en minúsculas', () => {
    expect(extractSlugHash('6e9063')).toBe('6e9063');
    expect(extractSlugHash('ath_marc_vidal')).toBe('ath_marc_vidal');
  });

  it('maneja strings vacíos o con espacios', () => {
    expect(extractSlugHash('')).toBe('');
    expect(extractSlugHash('   ')).toBe('');
  });
});

describe('slugify', () => {
  it('limpia acentos, ñ y caracteres especiales', () => {
    expect(slugify('Marc Vidal & Cía (2026)')).toBe('marc-vidal-cia-2026');
    expect(slugify('Planificación Añual Triatlón')).toBe('planificacion-anual-triatlon');
  });
});

describe('idSuffix', () => {
  it('extrae los últimos 6 alfanuméricos de un UUID', () => {
    expect(idSuffix('930ba673-6ec3-4a23-981f-59466e906370')).toBe('906370');
    expect(idSuffix('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1')).toBe('aaaaa1');
    expect(idSuffix('a8a0e72d-3b7b-4aef-b08f-6ec2daa08d44')).toBe('a08d44');
  });

  it('soporta IDs cortos o sin guiones', () => {
    expect(idSuffix('ath-123456')).toBe('123456');
    expect(idSuffix('abc')).toBe('abc');
  });
});

describe('buildEntitySlug', () => {
  it('genera un slug compuesto de nombre y sufijo hash', () => {
    expect(
      buildEntitySlug({
        id: '930ba673-6ec3-4a23-981f-59466e906370',
        name: 'Marc Vidal',
      }),
    ).toBe('marc-vidal-906370');
  });

  it('si no tiene nombre, genera solo el sufijo hash', () => {
    expect(
      buildEntitySlug({
        id: '930ba673-6ec3-4a23-981f-59466e906370',
        name: null,
      }),
    ).toBe('906370');
  });
});

describe('isEntityMatchSlug', () => {
  const uuid = '930ba673-6ec3-4a23-981f-59466e906370'; // suffix: 906370

  it('coincide por ID exacto', () => {
    expect(isEntityMatchSlug(uuid, uuid)).toBe(true);
  });

  it('coincide por hash directo', () => {
    expect(isEntityMatchSlug(uuid, '906370')).toBe(true);
  });

  it('coincide por slug canónico', () => {
    expect(isEntityMatchSlug(uuid, 'marc-vidal-906370')).toBe(true);
  });

  it('coincide por slug con nombre obsoleto (rename-safe)', () => {
    expect(isEntityMatchSlug(uuid, 'nombre-viejo-906370')).toBe(true);
  });

  it('rechaza slugs que no coinciden', () => {
    expect(isEntityMatchSlug(uuid, 'otro-atleta-123456')).toBe(false);
  });
});

describe('resolveEntityIdFromSlug', () => {
  const athletes = [
    { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', name: 'Ana Serrano' }, // suffix: aaaaa1
    { id: '930ba673-6ec3-4a23-981f-59466e906370', name: 'Marc Vidal' }, // suffix: 906370
  ];

  it('resuelve el ID exacto desde un slug', () => {
    expect(resolveEntityIdFromSlug('marc-vidal-906370', athletes)).toBe(
      '930ba673-6ec3-4a23-981f-59466e906370',
    );
    expect(resolveEntityIdFromSlug('ana-serrano-aaaaa1', athletes)).toBe(
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
    );
  });

  it('resuelve desde el hash directo', () => {
    expect(resolveEntityIdFromSlug('906370', athletes)).toBe(
      '930ba673-6ec3-4a23-981f-59466e906370',
    );
  });

  it('resuelve desde el UUID completo si se pasa directo', () => {
    expect(resolveEntityIdFromSlug('930ba673-6ec3-4a23-981f-59466e906370', athletes)).toBe(
      '930ba673-6ec3-4a23-981f-59466e906370',
    );
  });

  it('devuelve null si no existe', () => {
    expect(resolveEntityIdFromSlug('atleta-desconocido-999999', athletes)).toBeNull();
  });
});
