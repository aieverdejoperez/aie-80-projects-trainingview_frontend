// Test de MOCKS — guardar el perfil de una cuenta RECIÉN REGISTRADA.
//
// El fixture user-profile.json está completo, así que el camino que hoy falla en beta
// (perfil provisionado con firstName/lastName vacíos) no lo cubría nadie. Aquí se
// levanta un AppApi de mentira con la MISMA validación que el real
// (RequestValidationFilter + DataAnnotations de UpdateProfileRequest) y se comprueba:
//
//   1) el guard cliente no manda un PUT condenado al 400 y dice qué campo falta,
//   2) rellenando nombre y apellidos el guardado funciona y persiste,
//   3) un 400 del servidor se traduce a error POR CAMPO, no a "algo ha ido mal".

import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const API = 'http://localhost/api/v1';

type ProfileContract = typeof import('../contracts/profile.contract');
let contract: ProfileContract;

/** Estado del perfil tal y como lo deja ProvisionInitialProfile en el backend. */
const FRESH_ACCOUNT = {
  userId: '33333333-3333-4333-8333-333333333333',
  firstName: '',
  lastName: '',
  birthDate: '1900-01-01',
  phone: null as string | null,
  avatarUrl: null as string | null,
  timeZone: 'Europe/Madrid',
  useSimplifiedVocabulary: false,
  sports: [] as unknown[],
};

let profileState = { ...FRESH_ACCOUNT };
let putCount = 0;

/** Réplica del RequestValidationFilter: claves = nombre de propiedad C#. */
function validate(body: Record<string, unknown>): Record<string, string[]> | null {
  const errors: Record<string, string[]> = {};
  if (!String(body.first_name ?? '').trim())
    errors.FirstName = ['The FirstName field is required.'];
  if (!String(body.last_name ?? '').trim()) errors.LastName = ['The LastName field is required.'];
  if (!String(body.time_zone ?? '').trim()) errors.TimeZone = ['The TimeZone field is required.'];
  return Object.keys(errors).length > 0 ? errors : null;
}

// Se pasan a setupServer (no a server.use) para que resetHandlers los restaure.
const server = setupServer(
  http.get(`${API}/users/me/profile`, () => HttpResponse.json(profileState)),
  http.get(`${API}/users/me/profile-extras`, () =>
    HttpResponse.json({
      email_verified: false,
      handle: 'valid_handle',
      bio: '',
      city: '',
      country: null,
      locale: 'es-ES',
      oauth_provider: null,
      is_minor: false,
      two_factor_enabled: false,
      created_at: new Date(0).toISOString(),
    }),
  ),
  http.put(`${API}/users/me/profile`, async ({ request }) => {
    putCount += 1;
    const body = (await request.json()) as Record<string, unknown>;
    const errors = validate(body);
    if (errors) {
      return HttpResponse.json(
        {
          title: 'One or more validation errors occurred.',
          status: 400,
          errors,
        },
        { status: 400 },
      );
    }
    profileState = {
      ...profileState,
      firstName: body.first_name as string,
      lastName: body.last_name as string,
      birthDate: body.birthdate as string,
      phone: (body.phone ?? null) as string | null,
      avatarUrl: (body.avatar_url ?? null) as string | null,
      timeZone: body.time_zone as string,
    };
    return HttpResponse.json(profileState);
  }),
);

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = API;
  contract = await import('../contracts/profile.contract');
  server.listen({ onUnhandledRequest: 'error' });
});

beforeEach(() => {
  profileState = { ...FRESH_ACCOUNT };
  putCount = 0;
});

afterEach(() => server.resetHandlers());

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

describe('guardar el perfil de una cuenta recién registrada', () => {
  it('sin nombre no manda el PUT y señala los campos que faltan', async () => {
    // El usuario solo toca la zona horaria: el read-modify-write heredaría los
    // nombres vacíos del GET y el backend contestaría 400.
    await expect(contract.updateUserProfile({ timezone: 'Atlantic/Canary' })).rejects.toMatchObject(
      {
        name: 'ProfileSaveError',
        fieldErrors: {
          first_name: expect.any(String),
          last_name: expect.any(String),
        },
      },
    );
    expect(putCount).toBe(0);
  });

  it('rellenando nombre y apellidos el guardado funciona y persiste', async () => {
    const updated = await contract.updateUserProfile({
      first_name: 'Aina',
      last_name: 'Roig',
      birthdate: '1994-02-11',
    });

    expect(putCount).toBe(1);
    expect(updated.first_name).toBe('Aina');
    expect(updated.display_name).toBe('Aina Roig');
    expect(updated.date_of_birth).toBe('1994-02-11');

    const persisted = await contract.getUserProfile();
    expect(persisted.firstName).toBe('Aina');
    expect(persisted.lastName).toBe('Roig');
    expect(persisted.birthDate).toBe('1994-02-11');
    expect(persisted.timeZone).toBe('Europe/Madrid');
    expect(contract.isProfileIncomplete(persisted)).toBe(false);
  });

  it('un update parcial posterior conserva lo ya guardado', async () => {
    await contract.updateUserProfile({ first_name: 'Aina', last_name: 'Roig' });
    const updated = await contract.updateUserProfile({ phone: '+34600111222' });

    expect(updated.first_name).toBe('Aina');
    expect(updated.phone).toBe('+34600111222');
    // El centinela sigue intacto: no inventamos una fecha de nacimiento.
    expect((await contract.getUserProfile()).birthDate).toBe('1900-01-01');
  });

  it('traduce el 400 del backend a un error por campo', async () => {
    server.use(
      http.put(`${API}/users/me/profile`, () =>
        HttpResponse.json(
          {
            errorCode: 'timezone_invalid',
            errorMessage: 'La zona horaria no es valida.',
          },
          { status: 400 },
        ),
      ),
    );

    await expect(
      contract.updateUserProfile({ first_name: 'Aina', last_name: 'Roig' }),
    ).rejects.toMatchObject({
      name: 'ProfileSaveError',
      message: 'La zona horaria no es valida.',
      fieldErrors: { timezone: 'La zona horaria no es valida.' },
    });
  });

  it('traduce el ValidationProblem del backend a su campo del formulario', async () => {
    server.use(
      http.put(`${API}/users/me/profile`, () =>
        HttpResponse.json(
          {
            title: 'One or more validation errors occurred.',
            status: 400,
            errors: {
              AvatarUrl: ['The AvatarUrl field is not a valid fully-qualified http URL.'],
            },
          },
          { status: 400 },
        ),
      ),
    );

    await expect(
      contract.updateUserProfile({ first_name: 'Aina', last_name: 'Roig' }),
    ).rejects.toMatchObject({
      name: 'ProfileSaveError',
      fieldErrors: { avatar_url: expect.stringContaining('AvatarUrl') },
    });
  });
});
