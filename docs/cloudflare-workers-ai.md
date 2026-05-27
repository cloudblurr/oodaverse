# Cloudflare Workers AI setup

This fork adds Cloudflare AI Gateway / Workers AI models to the app model selector.

## Environment

Add these values to `apps/web/.env`:

```env
PERSONAL_MODE=true
CLOUDFLARE_AI_BASE_URL=https://gateway.ai.cloudflare.com/v1/{account_id}/{gateway_id}/compat
CLOUDFLARE_AI_API_KEY=
CLOUDFLARE_AI_MODELS=workers-ai/@cf/meta/llama-3.3-70b-instruct-fp8-fast,workers-ai/@cf/moonshotai/kimi-k2.5
```

`CLOUDFLARE_AI_API_KEY` may also be supplied as `CLOUDFLARE_API_TOKEN`.

## How it works

- `CLOUDFLARE_AI_MODELS` appends selectable Cloudflare models to `/api/models`.
- Model IDs starting with `workers-ai/` or `dynamic/` are routed through the Cloudflare OpenAI-compatible endpoint.
- Other models continue to use the existing Vercel AI Gateway integration.

## Personal mode

`PERSONAL_MODE=true` bypasses Vercel/GitHub OAuth and creates a stable local user named by:

```env
PERSONAL_USERNAME=domo
PERSONAL_EMAIL=personal@localhost
PERSONAL_NAME=Personal User
```

For simple clone and push flows, set one of:

```env
PERSONAL_GITHUB_TOKEN=
GITHUB_TOKEN=
GH_TOKEN=
```

When a personal token is present, repository cloning uses it directly and the commit button uses normal sandbox `git add`, `git commit`, and `git push` instead of GitHub App installation tokens.

Cloudflare documents the compat endpoint as:

```text
https://gateway.ai.cloudflare.com/v1/{account_id}/{gateway_id}/compat
```

Workers AI model IDs use the format:

```text
workers-ai/@cf/meta/llama-3.3-70b-instruct-fp8-fast
```

## Optional Worker proxy

This repo also includes `apps/cloudflare-worker`, a small Workers AI proxy with an OpenAI-compatible `/v1/chat/completions` route.

```bash
cd apps/cloudflare-worker
bun run types
bun run deploy
```

After deploy, point the web app at it:

```env
CLOUDFLARE_AI_BASE_URL=https://YOUR_WORKER.YOUR_SUBDOMAIN.workers.dev/v1
CLOUDFLARE_AI_API_KEY=not-used-by-worker
CLOUDFLARE_AI_MODELS=workers-ai/@cf/meta/llama-3.3-70b-instruct-fp8-fast
```

If you expose this Worker publicly, add authentication before production use.
