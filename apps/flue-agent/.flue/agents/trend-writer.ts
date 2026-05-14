import type { FlueContext } from '@flue/sdk/client';
import { buildBridgeEvent } from '@flue-trial/shared';
import { postBridgeEvent } from '../../src/bridge-client';
import { parseTrendWriterResult } from '../../src/trend-writer-result';

export const triggers = { webhook: true };

export default async function ({ init, payload, env }: FlueContext) {
  const bridgeSessionId =
    typeof payload.bridgeSessionId === 'string' ? payload.bridgeSessionId : '';

  const bridgeOptions = {
    bridgeBaseUrl: String(env.BRIDGE_BASE_URL ?? ''),
    authToken: String(env.BRIDGE_AUTH_TOKEN ?? ''),
  };

  if (bridgeSessionId) {
    await postBridgeEvent(
      bridgeOptions,
      buildBridgeEvent('running', {
        sessionId: bridgeSessionId,
        source: 'flue-agent',
        message: 'trend-writer started',
      }),
    );
  }

  const agent = await init({
    model: 'openai-codex/gpt-5.4',
    providers: {
      'openai-codex': {
        apiKey: env.OPENAI_CODEX_API_KEY,
      },
    },
  });
  const session = await agent.session();

  try {
    const response = await session.prompt(
      `あなたはトレンド調査と記事執筆を行うエージェントです。

調査テーマ: ${payload.topic ?? 'AI / developer tools'}
対象読者: ${payload.audience ?? '技術に関心のある読者'}
記事トーン: ${payload.tone ?? '冷静で実用的'}
出力言語: ${payload.language ?? 'ja'}

以下を行ってください。
1. テーマに関連する現在注目すべきトレンドを整理する
2. なぜ今重要なのかを説明する
3. 記事として読める構成でドラフトを書く
4. 追加調査が必要な不確実な点は明示する

返答は JSON オブジェクトのみを返してください。Markdown、説明文、コードフェンスは禁止です。
JSON は次の shape に厳密に従ってください。
{
  "title": string,
  "summary": string,
  "trends": string[],
  "draft": string,
  "followUpResearch": string[]
}`,
    );
    const result = parseTrendWriterResult(response.text);

    if (bridgeSessionId) {
      await postBridgeEvent(
        bridgeOptions,
        buildBridgeEvent('completed', {
          sessionId: bridgeSessionId,
          source: 'flue-agent',
          result,
        }),
      );
    }

    return result;
  } catch (error) {
    if (bridgeSessionId) {
      await postBridgeEvent(
        bridgeOptions,
        buildBridgeEvent('failed', {
          sessionId: bridgeSessionId,
          source: 'flue-agent',
          error: error instanceof Error ? error.message : 'Unknown error',
        }),
      );
    }

    throw error;
  }
}
