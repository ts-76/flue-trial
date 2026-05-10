import type { FlueContext } from '@flue/sdk/client';
import { configureProvider } from '@flue/sdk/app';
import * as v from 'valibot';

export const triggers = { webhook: true };

export default async function ({ init, payload, env }: FlueContext) {
  if (env.OPENAI_CODEX_API_KEY) {
    configureProvider('openai-codex', { apiKey: env.OPENAI_CODEX_API_KEY });
  }

  const agent = await init({
    model: 'openai-codex/gpt-5.2-codex',
  });
  const session = await agent.session();

  return await session.prompt(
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

出力は、そのまま編集に回せる記事ドラフトにしてください。`,
    {
      role: 'trend-writer',
      schema: v.object({
        title: v.string(),
        summary: v.string(),
        trends: v.array(v.string()),
        draft: v.string(),
        followUpResearch: v.array(v.string()),
      }),
    },
  );
}
