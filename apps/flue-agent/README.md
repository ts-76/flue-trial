# @flue-trial/flue-agent

既存 `trend-writer` をモノレポ配下へ移設した Flue app です。

## 役割

- webhook trigger で記事ドラフトを生成
- `bridgeSessionId` が payload に含まれる場合、bridge に `running/completed/failed` イベントを返送

## 主な環境変数

- `OPENAI_CODEX_API_KEY`
- `BRIDGE_BASE_URL`
- `BRIDGE_AUTH_TOKEN`

## 開発

```bash
npm run dev --workspace @flue-trial/flue-agent
npm run dev:node --workspace @flue-trial/flue-agent
```

## 実装メモ

- `trend-writer` は `openai-codex/gpt-5.4` を利用
- モデル出力はそのまま schema に流さず、まずテキストから JSON を抽出します
- 抽出した JSON を `valibot` で検証してから webhook の戻り値および bridge `completed` event に載せます
- fenced code block や raw JSON を受け取っても parse できるようテストを追加しています
