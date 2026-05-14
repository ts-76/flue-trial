import { describe, expect, it } from 'vitest';
import { InMemoryBridgeSessionStore } from '../src/session-store';

describe('InMemoryBridgeSessionStore', () => {
  it('creates a session and appends events in order', () => {
    const store = new InMemoryBridgeSessionStore();

    const session = store.create({
      request: {
        topic: 'AI coding agents',
        audience: 'engineers',
        language: 'ja',
      },
    });

    store.appendEvent({
      type: 'running',
      sessionId: session.sessionId,
      source: 'bridge',
      timestamp: '2026-05-12T08:00:00.000Z',
    });

    const saved = store.get(session.sessionId);
    expect(saved).not.toBeNull();
    expect(saved?.request.topic).toBe('AI coding agents');
    expect(saved?.events.map((event) => event.type)).toEqual(['queued', 'running']);
  });

  it('marks session terminal when completed event is appended', () => {
    const store = new InMemoryBridgeSessionStore();
    const session = store.create({
      request: {
        topic: 'AI coding agents',
      },
    });

    store.appendEvent({
      type: 'completed',
      sessionId: session.sessionId,
      source: 'flue-agent',
      timestamp: '2026-05-12T08:01:00.000Z',
      result: {
        title: 'Title',
        summary: 'Summary',
        trends: [],
        draft: 'Draft',
        followUpResearch: [],
      },
    });

    expect(store.get(session.sessionId)?.status).toBe('completed');
  });
});
