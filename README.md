# flue-trial

A Flue starter project for a trend research and article writing agent.

## Agent

- `trend-writer`: researches a topic, summarizes important trends, and drafts an article.
- Endpoint: `/agents/trend-writer/:sessionId`
- Model: `openai-codex/gpt-5.2-codex`
- Target: Cloudflare Workers

## Setup

```bash
npm install
```

This project is intended to use the OpenAI Codex model through the Pi-backed Flue subscription path. Put the OAuth access token from Mastra Code in `.env`:

```bash
cat > .env <<'EOF'
OPENAI_CODEX_API_KEY="paste-your-openai-codex-oauth-access-token"
EOF
```

Do not commit `.env`. The agent passes this value to Flue as the `openai-codex` provider `apiKey`.

## Local dev

```bash
npm run dev
```

If the ChatGPT/Codex subscription backend returns an OpenAI Cloudflare block page
from the Cloudflare Workers dev runtime, run the Node target for local model
verification:

```bash
npm run dev:node
```

Test the webhook:

```bash
curl http://localhost:3583/agents/trend-writer/test-1 \
  -H "Content-Type: application/json" \
  -d '{"topic":"AI coding agents","audience":"software engineers","language":"ja"}'
```

## Deploy

```bash
npm run build
npm run deploy
```
