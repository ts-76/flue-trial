# flue-trial monorepo

Flue agent と Hono bridge を同居させた検証用モノレポです。

## Workspace 構成

- `apps/flue-agent`: Flue ベースの `trend-writer` エージェント
- `apps/bridge`: Hono + WebSocket で bridge / session orchestration を行う Node アプリ
- `packages/shared`: bridge / flue 間の共有プロトコルと env helper

## セットアップ

```bash
npm install
```

`.env` に最低限以下を設定してください。

```bash
OPENAI_CODEX_API_KEY="paste-your-openai-codex-oauth-access-token"
BRIDGE_AUTH_TOKEN="local-dev-secret"
BRIDGE_BASE_URL="http://127.0.0.1:8787"
```

`BRIDGE_BASE_URL` は Flue 側が bridge に進捗通知を返すときに使います。

## app-server / bridge / flue の関係

- `apps/bridge` は bridge 相当の session orchestration サーバです
- `apps/flue-agent` は remote から webhook で起動される app-server 側の処理を想定しています
- `bridgeSessionId` を webhook payload に含めると、Flue agent が bridge へ `running / completed / failed` を返送します

ローカル検証では、`gpt-5.4` を使った `trend-writer` 実行が `completed` まで到達することを確認済みです。
レスポンスは schema 直結ではなく、**モデルの生テキストから JSON を抽出して valibot で検証**してから bridge に返しています。

## 開発コマンド

### Bridge

```bash
npm run dev:bridge
```

health check:

```bash
curl http://127.0.0.1:8787/health
```

session 作成:

```bash
curl -X POST http://127.0.0.1:8787/bridge/sessions \
  -H "Authorization: Bearer $BRIDGE_AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"topic":"AI coding agents","audience":"software engineers","language":"ja"}'
```

イベント投入:

```bash
curl -X POST http://127.0.0.1:8787/bridge/sessions/<sessionId>/events \
  -H "Authorization: Bearer $BRIDGE_AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"type":"running","sessionId":"<sessionId>","source":"flue-agent","timestamp":"2026-05-12T08:00:00.000Z"}'
```

WebSocket 購読先:

- `ws://127.0.0.1:8787/bridge/ws/<sessionId>`
- `Authorization: Bearer $BRIDGE_AUTH_TOKEN` が必要

### Flue agent

Cloudflare target:

```bash
npm run dev:flue
```

Node target:

```bash
npm run dev:flue:node
```

Webhook test:

```bash
curl http://localhost:3583/agents/trend-writer/test-1 \
  -H "Content-Type: application/json" \
  -d '{"topic":"AI coding agents","audience":"software engineers","language":"ja","bridgeSessionId":"<sessionId>"}'
```

## E2E 検証手順

1. bridge を起動

```bash
npm run dev:bridge
```

2. 別ターミナルで Flue app-server を起動

```bash
npm run dev:flue:node
```

3. bridge session を作成

```bash
curl -sS -X POST http://127.0.0.1:8787/bridge/sessions \
  -H "Authorization: Bearer $BRIDGE_AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"topic":"AI coding agents","audience":"software engineers","language":"ja"}'
```

4. 返ってきた `sessionId` を使って webhook を実行

```bash
curl -sS http://127.0.0.1:3583/agents/trend-writer/test-1 \
  -H "Content-Type: application/json" \
  -d '{"topic":"AI coding agents","audience":"software engineers","language":"ja","bridgeSessionId":"<sessionId>"}'
```

5. session 状態を確認

```bash
curl -sS http://127.0.0.1:8787/bridge/sessions/<sessionId> \
  -H "Authorization: Bearer $BRIDGE_AUTH_TOKEN"
```

期待値:

- webhook 応答が HTTP 200
- bridge session の `status` が `completed`
- event が `queued -> running -> completed` の順に積まれる
- `result.title / summary / trends / draft / followUpResearch` が保存される

## 品質確認

```bash
npm run test
npm run typecheck
```
