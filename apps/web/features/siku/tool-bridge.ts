// Frontend tool executor for SIKU's S1 surface (SIKU_SPEC.md §9.2). When the SSE
// stream emits a `tool_frontend` event, `useSikuStream` calls `executeFrontendTool`
// with the concrete store actions/UI callbacks; the result is sent back to the server
// as the next turn's tool_result (§6 "Client reconnection").

import type { GeneratedSessionBlock } from '@/lib/data/session-editor-types';
import type { IRDiff } from '@tv/siku-contracts';

export interface SikuFrontendToolEvent {
  id: string;
  name: string;
  input: unknown;
}

export interface SessionToolBridgeDeps {
  setSelectedNode: (blockId: string, nodeId: string) => void;
  applyGeneratedBlocks: (blocks: GeneratedSessionBlock[]) => void;
  /** Shows the diff modal; resolves true if the user clicked "Aplicar". */
  requestApplyConfirmation: (blocks: GeneratedSessionBlock[], diff: IRDiff[]) => Promise<boolean>;
  navigate: (path: string) => void;
  /** Shows a generic info/confirm modal; resolves true if the user confirmed. */
  openInfoModal: (title: string, body: string) => Promise<boolean>;
  /**
   * [F1, SIKU_LEARNING_SPEC.md §2.1] Feedback capture de la decisión del usuario sobre
   * la propuesta de `session.apply_blocks`: 'accepted' (pulsó Aplicar) / 'rejected'
   * (pulsó Cancelar). Fire-and-forget — el caller lo cablea a sendSikuFeedback con el
   * turn_id vigente; opcional para no acoplar tests/usos sin telemetría.
   */
  reportFeedback?: (kind: 'accepted' | 'rejected') => void;
}

export async function executeFrontendTool(
  event: SikuFrontendToolEvent,
  deps: SessionToolBridgeDeps,
): Promise<unknown> {
  switch (event.name) {
    case 'session.select_node': {
      const input = event.input as { block_id: string; node_id: string };
      deps.setSelectedNode(input.block_id, input.node_id);
      return null;
    }

    case 'session.apply_blocks': {
      const input = event.input as {
        blocks: GeneratedSessionBlock[];
        diff?: IRDiff[];
      };
      const confirmed = await deps.requestApplyConfirmation(input.blocks, input.diff ?? []);
      if (!confirmed) {
        deps.reportFeedback?.('rejected');
        return { skipped: true };
      }
      deps.applyGeneratedBlocks(input.blocks);
      deps.reportFeedback?.('accepted');
      return { applied: true };
    }

    case 'nav.navigate': {
      const input = event.input as { path: string };
      deps.navigate(input.path);
      return null;
    }

    case 'nav.open_modal': {
      const input = event.input as { title: string; body: string };
      const confirmed = await deps.openInfoModal(input.title, input.body);
      return { confirmed };
    }

    default:
      return { error: `Unknown frontend tool: ${event.name}` };
  }
}
