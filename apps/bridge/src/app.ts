import { Hono } from 'hono';
import type { BridgeEvent, BridgeSessionRequest } from '@flue-trial/shared';
import { createAuthMiddleware } from './middleware/auth';
import { requestContextMiddleware } from './middleware/request-context';
import { InMemoryBridgeSessionStore } from './session-store';
import { createWebSocketHub } from './ws-hub';

export interface CreateBridgeAppOptions {
  authToken: string;
  store?: InMemoryBridgeSessionStore;
  hub?: ReturnType<typeof createWebSocketHub>;
}

export function createBridgeApp(options: CreateBridgeAppOptions) {
  const app = new Hono();
  const store = options.store ?? new InMemoryBridgeSessionStore();
  const hub = options.hub ?? createWebSocketHub();
  const auth = createAuthMiddleware(options.authToken);

  app.use('*', requestContextMiddleware);

  app.onError((error, c) => {
    return c.json({ error: error.message }, 500);
  });

  app.get('/health', (c) => c.json({ ok: true }));

  app.post('/bridge/sessions', auth, async (c) => {
    const body = (await c.req.json()) as Partial<BridgeSessionRequest>;
    if (!body.topic?.trim()) {
      return c.json({ error: 'topic is required' }, 400);
    }

    const session = store.create({
      request: {
        topic: body.topic,
        audience: body.audience,
        tone: body.tone,
        language: body.language,
      },
    });

    hub.broadcast(session.sessionId, session.events[0]);

    return c.json(session, 202);
  });

  app.get('/bridge/sessions/:sessionId', auth, (c) => {
    const session = store.get(c.req.param('sessionId'));
    if (!session) {
      return c.json({ error: 'Session not found' }, 404);
    }
    return c.json(session);
  });

  app.post('/bridge/sessions/:sessionId/events', auth, async (c) => {
    const sessionId = c.req.param('sessionId');
    const body = (await c.req.json()) as BridgeEvent;

    if (body.sessionId !== sessionId) {
      return c.json({ error: 'sessionId mismatch' }, 400);
    }

    const session = store.get(sessionId);
    if (!session) {
      return c.json({ error: 'Session not found' }, 404);
    }

    store.appendEvent(body);
    hub.broadcast(sessionId, body);

    return c.json({ accepted: true }, 202);
  });

  app.get('/bridge/ws/:sessionId', auth, (c) => {
    const session = store.get(c.req.param('sessionId'));
    if (!session) {
      return c.json({ error: 'Session not found' }, 404);
    }

    return c.json({
      message: 'Use WebSocket upgrade against this path from the Node server entrypoint.',
    }, 426);
  });

  return app;
}
