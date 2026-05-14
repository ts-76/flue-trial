export type BridgeEventType = 'queued' | 'running' | 'completed' | 'failed';

export interface BridgeSessionRequest {
  topic: string;
  audience?: string;
  tone?: string;
  language?: string;
}

export interface BridgeResultPayload {
  title: string;
  summary: string;
  trends: string[];
  draft: string;
  followUpResearch: string[];
}

interface BridgeEventBase {
  sessionId: string;
  source: 'bridge' | 'flue-agent';
  timestamp: string;
  request?: BridgeSessionRequest;
  message?: string;
}

export type BridgeEvent =
  | (BridgeEventBase & {
      type: 'queued';
      request: BridgeSessionRequest;
    })
  | (BridgeEventBase & {
      type: 'running';
    })
  | (BridgeEventBase & {
      type: 'completed';
      result: BridgeResultPayload;
    })
  | (BridgeEventBase & {
      type: 'failed';
      error: string;
    });

export function buildBridgeEvent<T extends BridgeEventType>(
  type: T,
  payload: Omit<Extract<BridgeEvent, { type: T }>, 'type' | 'timestamp'>,
): Extract<BridgeEvent, { type: T }> {
  return {
    ...payload,
    type,
    timestamp: new Date().toISOString(),
  } as Extract<BridgeEvent, { type: T }>;
}

export function isTerminalBridgeEvent(event: BridgeEvent): boolean {
  return event.type === 'completed' || event.type === 'failed';
}
