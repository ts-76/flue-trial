import { describe, expect, it, vi } from 'vitest';
import { postBridgeEvent } from '../src/bridge-client';

describe('bridge client', () => {
  it('posts event payload to bridge endpoint with bearer token', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 202,
      text: async () => '',
    });

    await postBridgeEvent(
      {
        bridgeBaseUrl: 'http://127.0.0.1:8787',
        authToken: 'secret-token',
        fetchImpl: fetchMock,
      },
      {
        type: 'running',
        sessionId: 'sess-1',
        source: 'flue-agent',
        timestamp: '2026-05-12T08:00:00.000Z',
      },
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://127.0.0.1:8787/bridge/sessions/sess-1/events',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          authorization: 'Bearer secret-token',
          'content-type': 'application/json',
        }),
      }),
    );
  });

  it('skips posting when bridge config is incomplete', async () => {
    const fetchMock = vi.fn();

    await postBridgeEvent(
      {
        bridgeBaseUrl: '',
        authToken: '',
        fetchImpl: fetchMock,
      },
      {
        type: 'queued',
        sessionId: 'sess-1',
        source: 'bridge',
        timestamp: '2026-05-12T08:00:00.000Z',
        request: {
          topic: 'AI coding agents',
        },
      },
    );

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
