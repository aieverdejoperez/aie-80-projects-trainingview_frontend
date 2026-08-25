import { noop } from '@/tests/shared/noop';
import { renderWithProviders, screen } from '@/tests/shared/render';
import { describe, expect, it, vi } from 'vitest';
import { SessionDetailModal } from './session-detail-modal';

// Mock dependencies of SessionEditorContainer / SIKU
vi.mock('@/features/planning/sessions', () => ({
  SessionEditorContainer: ({ sessionId }: { sessionId: string }) => (
    <div data-testid="session-editor-container" data-session-id={sessionId}>
      Mocked Session Editor with SIKU
    </div>
  ),
}));

describe('SessionDetailModal', () => {
  it('no renderiza nada si open es false o sessionId es null', () => {
    const { container: c1 } = renderWithProviders(
      <SessionDetailModal open={false} onClose={noop} sessionId="ses-123" />,
    );
    expect(c1.innerHTML).toBe('');

    const { container: c2 } = renderWithProviders(
      <SessionDetailModal open={true} onClose={noop} sessionId={null} />,
    );
    expect(c2.innerHTML).toBe('');
  });

  it('renderiza el modal con el título accesible y el SessionEditorContainer reutilizado', () => {
    renderWithProviders(<SessionDetailModal open={true} onClose={noop} sessionId="ses-abc-456" />);

    expect(screen.getByText('Editor de Sesión · SIKU')).toBeInTheDocument();
    const editor = screen.getByTestId('session-editor-container');
    expect(editor).toBeInTheDocument();
    expect(editor).toHaveAttribute('data-session-id', 'ses-abc-456');
  });
});
