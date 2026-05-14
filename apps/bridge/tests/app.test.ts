import { describe, expect, it } from 'vitest';
import { createBridgeApp } from '../src/app';

describe('createBridgeApp', () => {
  it('returns health payload with request id header', async () => {
    const app = createBridgeApp({ authToken: 'secret-token' });

    const response = await app.request('/health');

    expect(response.status).toBe(200);
    expect(response.headers.get('x-request-id')).toBeTruthy();
    await expect(response.json()).resolves.toEqual({ ok: true });
  });

  it('rejects bridge API calls without bearer token', async () => {
    const app = createBridgeApp({ authToken: 'secret-token' });

    const response = await app.request('/bridge/sessions', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify({ topic: 'AI coding agents' }),
    });

    expect(response.status).toBe(401);
  });

  it('creates session and returns queued event history', async () => {
    const app = createBridgeApp({ authToken: 'secret-token' });

    const createResponse = await app.request('/bridge/sessions', {
      method: 'POST',
      headers: {
        authorization: 'Bearer secret-token',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        topic: 'AI coding agents',
        audience: 'engineers',
        language: 'ja',
      }),
    });

    expect(createResponse.status).toBe(202);
    const created = await createResponse.json();
    expect(created.sessionId).toBeTruthy();
    expect(created.events).toHaveLength(1);
    expect(created.events[0].type).toBe('queued');
  });

  it('accepts event posting for an existing session', async () => {
    const app = createBridgeApp({ authToken: 'secret-token' });
    const createResponse = await app.request('/bridge/sessions', {
      method: 'POST',
      headers: {
        authorization: 'Bearer secret-token',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ topic: 'AI coding agents' }),
    });
    const created = await createResponse.json();

    const eventResponse = await app.request(`/bridge/sessions/${created.sessionId}/events`, {
      method: 'POST',
      headers: {
        authorization: 'Bearer secret-token',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        type: 'running',
        sessionId: created.sessionId,
        source: 'flue-agent',
        timestamp: '2026-05-12T08:00:00.000Z',
      }),
    });

    expect(eventResponse.status).toBe(202);
    await expect(eventResponse.json()).resolves.toEqual({ accepted: true });
  });
});
