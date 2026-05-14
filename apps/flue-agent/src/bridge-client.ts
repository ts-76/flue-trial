import type { BridgeEvent } from '@flue-trial/shared';

export interface BridgeClientOptions {
  bridgeBaseUrl: string;
  authToken: string;
  fetchImpl?: typeof fetch;
}

export async function postBridgeEvent(
  options: BridgeClientOptions,
  event: BridgeEvent,
): Promise<void> {
  const bridgeBaseUrl = options.bridgeBaseUrl.trim();
  const authToken = options.authToken.trim();

  if (!bridgeBaseUrl || !authToken) {
    return;
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const response = await fetchImpl(
    `${bridgeBaseUrl}/bridge/sessions/${event.sessionId}/events`,
    {
      method: 'POST',
      headers: {
        authorization: `Bearer ${authToken}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(event),
    },
  );

  if (!response.ok) {
    throw new Error(`Bridge event post failed with status ${response.status}`);
  }
}
