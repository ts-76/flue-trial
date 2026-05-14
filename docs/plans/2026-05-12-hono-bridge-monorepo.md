# Hono Bridge Monorepo Evolution Plan

> **For Hermes:** Use subagent-driven-development skill to implement this plan task-by-task.

**Goal:** 既存の `flue-trial` をモノレポへ進化させ、Hono ベースの bridge アプリを別ワークスペースとして追加し、HTTP + WebSocket 接続をミドルウェア込みで検証可能な構成にする。

**Architecture:** ルートを npm workspaces 化し、`apps/flue-agent` に既存 Flue エージェント、`apps/bridge` に Hono bridge サーバ、`packages/shared` に共有プロトコル/型を置く。bridge は in-memory session store と WebSocket hub を持ち、HTTP でセッション作成/イベント投入、WebSocket で購読、ミドルウェアで request id・簡易 auth・エラーハンドリングを担保する。

**Tech Stack:** TypeScript, npm workspaces, Hono, @hono/node-server, ws, Vitest, existing Flue CLI.

---

### Task 1: 既存構成の退避とモノレポ骨格作成
**Objective:** ルートを npm workspaces 化し、flue app / bridge app / shared package の配置先を整える。

**Files:**
- Modify: `package.json`
- Modify: `tsconfig.json`
- Create: `apps/flue-agent/package.json`
- Create: `apps/flue-agent/tsconfig.json`
- Create: `apps/bridge/package.json`
- Create: `apps/bridge/tsconfig.json`
- Create: `packages/shared/package.json`
- Create: `packages/shared/tsconfig.json`

**Verification:**
- `npm install`
- `npm run typecheck`

### Task 2: 既存 Flue 実装を apps/flue-agent へ移設
**Objective:** 既存の trend-writer をワークスペース配下へ移し、従来相当の起動/ビルドスクリプトを維持する。

**Files:**
- Move/Create: `apps/flue-agent/.flue/agents/trend-writer.ts`
- Create: `apps/flue-agent/README.md`
- Update: root `README.md`

**Verification:**
- `npm run typecheck --workspace @flue-trial/flue-agent`

### Task 3: shared protocol の TDD 実装
**Objective:** bridge/flue 間で使うイベント型・セッション型・env helper を shared package に定義する。

**Files:**
- Create: `packages/shared/src/protocol.ts`
- Create: `packages/shared/src/env.ts`
- Create: `packages/shared/src/index.ts`
- Create: `packages/shared/tests/protocol.test.ts`

**Verification:**
- RED: `npm run test --workspace @flue-trial/shared -- protocol`
- GREEN: same command

### Task 4: bridge の session store / websocket hub を TDD 実装
**Objective:** bridge 内部の in-memory session 管理と WebSocket fan-out の基盤を作る。

**Files:**
- Create: `apps/bridge/src/session-store.ts`
- Create: `apps/bridge/src/ws-hub.ts`
- Create: `apps/bridge/tests/session-store.test.ts`
- Create: `apps/bridge/tests/ws-hub.test.ts`

**Verification:**
- RED/GREEN: `npm run test --workspace @flue-trial/bridge -- session-store`
- RED/GREEN: `npm run test --workspace @flue-trial/bridge -- ws-hub`

### Task 5: Hono app と middleware を TDD 実装
**Objective:** request id・auth・error handling 付き Hono app を実装し、health/session/event API を揃える。

**Files:**
- Create: `apps/bridge/src/middleware/request-context.ts`
- Create: `apps/bridge/src/middleware/auth.ts`
- Create: `apps/bridge/src/app.ts`
- Create: `apps/bridge/tests/app.test.ts`

**Verification:**
- RED/GREEN: `npm run test --workspace @flue-trial/bridge -- app`

### Task 6: bridge の起動エントリと手動検証導線を追加
**Objective:** Node 上で bridge を起動し、curl / ws で検証できるようにする。

**Files:**
- Create: `apps/bridge/src/server.ts`
- Update: `apps/bridge/package.json`
- Update: root `README.md`

**Verification:**
- `npm run dev:bridge`
- `curl http://localhost:8787/health`
- `curl -X POST http://localhost:8787/bridge/sessions ...`

### Task 7: Flue から bridge を叩く補助ロジックを追加
**Objective:** Flue 側から bridge に status/result を流せる helper を追加し、将来の統合余地を作る。

**Files:**
- Modify: `apps/flue-agent/.flue/agents/trend-writer.ts`
- Create: `apps/flue-agent/src/bridge-client.ts`
- Create: `apps/flue-agent/src/bridge-client.test.ts`

**Verification:**
- RED/GREEN: `npm run test --workspace @flue-trial/flue-agent -- bridge-client`

### Task 8: 総合検証
**Objective:** 全ワークスペースの型・テスト・bridge 起動確認を実施する。

**Files:**
- No code changes required unless fixes arise

**Verification:**
- `npm run test`
- `npm run typecheck`
- `npm run dev:bridge` 起動確認
- 必要なら `curl` で session/event を投入
