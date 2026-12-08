import { randomUUID } from 'node:crypto';
import type { AgentEvent, EventStream } from '@rigelhq/shared';
import type {
  GatewayAdapter,
  SessionHandle,
  AgentEventCallback,
  SessionOptions,
  SessionInfo,
} from './adapter.js';

export class MockAdapter implements GatewayAdapter {
  private sessions = new Map<string, SessionInfo>();
  private handles = new Map<string, SessionHandle>();

  async createSession(
    configId: string,
    _initialPrompt: string,
    onEvent: AgentEventCallback,
    _options?: SessionOptions,
  ): Promise<SessionHandle> {
    const sessionId = `mock-${randomUUID()}`;
    const runId = randomUUID();
    let seq = 0;
    let closed = false;

    const emit = async (
      stream: EventStream,
      data: AgentEvent['data'],
    ) => {
      if (closed) return;

      await onEvent({
        id: randomUUID(),
        agentId: configId,
        runId,
        seq: ++seq,
        stream,
        timestamp: Date.now(),
        data,
        sessionKey: sessionId,
      });
    };

    const now = Date.now();

    this.sessions.set(sessionId, {
      sessionId,
      summary: 'Mock session (simulation)',
      lastModified: now,
      createdAt: now,
    });

    const finish = async () => {
      if (closed) return;
      await emit('lifecycle', { phase: 'end' });
      closed = true;
      this.sessions.delete(sessionId);
      this.handles.delete(sessionId);
    };

    const handle: SessionHandle = {
      sessionId,
      configId,

      send: async (message: string) => {
        if (closed) {
          throw new Error('Mock session is closed');
        }

        this.sessions.set(sessionId, {
          ...this.sessions.get(sessionId)!,
          lastModified: Date.now(),
        });

        await emit('lifecycle', { phase: 'thinking' });
        await emit('assistant', {
          text: `SIMULASI MOCK: Pesan diterima (${message.length} karakter). Belum ada AI yang benar-benar menjalankan tugas.`,
        });
        await emit('lifecycle', { phase: 'end' });
      },

      close: finish,
    };

    this.handles.set(sessionId, handle);

    await emit('lifecycle', { phase: 'start' });
    await emit('assistant', {
      text: 'Mode MOCK aktif. Ini simulasi, bukan respons AI sungguhan.',
    });
    await emit('lifecycle', { phase: 'end' });

    return handle;
  }

  async listSessions(): Promise<SessionInfo[]> {
    return [...this.sessions.values()];
  }

  async stop(handle: SessionHandle): Promise<void> {
    await handle.close();
  }

  async stopAll(): Promise<void> {
    for (const handle of [...this.handles.values()]) {
      await handle.close();
    }
  }
}
