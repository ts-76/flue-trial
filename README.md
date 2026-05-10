# flue-trial

A monorepo for Codex-subscription-backed Flue agents and Cloudflare scheduled workflows.

## Layout

```text
apps/
  flue-worker/        Flue agents and Cloudflare Worker build output
  scheduler-worker/   Cloudflare Cron + Workflows launcher
packages/
  daily-brief-core/   Shared payload schema, research, auth, and report storage code
```

Agents:

- `daily-brief`: webhook agent for repository trends, Browser Run-backed source URLs, and document notes.
- `trend-writer`: webhook agent that researches a topic and drafts an article.

Gmail and email organization are intentionally out of scope for the first implementation. Add them later as a separate task after Google Cloud OAuth/scopes are decided.

## Setup

```bash
bun install
cp .env.example .env
```

Minimum Codex auth:

```env
OPENAI_CODEX_API_KEY="paste-current-openai-codex-oauth-access-token"
```

For local Node runs with pi-ai refresh, you can use an auth file instead:

```env
OPENAI_CODEX_AUTH_FILE="./auth.json"
```

The auth resolver also works when the Flue app runs from `apps/flue-worker`; it falls back to the monorepo root for relative auth file paths.

Optional integrations:

- `GITHUB_TOKEN`: improves GitHub repository research.
- `GITHUB_REPORT_REPO`: writes `reports/YYYY-MM-DD.md` and `data/YYYY-MM-DD.json` to a private repository.
- `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_BROWSER_RUN_API_TOKEN`: enable Browser Run Quick Actions for `sourceUrls`.
- `FLUE_WORKER_URL`: deployed Flue Worker URL used by the scheduler Worker.
- `FLUE_INTERNAL_TOKEN`: optional bearer token sent from scheduler to Flue Worker.
- `DAILY_BRIEF_PAYLOAD`: JSON defaults for scheduled runs.

## Local Commands

```bash
bun run typecheck
bun run test
```

Run the daily brief locally:

```bash
bun run daily
```

If your `node` on `PATH` is managed by a broken shim, set `FLUE_NODE_BIN` to a
working Node.js binary before running the local Flue Node target. Cloudflare
builds do not need this.

Run Flue dev:

```bash
bun run dev:flue
bun run dev:flue:node
```

Test a webhook in dev:

```bash
curl http://localhost:3583/agents/trend-writer/test-1 \
  -H "Content-Type: application/json" \
  -d '{"topic":"AI coding agents","audience":"software engineers","language":"ja"}'
```

## Deploy

Deploy both Workers:

```bash
bun run deploy:all
```

Or deploy separately:

```bash
bun run deploy:flue
bun run deploy:scheduler
```

## Cloudflare Builds

Connect the same repository to two Workers.

Flue Worker:

- Root directory: `/apps/flue-worker`
- Build command: `bun install && bun --filter @flue-trial/flue-worker build`
- Deploy command: `bun --filter @flue-trial/flue-worker deploy`
- Watch paths: `apps/flue-worker/**`, `packages/daily-brief-core/**`

Scheduler Worker:

- Root directory: `/apps/scheduler-worker`
- Build command: `bun install && bun --filter @flue-trial/scheduler-worker build`
- Deploy command: `bun --filter @flue-trial/scheduler-worker deploy`
- Watch paths: `apps/scheduler-worker/**`, `packages/daily-brief-core/**`

The scheduler Worker uses Cloudflare Cron and Workflows, then calls the Flue Worker at `/agents/daily-brief/<date>`.
