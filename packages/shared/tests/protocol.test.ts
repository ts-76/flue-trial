import { describe, expect, it } from 'vitest';
import {
  buildBridgeEvent,
  isTerminalBridgeEvent,
  parseBridgeEnv,
  type BridgeSessionRequest,
} from '../src';

describe('shared protocol helpers', () => {
  it('builds a queued event with generated timestamp', () => {
    const request: BridgeSessionRequest = {
      topic: 'AI coding agents',
      audience: 'software engineers',
      language: 'ja',
    };

    const event = buildBridgeEvent('queued', {
      sessionId: 'sess-1',
      request,
      source: 'bridge',
    });

    expect(event.type).toBe('queued');
    expect(event.sessionId).toBe('sess-1');
    expect(event.request).toEqual(request);
    expect(event.timestamp).toMatch(/T/);
    expect(isTerminalBridgeEvent(event)).toBe(false);
  });

  it('recognizes completed events as terminal', () => {
    const event = buildBridgeEvent('completed', {
      sessionId: 'sess-2',
      source: 'flue-agent',
      result: {
        title: 'Title',
        summary: 'Summary',
        trends: ['a'],
        draft: 'Draft',
        followUpResearch: ['b'],
      },
    });

    expect(isTerminalBridgeEvent(event)).toBe(true);
  });

  it('parses bridge env with sane defaults', () => {
    const env = parseBridgeEnv({
      BRIDGE_AUTH_TOKEN: 'secret-token',
      BRIDGE_PORT: '9898',
    });

    expect(env.authToken).toBe('secret-token');
    expect(env.port).toBe(9898);
    expect(env.host).toBe('127.0.0.1');
    expect(env.flueWebhookBaseUrl).toBeNull();
  });

  it('throws when auth token is missing', () => {
    expect(() => parseBridgeEnv({})).toThrow(/BRIDGE_AUTH_TOKEN/);
  });
});
