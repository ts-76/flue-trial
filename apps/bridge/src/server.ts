import { createAdaptorServer } from '@hono/node-server';
import { WebSocketServer } from 'ws';
import { parseBridgeEnv } from '@flue-trial/shared';
import { createBridgeApp } from './app';
import { InMemoryBridgeSessionStore } from './session-store';
import { createWebSocketHub } from './ws-hub';

const env = parseBridgeEnv(process.env);
const store = new InMemoryBridgeSessionStore();
const hub = createWebSocketHub();
const app = createBridgeApp({
  authToken: env.authToken,
  store,
  hub,
});

const server = createAdaptorServer({ fetch: app.fetch });
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? env.host}`);
  const match = url.pathname.match(/^\/bridge\/ws\/([^/]+)$/);

  if (!match) {
    socket.destroy();
    return;
  }

  const authHeader = request.headers.authorization;
  if (authHeader !== `Bearer ${env.authToken}`) {
    socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
    socket.destroy();
    return;
  }

  const sessionId = match[1];
  if (!store.get(sessionId)) {
    socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
    socket.destroy();
    return;
  }

  wss.handleUpgrade(request, socket, head, (ws) => {
    hub.subscribe(sessionId, ws);
    ws.on('close', () => hub.unsubscribe(sessionId, ws));
  });
});

server.listen(env.port, env.host, () => {
  console.log(`bridge listening on http://${env.host}:${env.port}`);
});
