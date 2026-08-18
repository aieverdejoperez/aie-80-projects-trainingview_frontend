import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MOCK_METRIC_UNIT_DEFINITIONS } from '../mocks/sports-catalog-fixtures';
import {
  CreateDisciplineRequestSchema,
  CreateSportRequestSchema,
  DisciplineSchema,
  MetricUnitDefinitionSchema,
  MetricVolumeSchema,
  SPORT_COLOR_CLEAR,
  SetCatalogEntryActiveRequestSchema,
  SportSchema,
  UpdateSportRequestSchema,
  createDiscipline,
  createSport,
  updateSport,
} from './sports-catalog.contract';

const { apiClientMock } = vi.hoisted(() => ({
  apiClientMock: { post: vi.fn(), put: vi.fn() },
}));

(vi.mock as unknown as (id: string, factory: () => unknown, options?: unknown) => void)(
  '@shared/api',
  () => ({ apiClient: apiClientMock }),
  { virtual: true },
);

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

const SPORT_ID = '11111111-1111-1111-1111-111111111111';
const DISCIPLINE_ID = '22222222-2222-2222-2222-222222222222';

describe('sports-catalog contract', () => {
  it('parses metric unit definitions in camelCase', () => {
    const parsed = MetricUnitDefinitionSchema.array().parse(MOCK_METRIC_UNIT_DEFINITIONS);

    expect(parsed).toEqual(MOCK_METRIC_UNIT_DEFINITIONS);
    expect(
      parsed.every((item) => 'unitCode' in item && 'displayUnit' in item && 'quantityKind' in item),
    ).toBe(true);
  });

  it('parses metric volume in camelCase', () => {
    expect(
      MetricVolumeSchema.parse({
        volume: 1200,
        volumeUnit: 'm',
      }),
    ).toEqual({ volume: 1200, volumeUnit: 'm' });
  });

  describe('baja reversible', () => {
    it('lee isActive de la fila cuando el backend lo manda', () => {
      expect(
        SportSchema.parse({
          id: SPORT_ID,
          name: 'Running',
          code: 'running',
          colorHex: null,
          isActive: false,
        }).isActive,
      ).toBe(false);
      expect(
        DisciplineSchema.parse({
          id: DISCIPLINE_ID,
          sportId: SPORT_ID,
          name: 'Trail Running',
          code: 'trail-running',
          exerciseIds: [],
          metricIds: [],
          isActive: false,
        }).isActive,
      ).toBe(false);
    });

    // El endpoint se está implementando en paralelo: hasta que el listado devuelva
    // el campo, la pantalla NO puede caerse. Esto es lo que compra el `.default(true)`.
    it('asume alta y no revienta si el backend todavia no manda isActive', () => {
      expect(
        SportSchema.parse({
          id: SPORT_ID,
          name: 'Running',
          code: 'running',
          colorHex: null,
        }).isActive,
      ).toBe(true);
      expect(
        DisciplineSchema.parse({
          id: DISCIPLINE_ID,
          sportId: SPORT_ID,
          name: 'Trail Running',
          code: 'trail-running',
          exerciseIds: [],
          metricIds: [],
        }).isActive,
      ).toBe(true);
    });

    it('el cuerpo de la mutacion es exactamente { isActive }', () => {
      expect(SetCatalogEntryActiveRequestSchema.parse({ isActive: false })).toEqual({
        isActive: false,
      });
      expect(() => SetCatalogEntryActiveRequestSchema.parse({})).toThrow();
    });
  });

  describe('color del deporte', () => {
    beforeEach(() => {
      apiClientMock.post.mockReset();
      apiClientMock.put.mockReset();
    });

    it('acepta un hex valido, en mayusculas o minusculas', () => {
      expect(
        CreateSportRequestSchema.parse({
          name: 'Running',
          code: 'running',
          colorHex: '#FF6B35',
        }),
      ).toEqual({
        name: 'Running',
        code: 'running',
        colorHex: '#FF6B35',
        type: 'Deportiva',
      });
      // Minúsculas: el backend normaliza a mayúsculas al persistir, así que aquí
      // se aceptan tal cual en vez de rechazarlas o inventar otra normalización.
      expect(
        CreateSportRequestSchema.parse({
          name: 'Running',
          code: 'running',
          colorHex: '#ff6b35',
        }),
      ).toEqual({
        name: 'Running',
        code: 'running',
        colorHex: '#ff6b35',
        type: 'Deportiva',
      });
    });

    // Las tres lecturas de SportColorInput.cs. Cada una tiene su test porque
    // colapsarlas en dos es justo el fallo que llegaría a beta sin ruido.
    it('acepta null y ausencia: "no hables del color"', () => {
      expect(
        CreateSportRequestSchema.parse({
          name: 'Running',
          code: 'running',
          colorHex: null,
        }).colorHex,
      ).toBeNull();
      expect(
        UpdateSportRequestSchema.parse({
          id: SPORT_ID,
          name: 'Running',
          code: 'running',
          colorHex: null,
        }).colorHex,
      ).toBeNull();
      // Omitir la clave es legal: un formulario que no conoce el campo no puede
      // borrar el color del deporte sin querer.
      expect(CreateSportRequestSchema.parse({ name: 'Running', code: 'running' })).toEqual({
        name: 'Running',
        code: 'running',
        type: 'Deportiva',
      });
    });

    it('acepta la cadena vacia: es la orden de quitar el color', () => {
      expect(
        UpdateSportRequestSchema.parse({
          id: SPORT_ID,
          name: 'Running',
          code: 'running',
          colorHex: '',
        }).colorHex,
      ).toBe(SPORT_COLOR_CLEAR);
    });

    it('rechaza lo que no es un color #RRGGBB', () => {
      for (const invalid of ['rojo', '#GGG', '#12345', '#1234567', 'FF6B35']) {
        expect(() =>
          CreateSportRequestSchema.parse({
            name: 'Running',
            code: 'running',
            colorHex: invalid,
          }),
        ).toThrow(/formato #RRGGBB/);
      }
    });

    it('quitar el color manda cadena vacia en el PUT, nunca null', async () => {
      const sport = {
        id: SPORT_ID,
        name: 'Running',
        code: 'running',
        colorHex: null,
        isActive: true,
      };
      apiClientMock.put.mockResolvedValueOnce(jsonResponse(sport));
      await updateSport({
        id: SPORT_ID,
        name: 'Running',
        code: 'running',
        type: 'Deportiva',
        colorHex: SPORT_COLOR_CLEAR,
      });

      const body = apiClientMock.put.mock.calls[0]?.[1]?.json;
      expect(body).toEqual({
        id: SPORT_ID,
        name: 'Running',
        code: 'running',
        type: 'Deportiva',
        colorHex: '',
      });
      // El backend lee `null` como "conserva el color actual": mandarlo aquí
      // dejaría el deporte con el color de antes y la pantalla diría que se guardó.
      expect(body.colorHex).not.toBeNull();
    });

    it('crear sin color manda null, no cadena vacia', async () => {
      apiClientMock.post.mockResolvedValueOnce(
        jsonResponse(
          {
            id: SPORT_ID,
            name: 'Padel',
            code: 'padel',
            colorHex: null,
            isActive: true,
          },
          201,
        ),
      );
      await createSport({
        name: 'Padel',
        code: 'padel',
        type: 'Deportiva',
        colorHex: null,
      });

      const body = apiClientMock.post.mock.calls[0]?.[1]?.json;
      // "No tiene color" no es lo mismo que "quítale el color": en el alta no hay
      // nada que vaciar y la cadena vacía sobra.
      expect(body).toEqual({
        name: 'Padel',
        code: 'padel',
        type: 'Deportiva',
        colorHex: null,
      });
      expect(body.colorHex).not.toBe(SPORT_COLOR_CLEAR);
    });

    it('manda el hex tal cual lo escribio el operador', async () => {
      apiClientMock.post.mockResolvedValueOnce(
        jsonResponse(
          {
            id: SPORT_ID,
            name: 'Running',
            code: 'running',
            colorHex: '#FF6B35',
            isActive: true,
          },
          201,
        ),
      );
      await createSport({
        name: 'Running',
        code: 'running',
        type: 'Deportiva',
        colorHex: '#ff6b35',
      });
      expect(apiClientMock.post.mock.calls[0]?.[1]?.json).toEqual({
        name: 'Running',
        code: 'running',
        type: 'Deportiva',
        colorHex: '#ff6b35',
      });
    });
  });

  describe('código estable de catálogo', () => {
    beforeEach(() => {
      apiClientMock.post.mockReset();
    });

    it('es obligatorio y valida el formato en deportes y disciplinas', () => {
      expect(() => CreateSportRequestSchema.parse({ name: 'Running' })).toThrow(
        /código es obligatorio/i,
      );
      expect(() =>
        CreateDisciplineRequestSchema.parse({
          sportId: SPORT_ID,
          name: 'Ciclismo en ruta',
          code: 'Road Cycling',
        }),
      ).toThrow(/minúsculas/);
    });

    it('incluye el código en el POST de disciplina; el id lo devuelve el backend', async () => {
      apiClientMock.post.mockResolvedValueOnce(
        jsonResponse(
          {
            id: DISCIPLINE_ID,
            sportId: SPORT_ID,
            name: 'Ciclismo en ruta',
            code: 'road',
            exerciseIds: [],
            metricIds: [],
            isActive: true,
          },
          201,
        ),
      );

      await createDiscipline({
        sportId: SPORT_ID,
        name: 'Ciclismo en ruta',
        code: 'road',
        exerciseIds: [],
        metricIds: [],
      });

      expect(apiClientMock.post.mock.calls[0]?.[1]?.json).toEqual({
        sportId: SPORT_ID,
        name: 'Ciclismo en ruta',
        code: 'road',
        exerciseIds: [],
        metricIds: [],
      });
    });
  });
});
