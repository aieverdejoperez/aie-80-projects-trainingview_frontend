import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { UserRelation } from '../api/contracts/relationships.contract';
import fixture from '../api/mocks/fixtures/relationships.json';
import { RELATIONSHIP_CANDIDATES } from './relationship-candidates';
import { RelationshipsView } from './relationships-view';

const currentUserId = '00000000-0000-4000-8000-000000000001';
const relations = fixture as UserRelation[];

function renderView(overrides: Partial<React.ComponentProps<typeof RelationshipsView>> = {}) {
  const props: React.ComponentProps<typeof RelationshipsView> = {
    currentUserId,
    relations,
    candidateUsers: RELATIONSHIP_CANDIDATES,
    tab: 'received',
    onTabChange: vi.fn(),
    recipientId: '',
    onRecipientChange: vi.fn(),
    onRequest: vi.fn(),
    requestPending: false,
    requestSuccess: false,
    requestError: null,
    onAccept: vi.fn(),
    onReject: vi.fn(),
    transitionPending: false,
    transitionError: null,
    loading: false,
    error: null,
    ...overrides,
  };
  return { ...render(<RelationshipsView {...props} />), props };
}

describe('RelationshipsView', () => {
  it('starts a request from the selected user instead of a UUID input', async () => {
    const user = userEvent.setup();
    const onRecipientChange = vi.fn();
    const onRequest = vi.fn();
    const view = renderView({ onRecipientChange, onRequest });

    expect(screen.queryByPlaceholderText(/uuid/i)).not.toBeInTheDocument();
    const selector = screen.getByRole('combobox', {
      name: 'Usuario destinatario',
    });
    await user.selectOptions(selector, RELATIONSHIP_CANDIDATES[0]?.id);
    view.rerender(
      <RelationshipsView {...view.props} recipientId={RELATIONSHIP_CANDIDATES[0]?.id} />,
    );
    await user.click(screen.getByRole('button', { name: 'Solicitar' }));

    expect(onRecipientChange).toHaveBeenCalledWith(RELATIONSHIP_CANDIDATES[0]?.id);
    expect(onRequest).toHaveBeenCalledTimes(1);
  });

  it('disables request submission while the request is pending', async () => {
    const user = userEvent.setup();
    const onRequest = vi.fn();
    renderView({
      recipientId: RELATIONSHIP_CANDIDATES[0]?.id,
      requestPending: true,
      onRequest,
    });

    const button = screen.getByRole('button', { name: /Cargando Solicitar/ });
    expect(button).toBeDisabled();
    await user.click(button);
    expect(onRequest).not.toHaveBeenCalled();
  });

  it('shows accept and reject only for received pending relations', async () => {
    const user = userEvent.setup();
    const onAccept = vi.fn();
    const onReject = vi.fn();
    const view = renderView({ onAccept, onReject });

    await user.click(screen.getByRole('button', { name: 'Aceptar' }));
    await user.click(screen.getByRole('button', { name: 'Rechazar' }));
    expect(onAccept).toHaveBeenCalledWith(relations[0]?.id);
    expect(onReject).toHaveBeenCalledWith(relations[0]?.id);

    // `role="tab"`, no `button`: las cuatro dejaron de ser botones sueltos dentro de un
    // `<nav>` y son la barra de pestañas del sistema, que es lo que anuncia el cambio de
    // panel. Buscarlas por `button` daba verde cuando NO eran pestañas.
    await user.click(screen.getByRole('tab', { name: 'Enviadas' }));
    view.rerender(<RelationshipsView {...view.props} tab="sent" />);
    expect(screen.queryByRole('button', { name: 'Aceptar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Rechazar' })).not.toBeInTheDocument();
  });

  it('blocks transition double submit and reports transition errors', async () => {
    const user = userEvent.setup();
    const onAccept = vi.fn();
    renderView({
      onAccept,
      transitionPending: true,
      transitionError: new Error('La relación fue modificada por otra operación.'),
    });

    const button = screen.getByRole('button', { name: /Cargando Aceptar/ });
    expect(button).toBeDisabled();
    await user.click(button);
    expect(onAccept).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'La relación fue modificada por otra operación.',
    );
  });

  it('keeps active relations informational without presenting access', async () => {
    const user = userEvent.setup();
    const view = renderView();

    await user.click(screen.getByRole('tab', { name: 'Activas' }));
    view.rerender(<RelationshipsView {...view.props} tab="active" />);
    expect(screen.getByText('Sin contratos ni accesos')).toBeInTheDocument();
    expect(screen.queryByText(/permiso|acceso concedido|grant/i)).not.toBeInTheDocument();
  });
});
