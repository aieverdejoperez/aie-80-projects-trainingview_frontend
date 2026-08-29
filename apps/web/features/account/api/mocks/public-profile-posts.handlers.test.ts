// GET users/by-handle/{handle}/posts (mock).
//
// La misma comprobación que faltaba cuando «Nueva factura» emitía un `kind` fuera del
// enum y cuando el alta de grupo devolvía el `code` como etiqueta: que lo que responde el
// handler PASA EL CONTRATO. TypeScript no lo ve —el objeto se construye como literal
// suelto y nunca se declara con el tipo del esquema—, así que sólo lo caza un `parse`.

import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const API = 'http://localhost/api/v1';
const server = setupServer();

type Contrato = typeof import('../contracts/public-profile.contract');
let contrato: Contrato;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = API;
  const { accountHandlers } = await import('./handlers');
  contrato = await import('../contracts/public-profile.contract');
  server.use(...accountHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

async function pedir() {
  const res = await fetch(`${API}/users/by-handle/laura-pons/posts`);
  // CONTROL DEL INSTRUMENTO: con `onUnhandledRequest: "error"`, si el handler no
  // existiera la petición fallaría en vez de escaparse. Un 200 aquí prueba que responde
  // ÉL, no que la sonda no ejecutó nada.
  expect(res.status).toBe(200);
  return await res.json();
}

describe('GET users/by-handle/{handle}/posts', () => {
  it('lo que responde PASA el contrato', async () => {
    const parsed = contrato.PublicProfilePostsResponseSchema.safeParse(await pedir());
    expect(parsed.success, JSON.stringify(parsed.error?.issues ?? [], null, 2)).toBe(true);
  });

  it('las fechas son RECIENTES, no de hace tres meses', async () => {
    // El fixture guarda `minutesAgo` y el handler calcula la fecha. Con fechas clavadas,
    // el perfil se lee como abandonado y no ejercita nada de lo que la pantalla hace
    // con el tiempo. Es el mismo arreglo que necesitó el muro.
    const { posts } = (await pedir()) as { posts: Array<{ date: string }> };
    const masVieja = Math.min(...posts.map((p) => new Date(p.date).getTime()));
    const dias = (Date.now() - masVieja) / 86_400_000;
    expect(dias).toBeLessThan(30);
  });

  it('`total` es mayor que lo que devuelve: la rejilla enseña las primeras', async () => {
    const { posts, total } = (await pedir()) as {
      posts: unknown[];
      total: number;
    };
    // Si `total` fuese igual al número devuelto, la pantalla no podría decir «6 de 87»
    // y el enlace de ver más no tendría sentido.
    expect(total).toBeGreaterThan(posts.length);
  });

  it('CONTROL · un `highlight` fuera del enum es RECHAZADO', async () => {
    // Sin este caso, los de arriba pasarían igual con un esquema que aceptara cualquier
    // cosa — y entonces no estarían midiendo nada.
    const { posts } = (await pedir()) as {
      posts: Array<Record<string, unknown>>;
    };
    const envenenada = { ...posts[0], highlight: 'destacado' };
    expect(contrato.PublicProfilePostSchema.safeParse(envenenada).success).toBe(false);
  });
});
