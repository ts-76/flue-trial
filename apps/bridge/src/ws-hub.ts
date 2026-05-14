import type { BridgeEvent } from '@flue-trial/shared';

export interface SocketLike {
  send(data: string): void;
}

export interface WebSocketHub {
  subscribe(sessionId: string, socket: SocketLike): void;
  unsubscribe(sessionId: string, socket: SocketLike): void;
  broadcast(sessionId: string, event: BridgeEvent): void;
}

export function createWebSocketHub(): WebSocketHub {
  const subscriptions = new Map<string, Set<SocketLike>>();

  return {
    subscribe(sessionId, socket) {
      const sockets = subscriptions.get(sessionId) ?? new Set<SocketLike>();
      sockets.add(socket);
      subscriptions.set(sessionId, sockets);
    },
    unsubscribe(sessionId, socket) {
      const sockets = subscriptions.get(sessionId);
      if (!sockets) {
        return;
      }
      sockets.delete(socket);
      if (sockets.size === 0) {
        subscriptions.delete(sessionId);
      }
    },
    broadcast(sessionId, event) {
      const sockets = subscriptions.get(sessionId);
      if (!sockets) {
        return;
      }
      const payload = JSON.stringify(event);
      for (const socket of sockets) {
        socket.send(payload);
      }
    },
  };
}
