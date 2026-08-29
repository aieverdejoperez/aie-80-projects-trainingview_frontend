// El modal de invitar atleta NO PUEDE anunciar éxito cuando la operación falla.
//
// Este test existe por un fallo concreto: el componente tenía DOS caminos que ponían
// «Solicitud enviada correctamente» y cerraban el modal — el `else` de un 4xx/5xx y el
// `catch` de un fallo de red. El usuario se iba convencido de haber invitado a alguien
// que nunca recibió nada.
//
// La causa de fondo no era la red: la petición usaba `fetch('/api/v1/user-relations')`
// con la ruta escrita a mano, que no existe en ninguno de los dos transportes (ver
// `lib/api/base-url.ts`), así que fallaba SIEMPRE y alguien tapó el fallo con un éxito
// falso en vez de arreglar la URL.
//
// POR QUÉ SE MOCKEA `apiClient` Y NO LA RED. Se intentó primero con MSW y los cuatro
// casos daban el mismo error: el `beforeRequest` de `lib/api/client.ts` llama a
// `ensureMockTransport()`, que rehace el handshake con el Service Worker de MSW y no
// puede funcionar en jsdom. Con la red mockeada el test no medía el componente, medía el
// transporte. Lo que este fallo era —anunciar éxito en el camino de error— vive en el
// componente, así que es al componente al que hay que preguntar.
//
// CÓMO SE COMPRUEBA QUE ESTE TEST MIDE: deshaz el arreglo —devuelve el `setSuccessMessage`
// al `catch`— y los tres casos de fallo tienen que ponerse ROJOS.

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InviteAthleteModal } from './InviteAthleteModal';

const post = vi.fn();
vi.mock('@/lib/api/client', () => ({
  apiClient: {
    post: (...args: unknown[]) => post(...args),
  },
}));

/** Error con la forma que produce ky: lo que el componente lee es `response.status`. */
function errorHttp(status: number) {
  return Object.assign(new Error(`HTTP ${status}`), { response: { status } });
}

afterEach(() => {
  post.mockReset();
});

function pinta() {
  const onSuccess = vi.fn();
  const onClose = vi.fn();
  render(<InviteAthleteModal isOpen onClose={onClose} onSuccess={onSuccess} />);
  return { onSuccess, onClose };
}

async function invita(email = 'atleta@ejemplo.com') {
  const usuario = userEvent.setup();
  await usuario.type(screen.getByLabelText(/email del deportista/i), email);
  await usuario.click(screen.getByRole('button', { name: /enviar invitación/i }));
}

describe('InviteAthleteModal · un fallo NO se anuncia como éxito', () => {
  it('con 500 del servidor: sale error, no se llama a onSuccess y el modal no se cierra', async () => {
    post.mockRejectedValue(errorHttp(500));
    const { onSuccess, onClose } = pinta();

    await invita();

    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
    expect(screen.getByRole('alert')).toHaveTextContent(/no se ha podido/i);
    // Lo que de verdad importa: nada de éxito por ningún lado.
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('con 409: el mensaje dice que ya está vinculado, que es accionable', async () => {
    post.mockRejectedValue(errorHttp(409));
    pinta();

    await invita('repetido@ejemplo.com');

    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
    expect(screen.getByRole('alert')).toHaveTextContent(/ya está vinculado|pendiente/i);
  });

  it('con fallo de RED (sin respuesta): tampoco anuncia éxito, y conserva el email', async () => {
    post.mockRejectedValue(new TypeError('Failed to fetch'));
    const { onSuccess } = pinta();

    await invita('red@ejemplo.com');

    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(onSuccess).not.toHaveBeenCalled();
    // Si hay que reintentar, que no haya que volver a teclear el correo.
    expect(screen.getByLabelText(/email del deportista/i)).toHaveValue('red@ejemplo.com');
  });

  it('CONTROL — con éxito real sí anuncia éxito y llama a onSuccess', async () => {
    post.mockResolvedValue({ id: 'rel-1' });
    const { onSuccess } = pinta();

    await invita();

    await waitFor(() => expect(screen.getByRole('status')).toBeInTheDocument());
    expect(screen.getByRole('status')).toHaveTextContent(/con éxito/i);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await waitFor(() => expect(onSuccess).toHaveBeenCalled(), {
      timeout: 3000,
    });
  });

  it('CONTROL — la petición va por apiClient a la ruta relativa, no a una absoluta', async () => {
    post.mockResolvedValue({ id: 'rel-1' });
    pinta();

    await invita();

    await waitFor(() => expect(post).toHaveBeenCalled());
    const [ruta] = post.mock.calls[0];
    expect(ruta).toBe('user-relations');
    // La ruta escrita a mano era la causa raíz del fallo: no puede volver.
    expect(String(ruta)).not.toContain('/api/v1');
  });
});
