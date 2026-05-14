import { describe, expect, it, vi } from 'vitest';
import { createWebSocketHub } from '../src/ws-hub';

describe('createWebSocketHub', () => {
  it('broadcasts only to clients subscribed to the same session', () => {
    const sessionClient = { send: vi.fn() };
    const otherClient = { send: vi.fn() };
    const hub = createWebSocketHub();

    hub.subscribe('sess-1', sessionClient as never);
    hub.subscribe('sess-2', otherClient as never);

    hub.broadcast('sess-1', {
      type: 'running',
      sessionId: 'sess-1',
      source: 'bridge',
      timestamp: '2026-05-12T08:00:00.000Z',
    });

    expect(sessionClient.send).toHaveBeenCalledTimes(1);
    expect(JSON.parse(sessionClient.send.mock.calls[0][0])).toEqual(
      expect.objectContaining({
        type: 'running',
        sessionId: 'sess-1',
      }),
    );
    expect(otherClient.send).not.toHaveBeenCalled();
  });

  it('removes client from registry on unsubscribe', () => {
    const sessionClient = { send: vi.fn() };
    const hub = createWebSocketHub();

    hub.subscribe('sess-1', sessionClient as never);
    hub.unsubscribe('sess-1', sessionClient as never);
    hub.broadcast('sess-1', {
      type: 'running',
      sessionId: 'sess-1',
      source: 'bridge',
      timestamp: '2026-05-12T08:00:00.000Z',
    });

    expect(sessionClient.send).not.toHaveBeenCalled();
  });
});
