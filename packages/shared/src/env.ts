export interface BridgeEnv {
  authToken: string;
  host: string;
  port: number;
  flueWebhookBaseUrl: string | null;
}

export function parseBridgeEnv(env: Record<string, string | undefined>): BridgeEnv {
  const authToken = env.BRIDGE_AUTH_TOKEN?.trim();

  if (!authToken) {
    throw new Error('BRIDGE_AUTH_TOKEN is required');
  }

  const rawPort = env.BRIDGE_PORT?.trim();
  const port = rawPort ? Number.parseInt(rawPort, 10) : 8787;

  if (!Number.isFinite(port)) {
    throw new Error('BRIDGE_PORT must be a valid integer');
  }

  return {
    authToken,
    host: env.BRIDGE_HOST?.trim() || '127.0.0.1',
    port,
    flueWebhookBaseUrl: env.FLUE_WEBHOOK_BASE_URL?.trim() || null,
  };
}
