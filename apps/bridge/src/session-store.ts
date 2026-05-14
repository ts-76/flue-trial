import {
  buildBridgeEvent,
  isTerminalBridgeEvent,
  type BridgeEvent,
  type BridgeSessionRequest,
} from '@flue-trial/shared';

export interface BridgeSession {
  sessionId: string;
  request: BridgeSessionRequest;
  status: 'queued' | 'running' | 'completed' | 'failed';
  events: BridgeEvent[];
  createdAt: string;
  updatedAt: string;
}

export class InMemoryBridgeSessionStore {
  private readonly sessions = new Map<string, BridgeSession>();

  create(input: { request: BridgeSessionRequest; sessionId?: string }): BridgeSession {
    const timestamp = new Date().toISOString();
    const sessionId = input.sessionId ?? crypto.randomUUID();
    const queuedEvent = buildBridgeEvent('queued', {
      sessionId,
      request: input.request,
      source: 'bridge',
    });

    const session: BridgeSession = {
      sessionId,
      request: input.request,
      status: 'queued',
      events: [queuedEvent],
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    this.sessions.set(sessionId, session);
    return session;
  }

  get(sessionId: string): BridgeSession | null {
    return this.sessions.get(sessionId) ?? null;
  }

  appendEvent(event: BridgeEvent): BridgeSession {
    const session = this.sessions.get(event.sessionId);
    if (!session) {
      throw new Error(`Unknown session: ${event.sessionId}`);
    }

    session.events.push(event);
    session.updatedAt = event.timestamp;

    if (event.type === 'running') {
      session.status = 'running';
    } else if (event.type === 'completed') {
      session.status = 'completed';
    } else if (event.type === 'failed') {
      session.status = 'failed';
    } else if (!isTerminalBridgeEvent(event)) {
      session.status = 'queued';
    }

    return session;
  }
}
